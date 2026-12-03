import { create } from 'zustand';
import { supabase, isSupabaseConfigured } from '@/lib/supabase';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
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
  signInCustomer: (email: string, password: string) => Promise<void>;
  signUpCustomer: (fullName: string, email: string, password: string, phone?: string) => Promise<void>;
  updateProfile: (fullName: string, phone: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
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
        .select('role, full_name, email, phone')
        .eq('id', authUser.id)
        .maybeSingle();

      set({
        user: {
          id: authUser.id,
          email: profile?.email || authUser.email || '',
          fullName: profile?.full_name || 'UNO TODO User',
          phone: profile?.phone || '',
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

  signInCustomer: async (email: string, password: string) => {
    set({ isLoading: true });
    try {
      if (!isSupabaseConfigured()) {
        if (!import.meta.env.DEV) {
          throw new Error('Supabase Auth is not configured.');
        }
        const devCustomer: AuthUser = {
          id: `dev-cust-${email.trim().toLowerCase()}`,
          email: email.trim().toLowerCase(),
          fullName: email.split('@')[0] || 'UNO TODO Customer',
          role: 'customer',
          isDevPreview: true,
        };
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(DEV_ADMIN_SESSION_KEY, JSON.stringify(devCustomer));
        }
        set({ user: devCustomer, initialized: true, isLoading: false });
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error || !data.user) {
        throw new Error(error?.message || 'Invalid email or password.');
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('role, full_name, email, phone')
        .eq('id', data.user.id)
        .maybeSingle();

      set({
        user: {
          id: data.user.id,
          email: profile?.email || data.user.email || '',
          fullName: profile?.full_name || 'UNO TODO Customer',
          phone: profile?.phone || '',
          role: profile?.role === 'admin' ? 'admin' : 'customer',
        },
        initialized: true,
        isLoading: false,
      });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  signUpCustomer: async (fullName: string, email: string, password: string, phone?: string) => {
    set({ isLoading: true });
    try {
      if (!isSupabaseConfigured()) {
        if (!import.meta.env.DEV) {
          throw new Error('Supabase Auth is not configured.');
        }
        const devCustomer: AuthUser = {
          id: `dev-cust-${email.trim().toLowerCase()}`,
          email: email.trim().toLowerCase(),
          fullName: fullName.trim(),
          role: 'customer',
          isDevPreview: true,
        };
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(DEV_ADMIN_SESSION_KEY, JSON.stringify(devCustomer));
        }
        set({ user: devCustomer, initialized: true, isLoading: false });
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim(),
            phone: phone?.trim() || '',
          },
        },
      });
      if (error || !data.user) {
        throw new Error(error?.message || 'Registration failed.');
      }

      if (!data.session) {
        // Attempt immediate sign-in if email confirmation is disabled, otherwise report clearly
        const { data: loginData, error: loginErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (loginErr || !loginData.session) {
          throw new Error(
            'Account created, but Supabase still has "Confirm email" enabled. Disable Confirm Email in Supabase Dashboard → Authentication → Providers → Email for instant sign-up.'
          );
        }
      }

      set({
        user: {
          id: data.user.id,
          email: data.user.email || email.trim(),
          fullName: fullName.trim(),
          phone: phone?.trim() || '',
          role: 'customer',
        },
        initialized: true,
        isLoading: false,
      });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  updateProfile: async (fullName: string, phone: string) => {
    set({ isLoading: true });
    try {
      const current = useAuthStore.getState().user;
      if (!current) throw new Error('Not signed in.');

      if (!isSupabaseConfigured()) {
        const updated: AuthUser = {
          ...current,
          fullName: fullName.trim(),
          phone: phone.trim(),
        };
        if (typeof window !== 'undefined') {
          window.sessionStorage.setItem(DEV_ADMIN_SESSION_KEY, JSON.stringify(updated));
        }
        set({ user: updated, isLoading: false });
        return;
      }

      const { error: authErr } = await supabase.auth.updateUser({
        data: { full_name: fullName.trim(), phone: phone.trim() },
      });
      if (authErr) throw new Error(authErr.message);

      const { error: profErr } = await supabase
        .from('profiles')
        .update({
          full_name: fullName.trim(),
          phone: phone.trim(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', current.id);
      if (profErr) throw new Error(profErr.message);

      set({
        user: {
          ...current,
          fullName: fullName.trim(),
          phone: phone.trim(),
        },
        isLoading: false,
      });
    } catch (err) {
      set({ isLoading: false });
      throw err;
    }
  },

  changePassword: async (newPassword: string) => {
    set({ isLoading: true });
    try {
      if (newPassword.length < 6) {
        throw new Error('Password must be at least 6 characters.');
      }
      if (!isSupabaseConfigured()) {
        set({ isLoading: false });
        return;
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      set({ isLoading: false });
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
