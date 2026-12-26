import { create } from 'zustand';
import { apiClient, type UserProfile } from '../services/apiClient';

export const ANON_TOKEN_KEY = 'br-anon-session-v1';

interface SessionState {
  token: string | null;
  profile: UserProfile | null;
  loading: boolean;
  error: string | null;
  initSession: (preferredName?: string) => Promise<void>;
  updateName: (name: string) => Promise<boolean>;
  setProfile: (profile: UserProfile) => void;
}

/**
 * Zero-Login Anonymous Player Session Store:
 * - No accounts, no emails, no passwords, no sign-in or registration screens.
 * - Automatically issues/resumes a server-verified anonymous token on first launch
 *   so progression, map unlocks, coins, and leaderboards remain server-authoritative.
 */
function safeReadToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(ANON_TOKEN_KEY);
  } catch {
    return null;
  }
}

function safeWriteToken(token: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ANON_TOKEN_KEY, token);
  } catch {
    // Safari Private Mode / restricted WebView fallback
  }
}

export const useSessionStore = create<SessionState>((set, get) => ({
  token: safeReadToken(),
  profile: null,
  loading: false,
  error: null,

  initSession: async (preferredName) => {
    const existing = safeReadToken();
    set({ loading: true, error: null });
    try {
      const res = await apiClient.initAnonymousSession(existing, preferredName);
      safeWriteToken(res.token);
      set({ token: res.token, profile: res.profile, loading: false, error: null });
    } catch {
      // Offline / server down: degrade gracefully to local play (Level 1 guest)
      set({ loading: false, error: null });
    }
  },

  updateName: async (name) => {
    const token = get().token;
    if (!token) return false;
    try {
      const res = await apiClient.updateDisplayName(token, name);
      set({ profile: res.profile });
      return true;
    } catch {
      return false;
    }
  },

  setProfile: (profile) => set({ profile }),
}));
