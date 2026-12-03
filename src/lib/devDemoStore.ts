import { INITIAL_CATEGORIES, BRAND_IDENTITY } from '@/types/brand';
import type {
  CatalogCategory,
  CatalogProduct,
  CustomizationTemplate,
  DiscountCode,
  PromotionalBanner,
  StoreSettings,
} from '@/types/catalog';
import type { HamperAddon, HamperBox, SavedHamper } from '@/types/hamper';

const STORAGE_KEY = 'uno_todo_dev_store_v2';

export interface DevStoreSnapshot {
  categories: CatalogCategory[];
  products: CatalogProduct[];
  customizationTemplates: CustomizationTemplate[];
  banners: PromotionalBanner[];
  discounts: DiscountCode[];
  settings: StoreSettings;
  hamperBoxes: HamperBox[];
  hamperAddons: HamperAddon[];
  savedHampers: SavedHamper[];
}

const DEFAULT_TEMPLATES: CustomizationTemplate[] = [
  {
    id: 'tmpl-engraving',
    name: 'Engraving / Name Inscription',
    field_key: 'engraving_text',
    field_label: 'Custom Engraving / Name',
    field_type: 'text',
    placeholder: 'e.g. Forever Yours, A & K',
    helper_text: 'Hand-inscribed or laser engraved on your keepsake',
    max_length: 40,
    price_delta: 150,
    is_required: false,
    is_active: true,
  },
  {
    id: 'tmpl-monogram',
    name: 'Embroidery Monogram Initials',
    field_key: 'monogram_initials',
    field_label: 'Monogram Initials',
    field_type: 'text',
    placeholder: 'e.g. R.S.',
    helper_text: 'Hand-stitched initials on cuff or pocket (max 6 chars)',
    max_length: 6,
    price_delta: 200,
    is_required: false,
    is_active: true,
  },
  {
    id: 'tmpl-photo',
    name: 'Custom Reference Photo Upload',
    field_key: 'reference_photo',
    field_label: 'Upload Reference Photograph',
    field_type: 'image_upload',
    helper_text: 'Stored privately and accessed securely by our portrait artists via signed URLs.',
    price_delta: 0,
    is_required: true,
    is_active: true,
  },
  {
    id: 'tmpl-gift-note',
    name: 'Handwritten Gift Card Note',
    field_key: 'gift_note',
    field_label: 'Wax-Sealed Gift Card Message',
    field_type: 'textarea',
    placeholder: 'Write a personal message for your loved one...',
    helper_text: 'Included in a signature flamingo boutique envelope',
    max_length: 250,
    price_delta: 0,
    is_required: false,
    is_active: true,
  },
];

const DEFAULT_CATEGORIES: CatalogCategory[] = INITIAL_CATEGORIES.map((c, index) => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  description: c.description,
  icon_name: c.iconName,
  display_order: index + 1,
  is_featured: Boolean(c.featured),
  is_active: true,
}));

const TEST_ONLY_PRODUCTS: CatalogProduct[] = [
  {
    id: 'prod-1',
    category_id: 'cat-5',
    category_name: 'Embroidery Collections & Dresses',
    category_slug: 'embroidery-collections',
    name: 'Artisan Embroidered Linen Tunic & Shirt',
    slug: 'artisan-embroidered-linen-shirt',
    description: 'Test fixture product',
    base_price: 1899,
    compare_at_price: 2499,
    sku: 'UNO-EMB-001',
    stock_quantity: 14,
    low_stock_threshold: 5,
    images: ['/assets/uno_todo_logo.jpg'],
    variants: [{ id: 'v-s', label: 'Small (S)', price_delta: 0 }],
    badge: 'Artisan Handcrafted',
    features: ['Organic Linen'],
    is_active: true,
    is_featured: true,
    is_customizable: true,
    customization_fields: [DEFAULT_TEMPLATES[1], DEFAULT_TEMPLATES[3]],
    is_hamper_eligible: true,
    created_at: '2026-11-01T10:00:00Z',
  },
  {
    id: 'prod-4',
    category_id: 'cat-13',
    category_name: 'Attars',
    category_slug: 'attars',
    name: 'Royal Oud & Damascus Rose Pure Attar (12ml)',
    slug: 'royal-oud-damascus-rose-attar',
    description: 'Test fixture attar',
    base_price: 1250,
    compare_at_price: 1600,
    sku: 'UNO-ATT-004',
    stock_quantity: 22,
    low_stock_threshold: 5,
    images: ['/assets/uno_todo_logo.jpg'],
    variants: [
      { id: 'v-6ml', label: '6ml Travel Crystal', price_delta: -450 },
      { id: 'v-12ml', label: '12ml Boutique Crystal', price_delta: 0 },
    ],
    badge: 'Pure Botanical',
    features: ['Alcohol-Free'],
    is_active: true,
    is_featured: true,
    is_customizable: false,
    customization_fields: [],
    is_hamper_eligible: true,
    created_at: '2026-11-04T10:00:00Z',
  },
  {
    id: 'prod-5',
    category_id: 'cat-14',
    category_name: 'Candles',
    category_slug: 'candles',
    name: 'Hand-Poured Soy Wax Botanical Candle',
    slug: 'hand-poured-soy-wax-botanical-candle',
    description: 'Test fixture candle',
    base_price: 799,
    compare_at_price: 999,
    sku: 'UNO-CND-005',
    stock_quantity: 30,
    low_stock_threshold: 6,
    images: ['/assets/uno_todo_logo.jpg'],
    variants: [{ id: 'v-peony', label: 'Pink Peony & Amber (200g)', price_delta: 0 }],
    badge: 'Clean Burn',
    features: ['45+ Hours Clean Burn'],
    is_active: true,
    is_featured: true,
    is_customizable: true,
    customization_fields: [DEFAULT_TEMPLATES[0]],
    is_hamper_eligible: true,
    created_at: '2026-11-05T10:00:00Z',
  },
  {
    id: 'prod-6',
    category_id: 'cat-9',
    category_name: 'Personalized Photo Frames',
    category_slug: 'personalized-frames',
    name: 'Personalized Laser-Engraved Solid Wood Frame',
    slug: 'personalized-laser-engraved-wood-frame',
    description: 'Test fixture frame',
    base_price: 1399,
    compare_at_price: 1799,
    sku: 'UNO-FRM-006',
    stock_quantity: 18,
    low_stock_threshold: 5,
    images: ['/assets/uno_todo_logo.jpg'],
    variants: [{ id: 'v-5x7', label: '5 x 7 Tabletop', price_delta: 0 }],
    badge: 'Timeless Keepsake',
    features: ['Solid Walnut'],
    is_active: true,
    is_featured: true,
    is_customizable: true,
    customization_fields: [DEFAULT_TEMPLATES[2], DEFAULT_TEMPLATES[0], DEFAULT_TEMPLATES[3]],
    is_hamper_eligible: true,
    created_at: '2026-11-06T10:00:00Z',
  },
  {
    id: 'prod-7',
    category_id: 'cat-11',
    category_name: 'Pipeline Crafts',
    category_slug: 'pipeline-crafts',
    name: 'Industrial Pipeline Craft Ambient Desk Lamp',
    slug: 'industrial-pipeline-craft-lamp',
    description: 'Test fixture lamp',
    base_price: 2199,
    compare_at_price: 2899,
    sku: 'UNO-PIP-007',
    stock_quantity: 4,
    low_stock_threshold: 5,
    images: ['/assets/uno_todo_logo.jpg'],
    variants: [],
    badge: 'Artisan Decor',
    features: ['Cast Iron'],
    is_active: true,
    is_featured: true,
    is_customizable: false,
    customization_fields: [],
    is_hamper_eligible: false,
    created_at: '2026-11-07T10:00:00Z',
  },
];

const isTestEnv = import.meta.env.MODE === 'test';
const DEFAULT_PRODUCTS: CatalogProduct[] = isTestEnv ? TEST_ONLY_PRODUCTS : [];

const DEFAULT_BANNERS: PromotionalBanner[] = [];

const DEFAULT_DISCOUNTS: DiscountCode[] = [];

const DEFAULT_SETTINGS: StoreSettings = {
  id: 'store-settings-1',
  store_name: BRAND_IDENTITY.name,
  tagline: BRAND_IDENTITY.tagline,
  support_email: BRAND_IDENTITY.email,
  whatsapp_number: '+91 81119 12582',
  free_shipping_threshold: 999,
  standard_delivery_charge: 99,
  payment_methods: {
    manual_upi: {
      enabled: true,
      upi_id: 'unotodo@upi',
      display_name: 'UNO TODO Boutique',
      instructions: 'Scan QR or pay via any UPI app and submit your 12-digit UTR reference. Orders stay Pending Verification until confirmed by admin.',
    },
    bank_transfer: {
      enabled: true,
      bank_name: 'Configure in Admin Settings',
      account_name: 'UNO TODO',
      account_number: '',
      ifsc_code: '',
      instructions: 'Transfer via IMPS/NEFT and enter your bank reference number for admin verification.',
    },
    cod: {
      enabled: true,
      instructions: 'Pay with cash upon delivery at your doorstep.',
    },
    whatsapp: {
      enabled: true,
      instructions: 'Complete your bespoke order directly with our concierge on WhatsApp.',
    },
  },
};

const DEFAULT_HAMPER_BOXES: HamperBox[] = [
  {
    id: 'box-flamingo',
    name: 'Signature Flamingo Pink Box',
    slug: 'signature-flamingo-pink-box',
    description:
      'Sturdy matte flamingo pink rigid gift box with embossed silver foil UNO TODO monogram.',
    image_url:
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=800&auto=format&fit=crop',
    price: 399,
    max_items: 4,
    dimensions: '28 × 22 × 11 cm',
    badge: 'Bestseller',
    stock_quantity: 25,
    display_order: 1,
    is_active: true,
  },
  {
    id: 'box-velvet',
    name: 'Blush Velvet Luxury Trunk',
    slug: 'blush-velvet-luxury-trunk',
    description:
      'Plush blush velvet keepsake trunk with magnetic closure and brushed rose-gold clasps.',
    image_url:
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=800&auto=format&fit=crop',
    price: 699,
    max_items: 6,
    dimensions: '34 × 26 × 14 cm',
    badge: 'Luxury Edition',
    stock_quantity: 15,
    display_order: 2,
    is_active: true,
  },
  {
    id: 'box-wood',
    name: 'Artisan Pine Wood Keepsake Chest',
    slug: 'artisan-pine-wood-chest',
    description:
      'Hand-finished natural pine chest with antique brass latch, wax seal, and satin lining.',
    image_url:
      'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?q=80&w=800&auto=format&fit=crop',
    price: 899,
    max_items: 8,
    dimensions: '38 × 28 × 16 cm',
    badge: 'Grand Keepsake',
    stock_quantity: 10,
    display_order: 3,
    is_active: true,
  },
  {
    id: 'box-petite',
    name: 'Petite Soft Pink Keepsake Box',
    slug: 'petite-soft-pink-box',
    description:
      'Compact soft pink boutique box crafted for intimate two-item fragrance or candle pairings.',
    image_url:
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=600&auto=format&fit=crop',
    price: 249,
    max_items: 2,
    dimensions: '20 × 16 × 9 cm',
    badge: 'Starter',
    stock_quantity: 30,
    display_order: 4,
    is_active: true,
  },
];

const DEFAULT_HAMPER_ADDONS: HamperAddon[] = [
  {
    id: 'addon-ribbon',
    name: 'Flamingo Satin Ribbon & Wax Seal',
    description:
      'Hand-tied double-faced satin ribbon finished with a deep rose UNO TODO wax seal.',
    image_url: null,
    price: 49,
    addon_type: 'ribbon',
    display_order: 1,
    is_active: true,
  },
  {
    id: 'addon-card',
    name: 'Deep Rose Foil-Stamped Greeting Card',
    description:
      'Heavy 350 GSM cotton card with your personalized message calligraphed inside.',
    image_url: null,
    price: 79,
    addon_type: 'card',
    display_order: 2,
    is_active: true,
  },
  {
    id: 'addon-babys-breath',
    name: "Botanical Dried Baby's Breath Sprig",
    description:
      'Delicate preserved floral accent tucked inside the gift bed for romantic unboxing.',
    image_url: null,
    price: 99,
    addon_type: 'filler_decor',
    display_order: 3,
    is_active: true,
  },
  {
    id: 'addon-silk-wrap',
    name: 'Soft Pink Silk Tissue & Shredded Crinkle Wrap',
    description:
      'Complimentary protective blush tissue lining and signature crinkle fill.',
    image_url: null,
    price: 0,
    addon_type: 'wrap',
    display_order: 4,
    is_active: true,
  },
];

function cloneData<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function createInitialSnapshot(): DevStoreSnapshot {
  return {
    categories: cloneData(DEFAULT_CATEGORIES),
    products: cloneData(DEFAULT_PRODUCTS),
    customizationTemplates: cloneData(DEFAULT_TEMPLATES),
    banners: cloneData(DEFAULT_BANNERS),
    discounts: cloneData(DEFAULT_DISCOUNTS),
    settings: cloneData(DEFAULT_SETTINGS),
    hamperBoxes: cloneData(DEFAULT_HAMPER_BOXES),
    hamperAddons: cloneData(DEFAULT_HAMPER_ADDONS),
    savedHampers: [],
  };
}

export function getDevStore(): DevStoreSnapshot {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialSnapshot();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialSnapshot();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<DevStoreSnapshot>;
    const initial = createInitialSnapshot();
    return {
      ...initial,
      ...parsed,
      hamperBoxes: Array.isArray(parsed.hamperBoxes)
        ? parsed.hamperBoxes
        : initial.hamperBoxes,
      hamperAddons: Array.isArray(parsed.hamperAddons)
        ? parsed.hamperAddons
        : initial.hamperAddons,
      savedHampers: Array.isArray(parsed.savedHampers)
        ? parsed.savedHampers
        : initial.savedHampers,
    };
  } catch {
    return createInitialSnapshot();
  }
}

export function saveDevStore(snapshot: DevStoreSnapshot): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  }
}

export function resetDevStore(): DevStoreSnapshot {
  const initial = createInitialSnapshot();
  saveDevStore(initial);
  return initial;
}
