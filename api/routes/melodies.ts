import { Router, Response } from 'express';
import { Melody, Comment, MelodyNote, SortMode, DurationRange } from '../../shared/types';
import { readMelodies, writeMelodies, readComments, writeComments } from '../data/storage';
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

  if (sort === 'hot') {
    melodies = melodies.sort((a, b) => b.likes - a.likes);
  } else {
    melodies = melodies.sort((a, b) => b.createdAt - a.createdAt);
  }

  const result = melodies.map(m => ({
    id: m.id,
    title: m.title,
    author: m.author,
    authorId: m.authorId,
    duration: m.duration,
    createdAt: m.createdAt,
    likes: m.likes,
    noteCount: m.notes.length,
    hasLiked: userId ? m.likedBy.includes(userId) : false,
  }));

  res.json({ success: true, data: result });
});

router.get('/melodies/:id', optionalAuthMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const melodies = readMelodies();
  const melody = melodies.find(m => m.id === id);
  const userId = req.user?.id;

  if (!melody) {
    return res.status(404).json({ success: false, data: null, message: '作品不存在' });
  }

  const melodyWithLikeStatus = {
    ...melody,
    hasLiked: userId ? melody.likedBy.includes(userId) : false,
  };

  res.json({ success: true, data: melodyWithLikeStatus });
});

router.post('/melodies', authMiddleware, (req: AuthRequest, res: Response) => {
  const { title, notes, duration }: { title: string; notes: MelodyNote[]; duration: number } = req.body;

  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  if (!title || !notes || !Array.isArray(notes) || notes.length === 0) {
    return res.status(400).json({ success: false, data: null, message: '参数不完整' });
  }

  const newMelody: Melody = {
    id: generateId(),
    title: title.trim() || '未命名作品',
    author: req.user.nickname,
    authorId: req.user.id,
    notes,
    duration: duration || Math.max(...notes.map(n => n.startTime + n.duration)),
    createdAt: Date.now(),
    likes: 0,
    likedBy: [],
  };

  const melodies = readMelodies();
  melodies.unshift(newMelody);
  writeMelodies(melodies);

  res.json({ success: true, data: { id: newMelody.id } });
});

router.put('/melodies/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, notes, duration }: { title?: string; notes?: MelodyNote[]; duration?: number } = req.body;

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
  if (notes !== undefined && Array.isArray(notes)) {
    melody.notes = notes;
  }
  if (duration !== undefined) {
    melody.duration = duration;
  } else if (notes !== undefined && notes.length > 0) {
    melody.duration = Math.max(...notes.map(n => n.startTime + n.duration));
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

  res.json({ success: true, data: { likes: melody.likes, hasLiked: true } });
});

router.get('/melodies/:id/comments', (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const comments = readComments()
    .filter(c => c.melodyId === id)
    .sort((a, b) => b.createdAt - a.createdAt);

  res.json({ success: true, data: comments });
});

router.post('/melodies/:id/comments', authMiddleware, (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { content }: { content: string } = req.body;

  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  if (!content || !content.trim()) {
    return res.status(400).json({ success: false, data: null, message: '评论内容不能为空' });
  }

  const newComment: Comment = {
    id: generateId(),
    melodyId: id,
    author: req.user.nickname,
    authorId: req.user.id,
    content: content.trim(),
    createdAt: Date.now(),
  };

  const comments = readComments();
  comments.push(newComment);
  writeComments(comments);

  res.json({ success: true, data: newComment });
});

export default router;
