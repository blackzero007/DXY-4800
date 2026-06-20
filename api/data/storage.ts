import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { Melody, Comment, MelodyNote, User, LikeRecord, FavoriteRecord } from '../../shared/types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, '..', 'data');

const MELODIES_FILE = path.join(DATA_DIR, 'melodies.json');
const COMMENTS_FILE = path.join(DATA_DIR, 'comments.json');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const LIKES_FILE = path.join(DATA_DIR, 'likes.json');
const FAVORITES_FILE = path.join(DATA_DIR, 'favorites.json');

const SAMPLE_NOTES: MelodyNote[] = [
  { note: 'C4', frequency: 261.63, startTime: 0, duration: 0.4, key: 'a' },
  { note: 'D4', frequency: 293.66, startTime: 0.5, duration: 0.4, key: 's' },
  { note: 'E4', frequency: 329.63, startTime: 1.0, duration: 0.4, key: 'd' },
  { note: 'F4', frequency: 349.23, startTime: 1.5, duration: 0.4, key: 'f' },
  { note: 'G4', frequency: 392.00, startTime: 2.0, duration: 0.6, key: 'g' },
  { note: 'A4', frequency: 440.00, startTime: 2.8, duration: 0.4, key: 'h' },
  { note: 'G4', frequency: 392.00, startTime: 3.4, duration: 0.4, key: 'g' },
  { note: 'E4', frequency: 329.63, startTime: 4.0, duration: 0.6, key: 'd' },
  { note: 'C4', frequency: 261.63, startTime: 4.8, duration: 0.4, key: 'a' },
  { note: 'D4', frequency: 293.66, startTime: 5.4, duration: 0.4, key: 's' },
  { note: 'C4', frequency: 261.63, startTime: 6.0, duration: 0.8, key: 'a' },
];

const TWINKLE_NOTES: MelodyNote[] = [
  { note: 'C4', frequency: 261.63, startTime: 0, duration: 0.4, key: 'a' },
  { note: 'C4', frequency: 261.63, startTime: 0.5, duration: 0.4, key: 'a' },
  { note: 'G4', frequency: 392.00, startTime: 1.0, duration: 0.4, key: 'g' },
  { note: 'G4', frequency: 392.00, startTime: 1.5, duration: 0.4, key: 'g' },
  { note: 'A4', frequency: 440.00, startTime: 2.0, duration: 0.4, key: 'h' },
  { note: 'A4', frequency: 440.00, startTime: 2.5, duration: 0.4, key: 'h' },
  { note: 'G4', frequency: 392.00, startTime: 3.0, duration: 0.8, key: 'g' },
  { note: 'F4', frequency: 349.23, startTime: 4.0, duration: 0.4, key: 'f' },
  { note: 'F4', frequency: 349.23, startTime: 4.5, duration: 0.4, key: 'f' },
  { note: 'E4', frequency: 329.63, startTime: 5.0, duration: 0.4, key: 'd' },
  { note: 'E4', frequency: 329.63, startTime: 5.5, duration: 0.4, key: 'd' },
  { note: 'D4', frequency: 293.66, startTime: 6.0, duration: 0.4, key: 's' },
  { note: 'D4', frequency: 293.66, startTime: 6.5, duration: 0.4, key: 's' },
  { note: 'C4', frequency: 261.63, startTime: 7.0, duration: 0.8, key: 'a' },
];

const ODE_NOTES: MelodyNote[] = [
  { note: 'E4', frequency: 329.63, startTime: 0, duration: 0.4, key: 'd' },
  { note: 'E4', frequency: 329.63, startTime: 0.5, duration: 0.4, key: 'd' },
  { note: 'F4', frequency: 349.23, startTime: 1.0, duration: 0.4, key: 'f' },
  { note: 'G4', frequency: 392.00, startTime: 1.5, duration: 0.4, key: 'g' },
  { note: 'G4', frequency: 392.00, startTime: 2.0, duration: 0.4, key: 'g' },
  { note: 'F4', frequency: 349.23, startTime: 2.5, duration: 0.4, key: 'f' },
  { note: 'E4', frequency: 329.63, startTime: 3.0, duration: 0.4, key: 'd' },
  { note: 'D4', frequency: 293.66, startTime: 3.5, duration: 0.4, key: 's' },
  { note: 'C4', frequency: 261.63, startTime: 4.0, duration: 0.4, key: 'a' },
  { note: 'C4', frequency: 261.63, startTime: 4.5, duration: 0.4, key: 'a' },
  { note: 'D4', frequency: 293.66, startTime: 5.0, duration: 0.4, key: 's' },
  { note: 'E4', frequency: 329.63, startTime: 5.5, duration: 0.4, key: 'd' },
  { note: 'E4', frequency: 329.63, startTime: 6.0, duration: 0.6, key: 'd' },
  { note: 'D4', frequency: 293.66, startTime: 6.8, duration: 0.2, key: 's' },
  { note: 'D4', frequency: 293.66, startTime: 7.2, duration: 0.8, key: 's' },
];

const INITIAL_USERS: User[] = [
  {
    id: 'user-1',
    username: 'chopin_fan',
    password: '$2a$10$7EqJtq98hPqEX7fNZaFWoO1Z7X7X7X7X7X7X7X7X7X7X7X7X7X7X',
    nickname: '肖邦小迷弟',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=chopin',
    createdAt: Date.now() - 86400000 * 10,
  },
  {
    id: 'user-2',
    username: 'mozart_reborn',
    password: '$2a$10$7EqJtq98hPqEX7fNZaFWoO1Z7X7X7X7X7X7X7X7X7X7X7X7X7X7X',
    nickname: '莫扎特转世',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=mozart',
    createdAt: Date.now() - 86400000 * 8,
  },
  {
    id: 'user-3',
    username: 'beethoven_fan',
    password: '$2a$10$7EqJtq98hPqEX7fNZaFWoO1Z7X7X7X7X7X7X7X7X7X7X7X7X7X7X',
    nickname: '贝多芬铁粉',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=beethoven',
    createdAt: Date.now() - 86400000 * 5,
  },
];

const INITIAL_MELODIES: Melody[] = [
  {
    id: 'sample-1',
    title: '升C小调练习曲',
    description: '一首充满激情的练习曲，展现了钢琴的丰富表现力',
    author: '肖邦小迷弟',
    authorId: 'user-1',
    authorUsername: 'chopin_fan',
    notes: SAMPLE_NOTES,
    duration: 7,
    createdAt: Date.now() - 86400000 * 3,
    likes: 128,
    likedBy: [],
    tags: ['古典', '练习'],
  },
  {
    id: 'sample-2',
    title: '小星星',
    description: '经典的童谣旋律，简单却令人难忘',
    author: '莫扎特转世',
    authorId: 'user-2',
    authorUsername: 'mozart_reborn',
    notes: TWINKLE_NOTES,
    duration: 8,
    createdAt: Date.now() - 86400000 * 2,
    likes: 256,
    likedBy: [],
    tags: ['流行', '原创'],
  },
  {
    id: 'sample-3',
    title: '欢乐颂',
    description: '贝多芬第九交响曲经典主题，充满欢乐与希望',
    author: '贝多芬铁粉',
    authorId: 'user-3',
    authorUsername: 'beethoven_fan',
    notes: ODE_NOTES,
    duration: 8,
    createdAt: Date.now() - 86400000,
    likes: 512,
    likedBy: [],
    tags: ['古典', '即兴'],
  },
];

const INITIAL_COMMENTS: Comment[] = [
  { id: 'c1', melodyId: 'sample-1', author: '音乐爱好者', authorId: 'user-3', content: '太好听了！求教程', createdAt: Date.now() - 86400000 * 2, parentId: null, replyToUserId: null, replyToUserNickname: null },
  { id: 'c1-r1', melodyId: 'sample-1', author: '肖邦小迷弟', authorId: 'user-1', content: '@音乐爱好者 谢谢支持！可以关注我，之后会出教程的～', createdAt: Date.now() - 86400000 * 2 + 3600000, parentId: 'c1', replyToUserId: 'user-3', replyToUserNickname: '音乐爱好者' },
  { id: 'c1-r1-r1', melodyId: 'sample-1', author: '音乐爱好者', authorId: 'user-3', content: '@肖邦小迷弟 太感谢了！已经关注了，坐等教程！', createdAt: Date.now() - 86400000 * 2 + 5400000, parentId: 'c1-r1', replyToUserId: 'user-1', replyToUserNickname: '肖邦小迷弟' },
  { id: 'c1-r1-r2', melodyId: 'sample-1', author: '莫扎特转世', authorId: 'user-2', content: '@肖邦小迷弟 期待+1！顺便问问用的什么音色呀？', createdAt: Date.now() - 86400000 * 2 + 6000000, parentId: 'c1-r1', replyToUserId: 'user-1', replyToUserNickname: '肖邦小迷弟' },
  { id: 'c1-r1-r2-r1', melodyId: 'sample-1', author: '肖邦小迷弟', authorId: 'user-1', content: '@莫扎特转世 用的是钢琴音色，比较经典～', createdAt: Date.now() - 86400000 * 2 + 6600000, parentId: 'c1-r1-r2', replyToUserId: 'user-2', replyToUserNickname: '莫扎特转世' },
  { id: 'c2', melodyId: 'sample-1', author: '新手小白', authorId: 'user-1', content: '我也想弹成这样...', createdAt: Date.now() - 86400000, parentId: null, replyToUserId: null, replyToUserNickname: null },
  { id: 'c2-r1', melodyId: 'sample-1', author: '莫扎特转世', authorId: 'user-2', content: '@新手小白 多练习就好啦！先从简单的曲子开始～', createdAt: Date.now() - 86400000 + 1800000, parentId: 'c2', replyToUserId: 'user-1', replyToUserNickname: '新手小白' },
  { id: 'c2-r1-r1', melodyId: 'sample-1', author: '新手小白', authorId: 'user-1', content: '@莫扎特转世 好的！请问有推荐的入门曲目吗？', createdAt: Date.now() - 86400000 + 2700000, parentId: 'c2-r1', replyToUserId: 'user-2', replyToUserNickname: '莫扎特转世' },
  { id: 'c3', melodyId: 'sample-2', author: '童年回忆', authorId: 'user-2', content: '满满的童年回忆！', createdAt: Date.now() - 86400000, parentId: null, replyToUserId: null, replyToUserNickname: null },
  { id: 'c3-r1', melodyId: 'sample-2', author: '贝多芬铁粉', authorId: 'user-3', content: '@童年回忆 是啊，每次听都想起小时候学琴的日子', createdAt: Date.now() - 86400000 + 3600000, parentId: 'c3', replyToUserId: 'user-2', replyToUserNickname: '童年回忆' },
  { id: 'c3-r1-r1', melodyId: 'sample-2', author: '童年回忆', authorId: 'user-2', content: '@贝多芬铁粉 哈哈同感！妈妈逼着练琴的日子😂', createdAt: Date.now() - 86400000 + 5400000, parentId: 'c3-r1', replyToUserId: 'user-3', replyToUserNickname: '贝多芬铁粉' },
  { id: 'c3-r2', melodyId: 'sample-2', author: '肖邦小迷弟', authorId: 'user-1', content: '@童年回忆 经典就是经典！小星星永不过时✨', createdAt: Date.now() - 86400000 + 7200000, parentId: 'c3', replyToUserId: 'user-2', replyToUserNickname: '童年回忆' },
  { id: 'c4', melodyId: 'sample-3', author: '古典控', authorId: 'user-1', content: '经典永不过时 🎵', createdAt: Date.now() - 3600000, parentId: null, replyToUserId: null, replyToUserNickname: null },
  { id: 'c5', melodyId: 'sample-3', author: '钢琴初学者', authorId: 'user-2', content: '这个我也能弹！', createdAt: Date.now() - 1800000, parentId: null, replyToUserId: null, replyToUserNickname: null },
  { id: 'c5-r1', melodyId: 'sample-3', author: '贝多芬铁粉', authorId: 'user-3', content: '@钢琴初学者 厉害！加油练习呀💪', createdAt: Date.now() - 900000, parentId: 'c5', replyToUserId: 'user-2', replyToUserNickname: '钢琴初学者' },
  { id: 'c5-r1-r1', melodyId: 'sample-3', author: '钢琴初学者', authorId: 'user-2', content: '@贝多芬铁粉 谢谢！正在努力中～', createdAt: Date.now() - 600000, parentId: 'c5-r1', replyToUserId: 'user-3', replyToUserNickname: '贝多芬铁粉' },
];

const INITIAL_LIKES: LikeRecord[] = [
  { id: 'like-1', melodyId: 'sample-1', userId: 'user-2', createdAt: Date.now() - 3600000 * 2 },
  { id: 'like-2', melodyId: 'sample-1', userId: 'user-3', createdAt: Date.now() - 3600000 * 1.5 },
  { id: 'like-3', melodyId: 'sample-1', userId: 'user-1', createdAt: Date.now() - 86400000 * 2 },
  { id: 'like-4', melodyId: 'sample-2', userId: 'user-1', createdAt: Date.now() - 3600000 * 5 },
  { id: 'like-5', melodyId: 'sample-2', userId: 'user-3', createdAt: Date.now() - 3600000 * 3 },
  { id: 'like-6', melodyId: 'sample-2', userId: 'user-2', createdAt: Date.now() - 86400000 },
  { id: 'like-7', melodyId: 'sample-3', userId: 'user-1', createdAt: Date.now() - 3600000 * 8 },
  { id: 'like-8', melodyId: 'sample-3', userId: 'user-2', createdAt: Date.now() - 3600000 * 6 },
  { id: 'like-9', melodyId: 'sample-3', userId: 'user-3', createdAt: Date.now() - 3600000 * 4 },
  { id: 'like-10', melodyId: 'sample-3', userId: 'user-1', createdAt: Date.now() - 86400000 * 2 },
  { id: 'like-11', melodyId: 'sample-2', userId: 'user-1', createdAt: Date.now() - 86400000 * 5 },
  { id: 'like-12', melodyId: 'sample-1', userId: 'user-3', createdAt: Date.now() - 86400000 * 6 },
];

const INITIAL_FAVORITES: FavoriteRecord[] = [];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(INITIAL_USERS, null, 2));
  }
  if (!fs.existsSync(MELODIES_FILE)) {
    fs.writeFileSync(MELODIES_FILE, JSON.stringify(INITIAL_MELODIES, null, 2));
  }
  if (!fs.existsSync(COMMENTS_FILE)) {
    fs.writeFileSync(COMMENTS_FILE, JSON.stringify(INITIAL_COMMENTS, null, 2));
  }
  if (!fs.existsSync(LIKES_FILE)) {
    fs.writeFileSync(LIKES_FILE, JSON.stringify(INITIAL_LIKES, null, 2));
  }
  if (!fs.existsSync(FAVORITES_FILE)) {
    fs.writeFileSync(FAVORITES_FILE, JSON.stringify(INITIAL_FAVORITES, null, 2));
  }
}

export function readUsers(): User[] {
  ensureDataDir();
  try {
    const data = fs.readFileSync(USERS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return INITIAL_USERS;
  }
}

export function writeUsers(users: User[]): void {
  ensureDataDir();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

export function findUserByUsername(username: string): User | undefined {
  const users = readUsers();
  return users.find(u => u.username.toLowerCase() === username.toLowerCase());
}

export function findUserById(id: string): User | undefined {
  const users = readUsers();
  return users.find(u => u.id === id);
}

export function addUser(user: User): User {
  const users = readUsers();
  users.push(user);
  writeUsers(users);
  return user;
}

export function readMelodies(): Melody[] {
  ensureDataDir();
  try {
    const data = fs.readFileSync(MELODIES_FILE, 'utf-8');
    const melodies = JSON.parse(data);
    return melodies.map((m: Melody) => ({
      description: '',
      tags: [],
      ...m,
    }));
  } catch {
    return INITIAL_MELODIES;
  }
}

export function writeMelodies(melodies: Melody[]): void {
  ensureDataDir();
  fs.writeFileSync(MELODIES_FILE, JSON.stringify(melodies, null, 2));
}

export function deleteMelodyById(melodyId: string): boolean {
  const melodies = readMelodies();
  const index = melodies.findIndex(m => m.id === melodyId);
  if (index === -1) return false;
  melodies.splice(index, 1);
  writeMelodies(melodies);

  const comments = readComments();
  const filteredComments = comments.filter(c => c.melodyId !== melodyId);
  if (filteredComments.length !== comments.length) {
    writeComments(filteredComments);
  }

  const likes = readLikes();
  const filteredLikes = likes.filter(l => l.melodyId !== melodyId);
  if (filteredLikes.length !== likes.length) {
    writeLikes(filteredLikes);
  }

  const favorites = readFavorites();
  const filteredFavorites = favorites.filter(f => f.melodyId !== melodyId);
  if (filteredFavorites.length !== favorites.length) {
    writeFavorites(filteredFavorites);
  }

  return true;
}

export function readComments(): Comment[] {
  ensureDataDir();
  try {
    const data = fs.readFileSync(COMMENTS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return INITIAL_COMMENTS;
  }
}

export function writeComments(comments: Comment[]): void {
  ensureDataDir();
  fs.writeFileSync(COMMENTS_FILE, JSON.stringify(comments, null, 2));
}

export function readLikes(): LikeRecord[] {
  ensureDataDir();
  try {
    const data = fs.readFileSync(LIKES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return INITIAL_LIKES;
  }
}

export function writeLikes(likes: LikeRecord[]): void {
  ensureDataDir();
  fs.writeFileSync(LIKES_FILE, JSON.stringify(likes, null, 2));
}

export function addLikeRecord(record: LikeRecord): LikeRecord {
  const likes = readLikes();
  likes.push(record);
  writeLikes(likes);
  return record;
}

export function readFavorites(): FavoriteRecord[] {
  ensureDataDir();
  try {
    const data = fs.readFileSync(FAVORITES_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return INITIAL_FAVORITES;
  }
}

export function writeFavorites(favorites: FavoriteRecord[]): void {
  ensureDataDir();
  fs.writeFileSync(FAVORITES_FILE, JSON.stringify(favorites, null, 2));
}

export function addFavoriteRecord(record: FavoriteRecord): FavoriteRecord {
  const favorites = readFavorites();
  favorites.push(record);
  writeFavorites(favorites);
  return record;
}

export function removeFavoriteRecord(userId: string, melodyId: string): boolean {
  const favorites = readFavorites();
  const index = favorites.findIndex(f => f.userId === userId && f.melodyId === melodyId);
  if (index !== -1) {
    favorites.splice(index, 1);
    writeFavorites(favorites);
    return true;
  }
  return false;
}

export function isFavorited(userId: string, melodyId: string): boolean {
  const favorites = readFavorites();
  return favorites.some(f => f.userId === userId && f.melodyId === melodyId);
}

export function getUserFavorites(userId: string): FavoriteRecord[] {
  const favorites = readFavorites();
  return favorites.filter(f => f.userId === userId).sort((a, b) => b.createdAt - a.createdAt);
}

ensureDataDir();
