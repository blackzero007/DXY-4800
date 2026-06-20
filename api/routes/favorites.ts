import { Router, Response } from 'express';
import { FavoriteRecord } from '../../shared/types';
import { readMelodies, findUserById, addFavoriteRecord, removeFavoriteRecord, isFavorited, getUserFavorites } from '../data/storage';
import { authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

router.get('/favorites', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  const userId = req.user.id;
  const favorites = getUserFavorites(userId);
  const melodies = readMelodies();

  const favoriteMelodies = favorites.map(fav => {
    const melody = melodies.find(m => m.id === fav.melodyId);
    if (!melody) return null;

    let authorUsername = melody.authorUsername;
    if (!authorUsername) {
      const author = findUserById(melody.authorId);
      authorUsername = author?.username || melody.author;
    }

    return {
      id: melody.id,
      title: melody.title,
      author: melody.author,
      authorId: melody.authorId,
      authorUsername,
      duration: melody.duration,
      createdAt: melody.createdAt,
      likes: melody.likes,
      noteCount: melody.notes.length,
      hasLiked: melody.likedBy.includes(userId),
      hasFavorited: true,
      favoritedAt: fav.createdAt,
      tags: Array.isArray(melody.tags) ? melody.tags : [],
    };
  }).filter(Boolean);

  res.json({ success: true, data: favoriteMelodies });
});

router.post('/favorites/:melodyId', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  const { melodyId } = req.params;
  const userId = req.user.id;

  const melodies = readMelodies();
  const melody = melodies.find(m => m.id === melodyId);
  if (!melody) {
    return res.status(404).json({ success: false, data: null, message: '作品不存在' });
  }

  if (isFavorited(userId, melodyId)) {
    return res.status(400).json({ success: false, data: null, message: '该作品已在收藏夹中' });
  }

  const favorite: FavoriteRecord = {
    id: generateId(),
    melodyId,
    userId,
    createdAt: Date.now(),
  };

  addFavoriteRecord(favorite);

  res.json({ success: true, data: { hasFavorited: true, favoritedAt: favorite.createdAt } });
});

router.delete('/favorites/:melodyId', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  const { melodyId } = req.params;
  const userId = req.user.id;

  const removed = removeFavoriteRecord(userId, melodyId);
  if (!removed) {
    return res.status(404).json({ success: false, data: null, message: '收藏记录不存在' });
  }

  res.json({ success: true, data: { hasFavorited: false } });
});

router.get('/favorites/check/:melodyId', authMiddleware, (req: AuthRequest, res: Response) => {
  if (!req.user) {
    return res.status(401).json({ success: false, data: null, message: '请先登录' });
  }

  const { melodyId } = req.params;
  const userId = req.user.id;
  const favorited = isFavorited(userId, melodyId);

  res.json({ success: true, data: { hasFavorited: favorited } });
});

export default router;
