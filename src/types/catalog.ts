export type CustomizationFieldType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'color'
  | 'image_upload'
  | 'checkbox';

export interface CustomizationField {
  id: string;
  field_key: string;
  field_label: string;
  field_type: CustomizationFieldType;
  placeholder?: string;
  helper_text?: string;
  options?: string[];
  max_length?: number;
  price_delta: number;
  is_required: boolean;
}

export interface CustomizationTemplate extends CustomizationField {
  name: string;
  is_active: boolean;
  created_at?: string;
}

export interface ProductVariant {
  id: string;
  label: string; // e.g., "M", "L", "50ml", "Walnut Frame"
  sku_suffix?: string;
  price_delta: number;
  stock_quantity?: number;
}

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  icon_name: string;
  image_url?: string | null;
  display_order: number;
  is_featured: boolean;
  is_active: boolean;
}

export interface CatalogProduct {
  id: string;
  category_id: string;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
  description: string;
  base_price: number;
  compare_at_price?: number | null;
  sku: string;
  stock_quantity: number;
  low_stock_threshold: number;
  images: string[];
  variants: ProductVariant[];
  badge?: string | null;
  features: string[];
  is_active: boolean;
  is_featured: boolean;
  is_customizable: boolean;
  customization_fields: CustomizationField[];
  is_hamper_eligible: boolean;
  created_at: string;
}

export interface PromotionalBanner {
  id: string;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_link: string;
  badge_text?: string;
  theme: 'flamingo' | 'rose' | 'soft';
  display_order: number;
  is_active: boolean;
}

export interface DiscountCode {
  id: string;
  code: string;
  description: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  min_order_amount: number;
  max_discount_amount?: number | null;
  is_active: boolean;
  expires_at?: string | null;
}

export interface PaymentMethodsSettings {
  manual_upi: {
    enabled: boolean;
    upi_id: string;
    display_name: string;
    instructions: string;
  };
  bank_transfer: {
    enabled: boolean;
    bank_name: string;
    account_name: string;
    account_number: string;
    ifsc_code: string;
    instructions: string;
  };
  cod: {
    enabled: boolean;
    instructions: string;
  };
  whatsapp: {
    enabled: boolean;
    instructions: string;
  };
}

export interface StoreSettings {
  id: string;
  store_name: string;
  tagline: string;
  support_email: string;
  whatsapp_number: string;
  free_shipping_threshold: number;
  standard_delivery_charge: number;
  payment_methods: PaymentMethodsSettings;
}

export type CatalogSortOption = 'featured' | 'newest' | 'price_asc' | 'price_desc';

export interface CatalogFilters {
  categorySlug?: string;
  search?: string;
  customizableOnly?: boolean;
  inStockOnly?: boolean;
  hamperEligibleOnly?: boolean;
  maxPrice?: number;
  sort?: CatalogSortOption;
}
