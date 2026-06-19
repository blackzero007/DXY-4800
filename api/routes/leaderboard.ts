import { Router, Response } from 'express';
import { LeaderboardType, LeaderboardEntry } from '../../shared/types';
import { readLikes, readMelodies, findUserById } from '../data/storage';

const router = Router();

function getTimeRange(type: LeaderboardType): number {
  const now = Date.now();
  switch (type) {
    case 'daily':
      return now - 24 * 60 * 60 * 1000;
    case 'weekly':
      return now - 7 * 24 * 60 * 60 * 1000;
    case 'monthly':
      return now - 30 * 24 * 60 * 60 * 1000;
    default:
      return now - 24 * 60 * 60 * 1000;
  }
}

router.get('/leaderboard', (req, res: Response) => {
  const type = (req.query.type as LeaderboardType) || 'daily';
  const validTypes: LeaderboardType[] = ['daily', 'weekly', 'monthly'];

  if (!validTypes.includes(type)) {
    return res.status(400).json({ success: false, data: null, message: '无效的榜单类型' });
  }

  const timeThreshold = getTimeRange(type);
  const likes = readLikes();
  const melodies = readMelodies();

  const likeCounts = new Map<string, number>();
  likes.forEach((like) => {
    if (like.createdAt >= timeThreshold) {
      likeCounts.set(like.melodyId, (likeCounts.get(like.melodyId) || 0) + 1);
    }
  });

  const entries: LeaderboardEntry[] = [];
  likeCounts.forEach((likesIncrement, melodyId) => {
    const melody = melodies.find((m) => m.id === melodyId);
    if (melody) {
      let authorUsername = melody.authorUsername;
      if (!authorUsername) {
        const author = findUserById(melody.authorId);
        authorUsername = author?.username || melody.author;
      }
      entries.push({
        rank: 0,
        melodyId,
        title: melody.title,
        author: melody.author,
        authorId: melody.authorId,
        authorUsername,
        likesIncrement,
      });
    }
  });

  entries.sort((a, b) => b.likesIncrement - a.likesIncrement);

  const topEntries = entries.slice(0, 20).map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));

  res.json({ success: true, data: topEntries });
});

export default router;
