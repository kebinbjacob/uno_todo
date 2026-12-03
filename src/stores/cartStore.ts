import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { CartHamperConfig } from '@/types/hamper';

export interface CartCustomization {
  textEngraving?: string;
  notes?: string;
  uploadedPhotoUrl?: string;
  uploadedPhotoPath?: string;
  fontChoice?: string;
  fields?: Record<string, string | boolean>;
  customizationCharge?: number;
}

export interface CartItem {
  id: string;
  productId: string;
  name: string;
  slug: string;
  price: number;
  quantity: number;
  imageUrl: string;
  variantId?: string;
  selectedVariant?: string;
  customization?: CartCustomization;
  isHamper?: boolean;
  hamperConfig?: CartHamperConfig;
}

interface CartState {
  items: CartItem[];
  addItem: (item: Omit<CartItem, 'quantity'>, quantity?: number) => void;
  removeItem: (itemId: string) => void;
  updateQuantity: (itemId: string, quantity: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
  itemCount: () => number;
  subtotal: () => number;
}

const CART_STORAGE_KEY = 'uno_todo_cart_v1';

const safeStorage: StateStorage = {
  getItem: (name: string): string | null => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    try {
      return window.localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.setItem(name, value);
    } catch {
      // Ignore storage quota or restricted-mode failures cleanly
    }
  },
  removeItem: (name: string): void => {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    try {
      window.localStorage.removeItem(name);
    } catch {
      // Ignore storage errors cleanly
    }
  },
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      addItem: (newItem, quantity = 1) => {
        const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));
        set((state) => {
          const existing = state.items.find((item) => item.id === newItem.id);
          if (existing) {
            return {
              items: state.items.map((item) =>
                item.id === newItem.id
                  ? { ...item, quantity: item.quantity + safeQty }
                  : item
              ),
            };
          }
          return {
            items: [...state.items, { ...newItem, quantity: safeQty }],
          };
        });
      },
      removeItem: (itemId) => {
        set((state) => ({
          items: state.items.filter((item) => item.id !== itemId),
        }));
      },
      updateQuantity: (itemId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(itemId);
          return;
        }
        set((state) => ({
          items: state.items.map((item) =>
            item.id === itemId ? { ...item, quantity } : item
          ),
        }));
      },
      clearCart: () => set({ items: [] }),
      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },
      getSubtotal: () => {
        return get().items.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        );
      },
      itemCount: () => get().getTotalItems(),
      subtotal: () => get().getSubtotal(),
    }),
    {
      name: CART_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({ items: state.items }),
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<CartState> | undefined;
        return {
          ...currentState,
          items: Array.isArray(persisted?.items)
            ? persisted.items
            : currentState.items,
        };
      },
    }
  )
);
