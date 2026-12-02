import { create } from 'zustand';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: 'customer' | 'admin';
  isDevPreview?: boolean;
}

const DEV_ADMIN_SESSION_KEY = 'uno_todo_dev_admin_session';

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  initialized: boolean;
  initialize: () => Promise<void>;
  signInAdmin: (email: string, password: string) => Promise<void>;
  signInDevPreviewAdmin: () => void;
  signOut: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: false,
  initialized: false,

  initialize: async () => {
    set({ isLoading: true });
    try {
      if (!isSupabaseConfigured()) {
        if (import.meta.env.DEV && typeof window !== 'undefined') {
          const raw = window.sessionStorage.getItem(DEV_ADMIN_SESSION_KEY);
          if (raw) {
            set({ user: JSON.parse(raw) as AuthUser, initialized: true, isLoading: false });
            return;
          }
        }
        set({ user: null, initialized: true, isLoading: false });
        return;
      }

      const { data: sessionData } = await supabase.auth.getSession();
      const authUser = sessionData.session?.user;
      if (!authUser) {
        set({ user: null, initialized: true, isLoading: false });
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, full_name, email')
        .eq('id', authUser.id)
        .maybeSingle();

      set({
        user: {
          id: authUser.id,
          email: profile?.email || authUser.email || '',
          fullName: profile?.full_name || 'UNO TODO User',
          role: profile?.role === 'admin' ? 'admin' : 'customer',
        },
        initialized: true,
        isLoading: false,
      });
    } catch {
      set({ user: null, initialized: true, isLoading: false });
    }
  },

  signInAdmin: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      if (!isSupabaseConfigured()) {
        throw new Error('Supabase Auth is not configured. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY or use Development Admin Preview in dev mode.');
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        throw new Error(error?.message || 'Invalid login credentials.');
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role, full_name, email')
        .eq('id', data.user.id)
        .maybeSingle();

      if (profileError || profile?.role !== 'admin') {
        await supabase.auth.signOut();
        throw new Error('Access denied. This account does not have administrator privileges.');
      }

      set({
        user: {
          id: data.user.id,
          email: profile.email || data.user.email || '',
          fullName: profile.full_name || 'Administrator',
          role: 'admin',
        },
        initialized: true,
        isLoading: false,
      });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  signInDevPreviewAdmin: () => {
    if (!import.meta.env.DEV || isSupabaseConfigured()) {
      throw new Error('Development admin preview is disabled in production or when Supabase is active.');
    }
    const devAdmin: AuthUser = {
      id: 'dev-admin-preview',
      email: 'admin-preview@unotodo.local',
      fullName: 'UNO TODO Admin (Dev Preview)',
      role: 'admin',
      isDevPreview: true,
    };
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(DEV_ADMIN_SESSION_KEY, JSON.stringify(devAdmin));
    }
    set({ user: devAdmin, initialized: true, isLoading: false });
  },

  signOut: async () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(DEV_ADMIN_SESSION_KEY);
    }
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }
    set({ user: null });
  },
}));
