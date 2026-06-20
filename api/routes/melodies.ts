import { Router, Response } from 'express';
import { Melody, Comment, CommentWithUser, CommentThread, MelodyNote, SortMode, DurationRange, LikeRecord } from '../../shared/types';
import { readMelodies, writeMelodies, readComments, writeComments, findUserById, addLikeRecord, isFavorited, deleteMelodyById } from '../data/storage';
import { authMiddleware, optionalAuthMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

router.get('/melodies', optionalAuthMiddleware, (req: AuthRequest, res: Response) => {
  const sort = (req.query.sort as SortMode) || 'hot';
  const search = (req.query.search as string) || '';
  const durationRange = (req.query.durationRange as DurationRange) || 'all';
  const noteMin = req.query.noteMin ? Number(req.query.noteMin) : undefined;
  const noteMax = req.query.noteMax ? Number(req.query.noteMax) : undefined;
  const tag = (req.query.tag as string) || '';
  const page = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize) || 12));
  const cursor = (req.query.cursor as string) || '';
  let melodies = readMelodies();
  const userId = req.user?.id;

  if (search.trim()) {
    const keyword = search.trim().toLowerCase();
    melodies = melodies.filter(
      (m) =>
        m.title.toLowerCase().includes(keyword) ||
        m.author.toLowerCase().includes(keyword)
    );
  }

  if (durationRange === 'short') {
    melodies = melodies.filter((m) => m.duration < 30);
  } else if (durationRange === 'medium') {
    melodies = melodies.filter((m) => m.duration >= 30 && m.duration <= 120);
  } else if (durationRange === 'long') {
    melodies = melodies.filter((m) => m.duration > 120);
  }

  if (noteMin !== undefined && !Number.isNaN(noteMin)) {
    melodies = melodies.filter((m) => m.notes.length >= noteMin);
  }
  if (noteMax !== undefined && !Number.isNaN(noteMax)) {
    melodies = melodies.filter((m) => m.notes.length <= noteMax);
  }

  if (tag.trim()) {
    melodies = melodies.filter((m) => Array.isArray(m.tags) && m.tags.includes(tag.trim()));
  }

  if (sort === 'hot') {
    melodies = melodies.sort((a, b) => b.likes - a.likes || b.createdAt - a.createdAt);
  } else {
    melodies = melodies.sort((a, b) => b.createdAt - a.createdAt);
  }

  if (cursor) {
    const cursorIndex = melodies.findIndex(m => m.id === cursor);
    if (cursorIndex !== -1) {
      melodies = melodies.slice(cursorIndex + 1);
    }
  }

  const total = melodies.length;
  const totalPages = Math.ceil(total / pageSize);
  const start = cursor ? 0 : (page - 1) * pageSize;
  const paged = melodies.slice(start, start + pageSize);
  const hasMore = start + pageSize < total;
  const nextCursor = paged.length > 0 ? paged[paged.length - 1].id : null;

  const items = paged.map(m => {
    let authorUsername = m.authorUsername;
    if (!authorUsername) {
      const author = findUserById(m.authorId);
      authorUsername = author?.username || m.author;
    }
    return {
      id: m.id,
      title: m.title,
      author: m.author,
      authorId: m.authorId,
      authorUsername,
      duration: m.duration,
      createdAt: m.createdAt,
      likes: m.likes,
      noteCount: m.notes.length,
      hasLiked: userId ? m.likedBy.includes(userId) : false,
      hasFavorited: userId ? isFavorited(userId, m.id) : false,
      tags: Array.isArray(m.tags) ? m.tags : [],
    };
  });

  res.json({
    success: true,
    data: {
      items,
      pagination: {
        page,
        pageSize,
        total,
        totalPages,
        hasMore,
        nextCursor,
      },
    },
  });
});

router.get('/melodies/tags', (_req: AuthRequest, res: Response) => {
  const melodies = readMelodies();
  const tagCountMap = new Map<string, number>();
  melodies.forEach(m => {
    if (Array.isArray(m.tags)) {
      m.tags.forEach(tag => {
        tagCountMap.set(tag, (tagCountMap.get(tag) || 0) + 1);
      });
    }
  });
  const tags = Array.from(tagCountMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  res.json({ success: true, data: tags });
});

router.get('/melodies/:id', optionalAuthMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const melodies = readMelodies();
  const melody = melodies.find(m => m.id === id);
  const userId = req.user?.id;

  if (!melody) {
    return res.status(404).json({ success: false, data: null, message: '作品不存在' });
  }

  let authorUsername = melody.authorUsername;
  if (!authorUsername) {
    const author = findUserById(melody.authorId);
    authorUsername = author?.username || melody.author;
  }

  const melodyWithLikeStatus = {
    ...melody,
    authorUsername,
    hasLiked: userId ? melody.likedBy.includes(userId) : false,
    hasFavorited: userId ? isFavorited(userId, melody.id) : false,
  };

  res.json({ success: true, data: melodyWithLikeStatus });
});

router.post('/melodies', authMiddleware, (req: AuthRequest, res: Response) => {
  const { title, description, notes, duration, tags }: { title: string; description?: string; notes: MelodyNote[]; duration: number; tags?: string[] } = req.body;

  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  if (!title || !notes || !Array.isArray(notes) || notes.length === 0) {
    return res.status(400).json({ success: false, data: null, message: '参数不完整' });
  }

  const newMelody: Melody = {
    id: generateId(),
    title: title.trim() || '未命名作品',
    description: description?.trim() || '',
    author: req.user.nickname,
    authorId: req.user.id,
    authorUsername: req.user.username,
    notes,
    duration: duration || Math.max(...notes.map(n => n.startTime + n.duration)),
    createdAt: Date.now(),
    likes: 0,
    likedBy: [],
    tags: Array.isArray(tags) ? tags.slice(0, 3) : [],
  };

  const melodies = readMelodies();
  melodies.unshift(newMelody);
  writeMelodies(melodies);

  res.json({ success: true, data: { id: newMelody.id } });
});

router.put('/melodies/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, description, notes, duration, tags }: { title?: string; description?: string; notes?: MelodyNote[]; duration?: number; tags?: string[] } = req.body;

  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  const melodies = readMelodies();
  const melodyIndex = melodies.findIndex(m => m.id === id);

  if (melodyIndex === -1) {
    return res.status(404).json({ success: false, data: null, message: '作品不存在' });
  }

  const melody = melodies[melodyIndex];

  if (melody.authorId !== req.user.id) {
    return res.status(403).json({ success: false, data: null, message: '无权限修改此作品' });
  }

  if (title !== undefined) {
    melody.title = title.trim() || '未命名作品';
  }
  if (description !== undefined) {
    melody.description = description.trim() || '';
  }
  if (notes !== undefined && Array.isArray(notes)) {
    melody.notes = notes;
  }
  if (duration !== undefined) {
    melody.duration = duration;
  } else if (notes !== undefined && notes.length > 0) {
    melody.duration = Math.max(...notes.map(n => n.startTime + n.duration));
  }
  if (tags !== undefined) {
    melody.tags = Array.isArray(tags) ? tags.slice(0, 3) : [];
  }

  melodies[melodyIndex] = melody;
  writeMelodies(melodies);

  res.json({ success: true, data: melody });
});

router.post('/melodies/:id/like', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  const melodies = readMelodies();
  const melodyIndex = melodies.findIndex(m => m.id === id);

  if (melodyIndex === -1) {
    return res.status(404).json({ success: false, data: null, message: '作品不存在' });
  }

  const melody = melodies[melodyIndex];
  const userId = req.user.id;

  if (melody.likedBy.includes(userId)) {
    return res.status(400).json({ success: false, data: null, message: '您已经点过赞了' });
  }

  melody.likes += 1;
  melody.likedBy.push(userId);
  melodies[melodyIndex] = melody;
  writeMelodies(melodies);

  const likeRecord: LikeRecord = {
    id: generateId(),
    melodyId: id,
    userId,
    createdAt: Date.now(),
  };
  addLikeRecord(likeRecord);

  res.json({ success: true, data: { likes: melody.likes, hasLiked: true } });
});

function buildCommentTree(commentsWithUser: CommentWithUser[]): CommentThread[] {
  const commentMap = new Map<string, CommentThread>();
  const roots: CommentThread[] = [];

  commentsWithUser.forEach(c => {
    commentMap.set(c.id, {
      ...c,
      replies: [],
      replyCount: 0,
    });
  });

  commentsWithUser.forEach(c => {
    const thread = commentMap.get(c.id)!;
    if (c.parentId && commentMap.has(c.parentId)) {
      const parent = commentMap.get(c.parentId)!;
      parent.replies.push(thread);
    } else {
      roots.push(thread);
    }
  });

  function countReplies(thread: CommentThread): number {
    let count = thread.replies.length;
    thread.replies.forEach(r => {
      count += countReplies(r);
    });
    thread.replyCount = count;
    thread.replies.sort((a, b) => a.createdAt - b.createdAt);
    return count;
  }

  roots.forEach(root => {
    countReplies(root);
  });

  roots.sort((a, b) => b.createdAt - a.createdAt);

  return roots;
}

router.get('/melodies/:id/comments', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const comments = readComments()
    .filter(c => c.melodyId === id);

  const commentsWithUser: CommentWithUser[] = comments.map((c) => {
    const user = findUserById(c.authorId);
    return {
      ...c,
      authorUsername: user?.username || c.author,
      authorAvatar: user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(c.author)}`,
    };
  });

  const commentTree = buildCommentTree(commentsWithUser);

  res.json({ success: true, data: commentTree });
});

router.post('/melodies/:id/comments', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { content, parentId, replyToUserId, replyToUserNickname }: {
    content: string;
    parentId?: string | null;
    replyToUserId?: string | null;
    replyToUserNickname?: string | null;
  } = req.body;

  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  if (!content || !content.trim()) {
    return res.status(400).json({ success: false, data: null, message: '评论内容不能为空' });
  }

  let processedContent = content.trim();
  let resolvedReplyToUserId = replyToUserId;
  let resolvedReplyToUserNickname = replyToUserNickname;

  if (parentId) {
    const allComments = readComments();
    const parentComment = allComments.find(c => c.id === parentId);
    if (!parentComment) {
      return res.status(404).json({ success: false, data: null, message: '被回复的评论不存在' });
    }
    if (!resolvedReplyToUserId) {
      resolvedReplyToUserId = parentComment.authorId;
      resolvedReplyToUserNickname = parentComment.author;
    }
    if (resolvedReplyToUserNickname && !processedContent.startsWith(`@${resolvedReplyToUserNickname}`)) {
      processedContent = `@${resolvedReplyToUserNickname} ${processedContent}`;
    }
  }

  const newComment: Comment = {
    id: generateId(),
    melodyId: id,
    author: req.user.nickname,
    authorId: req.user.id,
    content: processedContent,
    createdAt: Date.now(),
    parentId: parentId || null,
    replyToUserId: resolvedReplyToUserId || null,
    replyToUserNickname: resolvedReplyToUserNickname || null,
  };

  const comments = readComments();
  comments.push(newComment);
  writeComments(comments);

  const commentWithUser: CommentWithUser = {
    ...newComment,
    authorUsername: req.user?.username || newComment.author,
    authorAvatar: req.user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(newComment.author)}`,
  };

  res.json({ success: true, data: commentWithUser });
});

router.delete('/melodies/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  const melodies = readMelodies();
  const melody = melodies.find(m => m.id === id);

  if (!melody) {
    return res.status(404).json({ success: false, data: null, message: '作品不存在' });
  }

  if (melody.authorId !== req.user.id) {
    return res.status(403).json({ success: false, data: null, message: '无权限删除此作品' });
  }

  const deleted = deleteMelodyById(id);

  if (deleted) {
    res.json({ success: true, data: null, message: '删除成功' });
  } else {
    res.status(500).json({ success: false, data: null, message: '删除失败' });
  }
});

export default router;
