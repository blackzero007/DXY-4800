import { Router, type Response } from 'express';
import { SortMode, UserProfile } from '../../shared/types';
import { findUserByUsername, readMelodies } from '../data/storage';
import { optionalAuthMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

router.get('/users/:username', optionalAuthMiddleware, (req: AuthRequest, res: Response) => {
  const { username } = req.params;
  const user = findUserByUsername(username);

  if (!user) {
    return res.status(404).json({ success: false, data: null, message: '用户不存在' });
  }

  const melodies = readMelodies().filter((m) => m.authorId === user.id);
  const totalLikes = melodies.reduce((sum, m) => sum + m.likes, 0);

  const profile: UserProfile = {
    id: user.id,
    username: user.username,
    nickname: user.nickname,
    avatar: user.avatar,
    createdAt: user.createdAt,
    melodyCount: melodies.length,
    totalLikes,
  };

  res.json({ success: true, data: profile });
});

router.get('/users/:username/melodies', optionalAuthMiddleware, (req: AuthRequest, res: Response) => {
  const { username } = req.params;
  const sort = (req.query.sort as SortMode) || 'hot';
  const user = findUserByUsername(username);
  const userId = req.user?.id;

  if (!user) {
    return res.status(404).json({ success: false, data: null, message: '用户不存在' });
  }

  let melodies = readMelodies().filter((m) => m.authorId === user.id);

  if (sort === 'hot') {
    melodies = melodies.sort((a, b) => b.likes - a.likes);
  } else {
    melodies = melodies.sort((a, b) => b.createdAt - a.createdAt);
  }

  const result = melodies.map((m) => {
    let authorUsername = m.authorUsername;
    if (!authorUsername) {
      authorUsername = user.username;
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
      tags: Array.isArray(m.tags) ? m.tags : [],
    };
  });

  res.json({ success: true, data: result });
});

export default router;
