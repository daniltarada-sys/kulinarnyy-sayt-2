// src/store/authStore.ts
import { create } from 'zustand';
import { api, tokenStore, ApiError, type UserOut } from '../api/client';

interface AuthState {
  user: UserOut | null;
  loading: boolean;
  initialized: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  bootstrap: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loading: false,
  initialized: false,

  async login(email, password) {
    set({ loading: true });
    try {
      const tokens = await api.login(email, password);
      tokenStore.set(tokens.access_token, tokens.refresh_token);
      const me = await api.me();
      set({ user: me });
    } finally {
      set({ loading: false });
    }
  },

  async register(email, password) {
    set({ loading: true });
    try {
      await api.register(email, password);
    } finally {
      set({ loading: false });
    }
  },

  logout() {
    tokenStore.clear();
    set({ user: null });
  },

  /** Восстанавливаем сессию по сохранённому токену при загрузке приложения. */
  async bootstrap() {
    if (tokenStore.access) {
      try {
        const me = await api.me();
        set({ user: me });
      } catch (e) {
        if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
          tokenStore.clear();
        }
      }
    }
    set({ initialized: true });
  },
}));
