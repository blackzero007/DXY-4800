import { Melody, MelodyNote, Comment, SortMode, ApiResponse, LoginRequest, RegisterRequest, AuthResponse, UserPublic } from '@shared/types';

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
  duration: number;
  createdAt: number;
  likes: number;
  noteCount: number;
  hasLiked: boolean;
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

export const melodyApi = {
  list: (sort: SortMode = 'hot') => request<MelodySummary[]>(`/melodies?sort=${sort}`),
  get: (id: string) => request<Melody & { hasLiked: boolean }>(`/melodies/${id}`),
  create: (data: { title: string; notes: MelodyNote[]; duration: number }) =>
    request<{ id: string }>('/melodies', { method: 'POST', body: JSON.stringify(data) }, true),
  update: (id: string, data: { title?: string; notes?: MelodyNote[]; duration?: number }) =>
    request<Melody>(`/melodies/${id}`, { method: 'PUT', body: JSON.stringify(data) }, true),
  like: (id: string) =>
    request<{ likes: number; hasLiked: boolean }>(`/melodies/${id}/like`, { method: 'POST' }, true),
  getComments: (id: string) => request<Comment[]>(`/melodies/${id}/comments`),
  addComment: (id: string, data: { content: string }) =>
    request<Comment>(`/melodies/${id}/comments`, { method: 'POST', body: JSON.stringify(data) }, true),
};
