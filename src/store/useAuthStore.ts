import { create } from 'zustand';
import { apiClient, type UserProfile } from '../services/apiClient';

const TOKEN_KEY = 'br-auth-token';

interface AuthState {
  token: string | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  initSession: () => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<boolean>;
  login: (identifier: string, password: string) => Promise<boolean>;
  logout: () => void;
  setProfile: (profile: UserProfile) => void;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null,
  profile: null,
  loading: false,
  error: null,

  initSession: async () => {
    const token = window.localStorage.getItem(TOKEN_KEY);
    if (!token) return;
    set({ loading: true });
    try {
      const res = await apiClient.me(token);
      set({ token, profile: res.profile, loading: false, error: null });
    } catch {
      window.localStorage.removeItem(TOKEN_KEY);
      set({ token: null, profile: null, loading: false });
    }
  },

  register: async (username, email, password) => {
    set({ loading: true, error: null });
    try {
      const res = await apiClient.register(username, email, password);
      window.localStorage.setItem(TOKEN_KEY, res.token);
      set({ token: res.token, profile: res.profile, loading: false });
      return true;
    } catch (err) {
      set({ loading: false, error: err instanceof Error ? err.message : 'Registration failed' });
      return false;
    }
  },

  login: async (identifier, password) => {
    set({ loading: true, error: null });
    try {
      const res = await apiClient.login(identifier, password);
      window.localStorage.setItem(TOKEN_KEY, res.token);
      set({ token: res.token, profile: res.profile, loading: false });
      return true;
    } catch (err) {
      set({ loading: false, error: err instanceof Error ? err.message : 'Login failed' });
      return false;
    }
  },

  logout: () => {
    window.localStorage.removeItem(TOKEN_KEY);
    set({ token: null, profile: null, error: null });
  },

  setProfile: (profile) => set({ profile }),
  clearError: () => set({ error: null }),
}));
