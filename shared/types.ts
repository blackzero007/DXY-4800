export interface MelodyNote {
  note: string;
  frequency: number;
  startTime: number;
  duration: number;
  key: string;
}

export interface Melody {
  id: string;
  title: string;
  author: string;
  notes: MelodyNote[];
  duration: number;
  createdAt: number;
  likes: number;
  likedBy: string[];
}

export interface Comment {
  id: string;
  melodyId: string;
  author: string;
  content: string;
  createdAt: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

export type SortMode = 'hot' | 'latest';
