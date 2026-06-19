import { Melody, MelodyNote, Comment, SortMode, ApiResponse } from '@shared/types';

const API_BASE = '/api';

async function request<T>(url: string, options?: RequestInit): Promise<ApiResponse<T>> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  return res.json();
}

export interface MelodySummary {
  id: string;
  title: string;
  author: string;
  duration: number;
  createdAt: number;
  likes: number;
  noteCount: number;
}

export const melodyApi = {
  list: (sort: SortMode = 'hot') => request<MelodySummary[]>(`/melodies?sort=${sort}`),
  get: (id: string) => request<Melody>(`/melodies/${id}`),
  create: (data: { title: string; author: string; notes: MelodyNote[]; duration: number }) =>
    request<{ id: string }>('/melodies', { method: 'POST', body: JSON.stringify(data) }),
  like: (id: string) => request<{ likes: number }>(`/melodies/${id}/like`, { method: 'POST' }),
  getComments: (id: string) => request<Comment[]>(`/melodies/${id}/comments`),
  addComment: (id: string, data: { author: string; content: string }) =>
    request<Comment>(`/melodies/${id}/comments`, { method: 'POST', body: JSON.stringify(data) }),
};
