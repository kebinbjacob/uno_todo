export type HamperAddonType = 'ribbon' | 'card' | 'wrap' | 'filler_decor';

export interface HamperBox {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url?: string | null;
  price: number;
  max_items: number;
  dimensions?: string | null;
  badge?: string | null;
  stock_quantity: number;
  display_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface HamperAddon {
  id: string;
  name: string;
  description: string;
  image_url?: string | null;
  price: number;
  addon_type: HamperAddonType;
  is_active: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface CartHamperFillerItem {
  productId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  variantId?: string;
  variantLabel?: string;
  customizationValues?: Record<string, string | boolean>;
}

export interface CartHamperConfig {
  boxId: string;
  boxName: string;
  boxPrice: number;
  maxItems: number;
  fillerItems: CartHamperFillerItem[];
  addonIds: string[];
  addonNames?: string[];
  addonsPrice?: number;
  greetingNote?: string;
}

export interface SavedHamper {
  id: string;
  customer_id: string;
  name: string;
  box_id: string;
  filler_items: CartHamperFillerItem[];
  addon_ids: string[];
  greeting_note?: string | null;
  estimated_total: number;
  created_at?: string;
  updated_at?: string;
}
