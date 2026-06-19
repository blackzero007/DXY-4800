import { Router, Request, Response } from 'express';
import { Melody, Comment, MelodyNote, SortMode } from '../../shared/types';
import { readMelodies, writeMelodies, readComments, writeComments } from '../data/storage';

const router = Router();

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

router.get('/melodies', (req: Request, res: Response) => {
  const sort = (req.query.sort as SortMode) || 'hot';
  let melodies = readMelodies();

  if (sort === 'hot') {
    melodies = melodies.sort((a, b) => b.likes - a.likes);
  } else {
    melodies = melodies.sort((a, b) => b.createdAt - a.createdAt);
  }

  const result = melodies.map(m => ({
    id: m.id,
    title: m.title,
    author: m.author,
    duration: m.duration,
    createdAt: m.createdAt,
    likes: m.likes,
    noteCount: m.notes.length,
  }));

  res.json({ success: true, data: result });
});

router.get('/melodies/:id', (req: Request, res: Response) => {
  const { id } = req.params;
  const melodies = readMelodies();
  const melody = melodies.find(m => m.id === id);

  if (!melody) {
    return res.status(404).json({ success: false, data: null, message: '作品不存在' });
  }

  res.json({ success: true, data: melody });
});

router.post('/melodies', (req: Request, res: Response) => {
  const { title, author, notes, duration }: { title: string; author: string; notes: MelodyNote[]; duration: number } = req.body;

  if (!title || !notes || !Array.isArray(notes) || notes.length === 0) {
    return res.status(400).json({ success: false, data: null, message: '参数不完整' });
  }

  const newMelody: Melody = {
    id: generateId(),
    title: title.trim() || '未命名作品',
    author: author?.trim() || '匿名艺术家',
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

router.post('/melodies/:id/like', (req: Request, res: Response) => {
  const { id } = req.params;
  const melodies = readMelodies();
  const melodyIndex = melodies.findIndex(m => m.id === id);

  if (melodyIndex === -1) {
    return res.status(404).json({ success: false, data: null, message: '作品不存在' });
  }

  const melody = melodies[melodyIndex];
  melody.likes += 1;
  melodies[melodyIndex] = melody;
  writeMelodies(melodies);

  res.json({ success: true, data: { likes: melody.likes } });
});

router.get('/melodies/:id/comments', (req: Request, res: Response) => {
  const { id } = req.params;
  const comments = readComments()
    .filter(c => c.melodyId === id)
    .sort((a, b) => b.createdAt - a.createdAt);

  res.json({ success: true, data: comments });
});

router.post('/melodies/:id/comments', (req: Request, res: Response) => {
  const { id } = req.params;
  const { author, content }: { author: string; content: string } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ success: false, data: null, message: '评论内容不能为空' });
  }

  const newComment: Comment = {
    id: generateId(),
    melodyId: id,
    author: author?.trim() || '匿名用户',
    content: content.trim(),
    createdAt: Date.now(),
  };

  const comments = readComments();
  comments.push(newComment);
  writeComments(comments);

  res.json({ success: true, data: newComment });
});

export default router;
