import React from 'react';
import { render, type RenderResult } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '@/routes/AppRoutes';
import { Toaster } from '@/components/ui/toaster';
import { resetDevStore } from '@/lib/devDemoStore';
import { useCartStore, type CartItem } from '@/stores/cartStore';
import { useAuthStore, type AuthUser } from '@/stores/authStore';
import { useUIStore } from '@/stores/uiStore';

export const DEV_ADMIN_SESSION_KEY = 'uno_todo_dev_admin_session';
export const CART_STORAGE_KEY = 'uno_todo_cart_v1';

export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        gcTime: 0,
      },
      mutations: {
        retry: false,
      },
    },
  });
}

export function clearAllStorage(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.clear();
    window.sessionStorage.clear();
  }
}

/**
 * Resets all deterministic E2E client state (browser storage, devDemoStore, Zustand stores, and optional QueryClient).
 *
 * Caveat (`src/`-owned): `src/components/ui/use-toast.ts` stores `memoryState` at module scope
 * (`TOAST_REMOVE_DELAY = 4000`) and currently exposes no reset export. Because EM1–EM3 cannot modify `src/`,
 * E2E tests that trigger toasts should assert on unique toast titles/descriptions/containers rather than assuming
 * an empty toast queue across `resetE2EState()` calls (unless `use-toast.ts` adds a reset helper in M1–M5/M6).
 */
export function resetE2EState(queryClient?: QueryClient): void {
  clearAllStorage();
  resetDevStore();
  useCartStore.getState().clearCart();
  useAuthStore.setState({
    user: null,
    isLoading: false,
    initialized: false,
  });
  useUIStore.setState({
    isCartOpen: false,
    isMobileMenuOpen: false,
    isSearchOpen: false,
    searchQuery: '',
  });
  queryClient?.clear();
}

export interface RenderAppOptions {
  queryClient?: QueryClient;
  includeToaster?: boolean;
}

export interface RenderAppResult extends RenderResult {
  queryClient: QueryClient;
}

/**
 * Renders the full UNO TODO application at an initial route inside MemoryRouter + QueryClientProvider.
 * Note: StoreLayout and AdminLayout already mount <Toaster />. Set `includeToaster: true`
 * when testing standalone routes (e.g. /admin/login or /hamper-builder) that need toast assertions.
 */
export function renderApp(
  initialRoute = '/',
  options: RenderAppOptions = {}
): RenderAppResult {
  const queryClient = options.queryClient ?? createTestQueryClient();
  const includeToaster = options.includeToaster ?? false;

  const result = render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialRoute]}>
        <AppRoutes />
        {includeToaster ? <Toaster /> : null}
      </MemoryRouter>
    </QueryClientProvider>
  );

  return {
    ...result,
    queryClient,
  };
}

export function loginAsDevAdmin(overrides?: Partial<AuthUser>): AuthUser {
  useAuthStore.getState().signInDevPreviewAdmin();
  const currentUser = useAuthStore.getState().user;
  if (!currentUser) {
    throw new Error('signInDevPreviewAdmin() did not initialize a dev admin user.');
  }

  if (overrides && Object.keys(overrides).length > 0) {
    const updatedUser: AuthUser = { ...currentUser, ...overrides };
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(DEV_ADMIN_SESSION_KEY, JSON.stringify(updatedUser));
    }
    useAuthStore.setState({
      user: updatedUser,
      initialized: true,
      isLoading: false,
    });
    return updatedUser;
  }

  return currentUser;
}

export function createTestImageFile(
  name = 'test-image.png',
  type = 'image/png',
  sizeBytes = 1024
): File {
  const content = sizeBytes === 0 ? [] : ['uno-todo-test-image'];
  const file = new File(content, name, { type });
  if (file.size !== sizeBytes) {
    Object.defineProperty(file, 'size', {
      value: sizeBytes,
      configurable: true,
    });
  }
  return file;
}

export function getStoredCart(): CartItem[] {
  if (typeof window !== 'undefined') {
    const raw = window.localStorage.getItem(CART_STORAGE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as {
          state?: { items?: CartItem[] };
          items?: CartItem[];
        };
        const persistedItems = parsed?.state?.items ?? parsed?.items;
        if (Array.isArray(persistedItems)) {
          return persistedItems;
        }
      } catch {
        // Fall back to live Zustand state if localStorage payload is malformed.
      }
    }
  }
  return useCartStore.getState().items;
}
