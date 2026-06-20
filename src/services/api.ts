import { Melody, MelodyNote, CommentWithUser, CommentThread, SortMode, ApiResponse, LoginRequest, RegisterRequest, AuthResponse, UserPublic, UserProfile, DurationRange, LeaderboardType, LeaderboardEntry } from '@shared/types';

const API_BASE = '/api';

function getToken(): string | null {
  try {
    const stored = localStorage.getItem('auth-storage');
    if (stored) {
      const parsed = JSON.parse(stored);
      return parsed.state?.token || null;
    }
  } catch {
    return null;
  }
  return null;
}

async function request<T>(url: string, options?: RequestInit, _requireAuth: boolean = false): Promise<ApiResponse<T>> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string>),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${url}`, {
    ...options,
    headers,
  });
  return res.json();
}

export interface MelodySummary {
  id: string;
  title: string;
  author: string;
  authorId: string;
  authorUsername: string;
  duration: number;
  createdAt: number;
  likes: number;
  noteCount: number;
  hasLiked: boolean;
  hasFavorited?: boolean;
  favoritedAt?: number;
  tags: string[];
}

export const authApi = {
  register: (data: RegisterRequest) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(data) }),
  login: (data: LoginRequest) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  logout: () =>
    request<null>('/auth/logout', { method: 'POST' }),
  getCurrentUser: () =>
    request<UserPublic>('/auth/me', {}, true),
};

export interface PaginationInfo {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasMore: boolean;
  nextCursor: string | null;
}

export interface PaginatedMelodies {
  items: MelodySummary[];
  pagination: PaginationInfo;
}

export interface ListMelodiesParams {
  sort?: SortMode;
  search?: string;
  durationRange?: DurationRange;
  noteMin?: number;
  noteMax?: number;
  tag?: string;
  page?: number;
  pageSize?: number;
  cursor?: string;
}

export interface TagInfo {
  name: string;
  count: number;
}

export const melodyApi = {
  list: (params: ListMelodiesParams = {}) => {
    const query = new URLSearchParams();
    if (params.sort) query.append('sort', params.sort);
    if (params.search) query.append('search', params.search);
    if (params.durationRange) query.append('durationRange', params.durationRange);
    if (params.noteMin !== undefined) query.append('noteMin', String(params.noteMin));
    if (params.noteMax !== undefined) query.append('noteMax', String(params.noteMax));
    if (params.tag) query.append('tag', params.tag);
    if (params.page !== undefined) query.append('page', String(params.page));
    if (params.pageSize !== undefined) query.append('pageSize', String(params.pageSize));
    if (params.cursor) query.append('cursor', params.cursor);
    const queryStr = query.toString();
    return request<PaginatedMelodies>(`/melodies${queryStr ? `?${queryStr}` : ''}`);
  },
  get: (id: string) => request<Melody & { hasLiked: boolean; hasFavorited: boolean }>(`/melodies/${id}`),
  create: (data: { title: string; notes: MelodyNote[]; duration: number; tags?: string[] }) =>
    request<{ id: string }>('/melodies', { method: 'POST', body: JSON.stringify(data) }, true),
  update: (id: string, data: { title?: string; description?: string; notes?: MelodyNote[]; duration?: number; tags?: string[] }) =>
    request<Melody>(`/melodies/${id}`, { method: 'PUT', body: JSON.stringify(data) }, true),
  remove: (id: string) =>
    request<null>(`/melodies/${id}`, { method: 'DELETE' }, true),
  like: (id: string) =>
    request<{ likes: number; hasLiked: boolean }>(`/melodies/${id}/like`, { method: 'POST' }, true),
  getComments: (id: string) => request<CommentThread[]>(`/melodies/${id}/comments`),
  addComment: (id: string, data: { content: string; parentId?: string | null; replyToUserId?: string | null; replyToUserNickname?: string | null }) =>
    request<CommentWithUser>(`/melodies/${id}/comments`, { method: 'POST', body: JSON.stringify(data) }, true),
  getTags: () =>
    request<TagInfo[]>('/melodies/tags'),
};

export const userApi = {
  getProfile: (username: string) =>
    request<UserProfile>(`/users/${username}`),
  listMelodies: (username: string, sort?: SortMode) => {
    const query = new URLSearchParams();
    if (sort) query.append('sort', sort);
    const queryStr = query.toString();
    return request<MelodySummary[]>(`/users/${username}/melodies${queryStr ? `?${queryStr}` : ''}`);
  },
};

export const leaderboardApi = {
  getLeaderboard: (type: LeaderboardType = 'daily') =>
    request<LeaderboardEntry[]>(`/leaderboard?type=${type}`),
};

export const favoritesApi = {
  list: () =>
    request<MelodySummary[]>('/favorites', {}, true),
  add: (melodyId: string) =>
    request<{ hasFavorited: boolean; favoritedAt: number }>(`/favorites/${melodyId}`, { method: 'POST' }, true),
  remove: (melodyId: string) =>
    request<{ hasFavorited: boolean }>(`/favorites/${melodyId}`, { method: 'DELETE' }, true),
  check: (melodyId: string) =>
    request<{ hasFavorited: boolean }>(`/favorites/check/${melodyId}`, {}, true),
};
