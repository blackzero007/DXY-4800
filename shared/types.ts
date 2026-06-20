export interface MelodyNote {
  note: string;
  frequency: number;
  startTime: number;
  duration: number;
  key: string;
  channel?: 'left' | 'right';
}

export interface Track {
  id: string;
  name: string;
  notes: MelodyNote[];
  color: string;
  muted: boolean;
  solo: boolean;
  volume: number;
}

export interface DuetMelody {
  leftNotes: MelodyNote[];
  rightNotes: MelodyNote[];
  duration: number;
}

export interface Melody {
  id: string;
  title: string;
  description: string;
  author: string;
  authorId: string;
  authorUsername: string;
  notes: MelodyNote[];
  duration: number;
  createdAt: number;
  likes: number;
  likedBy: string[];
  tags: string[];
}

export interface Comment {
  id: string;
  melodyId: string;
  author: string;
  authorId: string;
  content: string;
  createdAt: number;
  parentId?: string | null;
  replyToUserId?: string | null;
  replyToUserNickname?: string | null;
}

export interface CommentWithUser extends Comment {
  authorUsername: string;
  authorAvatar: string;
}

export interface CommentThread extends CommentWithUser {
  replies: CommentThread[];
  replyCount: number;
}

export interface User {
  id: string;
  username: string;
  password: string;
  nickname: string;
  avatar: string;
  createdAt: number;
}

export interface UserPublic {
  id: string;
  username: string;
  nickname: string;
  avatar: string;
  createdAt: number;
}

export interface UserProfile extends UserPublic {
  melodyCount: number;
  totalLikes: number;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  confirmPassword: string;
  nickname: string;
}

export interface AuthResponse {
  token: string;
  user: UserPublic;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export type SortMode = 'hot' | 'latest';

export type DurationRange = 'all' | 'short' | 'medium' | 'long';

export type LeaderboardType = 'daily' | 'weekly' | 'monthly';

export interface MelodyFilterParams {
  search?: string;
  durationRange?: DurationRange;
  noteMin?: number;
  noteMax?: number;
  sort?: SortMode;
  tag?: string;
}

export interface LikeRecord {
  id: string;
  melodyId: string;
  userId: string;
  createdAt: number;
}

export interface FavoriteRecord {
  id: string;
  melodyId: string;
  userId: string;
  createdAt: number;
}

export interface LeaderboardEntry {
  rank: number;
  melodyId: string;
  title: string;
  author: string;
  authorId: string;
  authorUsername: string;
  likesIncrement: number;
}
