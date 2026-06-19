import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UserPublic, LoginRequest, RegisterRequest, AuthResponse, ApiResponse } from '@shared/types';
import { authApi } from '@/services/api';

interface AuthState {
  user: UserPublic | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (data: LoginRequest) => Promise<boolean>;
  register: (data: RegisterRequest) => Promise<boolean>;
  logout: () => void;
  getCurrentUser: () => Promise<boolean>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (data: LoginRequest): Promise<boolean> => {
        set({ isLoading: true, error: null });
        try {
          const res = await authApi.login(data);
          if (res.success) {
            const { token, user } = res.data;
            set({ token, user, isAuthenticated: true, isLoading: false });
            return true;
          } else {
            set({ error: res.message || '登录失败', isLoading: false });
            return false;
          }
        } catch (err) {
          set({ error: '网络错误，请稍后重试', isLoading: false });
          return false;
        }
      },

      register: async (data: RegisterRequest): Promise<boolean> => {
        set({ isLoading: true, error: null });
        try {
          const res = await authApi.register(data);
          if (res.success) {
            const { token, user } = res.data;
            set({ token, user, isAuthenticated: true, isLoading: false });
            return true;
          } else {
            set({ error: res.message || '注册失败', isLoading: false });
            return false;
          }
        } catch (err) {
          set({ error: '网络错误，请稍后重试', isLoading: false });
          return false;
        }
      },

      logout: () => {
        set({ user: null, token: null, isAuthenticated: false, error: null });
        try {
          authApi.logout();
        } catch (err) {
          console.error('Logout error:', err);
        }
      },

      getCurrentUser: async (): Promise<boolean> => {
        const { token } = get();
        if (!token) {
          set({ isAuthenticated: false, user: null });
          return false;
        }

        set({ isLoading: true });
        try {
          const res = await authApi.getCurrentUser();
          if (res.success) {
            set({ user: res.data, isAuthenticated: true, isLoading: false });
            return true;
          } else {
            set({ user: null, token: null, isAuthenticated: false, isLoading: false });
            return false;
          }
        } catch (err) {
          set({ user: null, token: null, isAuthenticated: false, isLoading: false });
          return false;
        }
      },

      clearError: () => {
        set({ error: null });
      },
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ token: state.token, user: state.user, isAuthenticated: state.isAuthenticated }),
    }
  )
);
