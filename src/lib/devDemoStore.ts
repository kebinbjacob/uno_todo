import { INITIAL_CATEGORIES, BRAND_IDENTITY } from '@/types/brand';
import type {
  CatalogCategory,
  CatalogProduct,
  CustomizationTemplate,
  DiscountCode,
  PromotionalBanner,
  StoreSettings,
} from '@/types/catalog';

const STORAGE_KEY = 'uno_todo_dev_store_v2';

export interface DevStoreSnapshot {
  categories: CatalogCategory[];
  products: CatalogProduct[];
  customizationTemplates: CustomizationTemplate[];
  banners: PromotionalBanner[];
  discounts: DiscountCode[];
  settings: StoreSettings;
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

const DEFAULT_PRODUCTS: CatalogProduct[] = [
  {
    id: 'prod-1',
    category_id: 'cat-5',
    category_name: 'Embroidery Collections & Dresses',
    category_slug: 'embroidery-collections',
    name: 'Artisan Embroidered Linen Tunic & Shirt',
    slug: 'artisan-embroidered-linen-shirt',
    description: 'Bespoke hand-embroidered flamingo and botanical motif crafted on breathable organic linen.',
    base_price: 1899,
    compare_at_price: 2499,
    sku: 'UNO-EMB-001',
    stock_quantity: 14,
    low_stock_threshold: 5,
    images: [
      'https://images.unsplash.com/photo-1598033129183-c4f50c736f10?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1576995853123-5a10305d93c0?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-s', label: 'Small (S)', price_delta: 0 },
      { id: 'v-m', label: 'Medium (M)', price_delta: 0 },
      { id: 'v-l', label: 'Large (L)', price_delta: 0 },
      { id: 'v-xl', label: 'Extra Large (XL)', price_delta: 100 },
    ],
    badge: 'Artisan Handcrafted',
    features: ['100% Breathable Organic Linen', 'Hand-stitched Boutique Motif', 'Optional Cuff Monogram'],
    is_active: true,
    is_featured: true,
    is_customizable: true,
    customization_fields: [DEFAULT_TEMPLATES[1], DEFAULT_TEMPLATES[3]],
    is_hamper_eligible: true,
    created_at: '2026-11-01T10:00:00Z',
  },
  {
    id: 'prod-2',
    category_id: 'cat-7',
    category_name: 'Customized Portraits',
    category_slug: 'customized-portraits',
    name: 'Customized Watercolor & Oil Couple Portrait',
    slug: 'custom-watercolor-couple-portrait',
    description: 'Commissioned fine-art portrait hand-painted from your favorite memory on 300 GSM archival paper.',
    base_price: 2499,
    compare_at_price: 3299,
    sku: 'UNO-PRT-002',
    stock_quantity: 8,
    low_stock_threshold: 3,
    images: [
      'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1544717305-2782549b5136?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-a4', label: 'A4 Gallery Frame (8.3 x 11.7 in)', price_delta: 0 },
      { id: 'v-a3', label: 'A3 Statement Frame (11.7 x 16.5 in)', price_delta: 750 },
    ],
    badge: 'Artist Commission',
    features: ['300 GSM Archival Acid-Free Paper', 'Artist Draft Preview Before Dispatch', 'Protective Moisture Seal'],
    is_active: true,
    is_featured: true,
    is_customizable: true,
    customization_fields: [DEFAULT_TEMPLATES[2], DEFAULT_TEMPLATES[0], DEFAULT_TEMPLATES[3]],
    is_hamper_eligible: false,
    created_at: '2026-11-02T10:00:00Z',
  },
  {
    id: 'prod-3',
    category_id: 'cat-10',
    category_name: 'Gifts & Hampers',
    category_slug: 'gifts-and-hampers',
    name: 'Bespoke Velvet Box Luxury Gift Hamper',
    slug: 'bespoke-velvet-box-hamper',
    description: 'Curated blush velvet gift trunk featuring a soy candle, pure rose attar, and wax-sealed greeting scroll.',
    base_price: 3499,
    compare_at_price: 4200,
    sku: 'UNO-HMP-003',
    stock_quantity: 12,
    low_stock_threshold: 4,
    images: [
      'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-blush', label: 'Blush Flamingo Velvet', price_delta: 0 },
      { id: 'v-rose', label: 'Deep Rose Velvet', price_delta: 0 },
    ],
    badge: 'Signature Hamper',
    features: ['Handcrafted Rigid Velvet Box', 'Satin Flamingo Ribbon', 'Personalized Wax-Sealed Note'],
    is_active: true,
    is_featured: true,
    is_customizable: true,
    customization_fields: [DEFAULT_TEMPLATES[0], DEFAULT_TEMPLATES[3]],
    is_hamper_eligible: false,
    created_at: '2026-11-03T10:00:00Z',
  },
  {
    id: 'prod-4',
    category_id: 'cat-13',
    category_name: 'Attars',
    category_slug: 'attars',
    name: 'Royal Oud & Damascus Rose Pure Attar (12ml)',
    slug: 'royal-oud-damascus-rose-attar',
    description: 'Alcohol-free concentrated botanical perfume oil hydro-distilled with velvety Bulgarian rose and warm oud.',
    base_price: 1250,
    compare_at_price: 1600,
    sku: 'UNO-ATT-004',
    stock_quantity: 22,
    low_stock_threshold: 5,
    images: [
      'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1547887537-6158d64c35b3?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-6ml', label: '6ml Travel Crystal', price_delta: -450 },
      { id: 'v-12ml', label: '12ml Boutique Crystal', price_delta: 0 },
    ],
    badge: 'Pure Botanical',
    features: ['100% Alcohol-Free', 'Concentrated Natural Oil', 'Crystal Flacon with Glass Applicator'],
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
    description: 'Natural soy wax candle infused with pink peony petals, Egyptian amber, and crackling cedar wood wick.',
    base_price: 799,
    compare_at_price: 999,
    sku: 'UNO-CND-005',
    stock_quantity: 30,
    low_stock_threshold: 6,
    images: [
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1572726729437-3732efc7429c?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-peony', label: 'Pink Peony & Amber (200g)', price_delta: 0 },
      { id: 'v-vanilla', label: 'Rosewood & Vanilla (200g)', price_delta: 0 },
    ],
    badge: 'Clean Burn',
    features: ['45+ Hours Clean Burn', 'Pure Essential Oil Infusion', 'Custom Jar Label Option'],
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
    description: 'Hand-finished walnut wood frame engraved with your chosen quote, milestone date, and cherished photo.',
    base_price: 1399,
    compare_at_price: 1799,
    sku: 'UNO-FRM-006',
    stock_quantity: 18,
    low_stock_threshold: 5,
    images: [
      'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?q=80&w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-5x7', label: '5 x 7 Tabletop', price_delta: 0 },
      { id: 'v-8x10', label: '8 x 10 Wall & Desk', price_delta: 350 },
    ],
    badge: 'Timeless Keepsake',
    features: ['Solid Natural Walnut Timber', 'Museum-Grade Glass Guard', 'Custom Deep Laser Inscription'],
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
    description: 'Artistic steampunk iron piping lamp paired with a warm Edison filament bulb and brass valve switch.',
    base_price: 2199,
    compare_at_price: 2899,
    sku: 'UNO-PIP-007',
    stock_quantity: 4,
    low_stock_threshold: 5,
    images: [
      'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-bronze', label: 'Antique Bronze Finish', price_delta: 0 },
      { id: 'v-matte', label: 'Matte Charcoal Finish', price_delta: 0 },
    ],
    badge: 'Artisan Decor',
    features: ['Heavy Cast Iron & Solid Wood Base', 'Warm Filament Edison Bulb Included', 'Hand-rubbed Bronze Patina'],
    is_active: true,
    is_featured: true,
    is_customizable: false,
    customization_fields: [],
    is_hamper_eligible: false,
    created_at: '2026-11-07T10:00:00Z',
  },
  {
    id: 'prod-8',
    category_id: 'cat-4',
    category_name: 'Customized Printed T-shirts & Shirts',
    category_slug: 'custom-printed-tees',
    name: 'Custom Graphic & Typography Oversized Tee',
    slug: 'custom-graphic-typography-oversized-tee',
    description: '240 GSM heavy combed cotton oversized t-shirt printed with your custom artwork, illustration, or quote.',
    base_price: 999,
    compare_at_price: 1399,
    sku: 'UNO-TEE-008',
    stock_quantity: 25,
    low_stock_threshold: 5,
    images: [
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-s', label: 'S (Blush Pink)', price_delta: 0 },
      { id: 'v-m', label: 'M (Blush Pink)', price_delta: 0 },
      { id: 'v-l', label: 'L (Ivory White)', price_delta: 0 },
      { id: 'v-xl', label: 'XL (Ivory White)', price_delta: 0 },
    ],
    badge: 'Custom Print',
    features: ['240 GSM French Terry Cotton', 'Pre-Shrunk Boutique Fit', 'Your Custom Print or Quote'],
    is_active: true,
    is_featured: true,
    is_customizable: true,
    customization_fields: [DEFAULT_TEMPLATES[0], DEFAULT_TEMPLATES[2]],
    is_hamper_eligible: true,
    created_at: '2026-11-08T10:00:00Z',
  },
  {
    id: 'prod-9',
    category_id: 'cat-12',
    category_name: 'Perfumes',
    category_slug: 'perfumes',
    name: 'Flamingo Velvet Eau De Parfum (50ml)',
    slug: 'flamingo-velvet-eau-de-parfum',
    description: 'Signature UNO TODO fragrance blending pink peppercorn, wild peony, white musk, and warm cashmere woods.',
    base_price: 1699,
    compare_at_price: 2199,
    sku: 'UNO-PRF-009',
    stock_quantity: 16,
    low_stock_threshold: 4,
    images: [
      'https://images.unsplash.com/photo-1541643600914-78b084683601?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-50ml', label: '50ml Eau De Parfum', price_delta: 0 },
      { id: 'v-100ml', label: '100ml Collector Edition', price_delta: 900 },
    ],
    badge: 'Signature Scent',
    features: ['Long-Lasting EDP Concentration', 'Gift-Ready Magnetic Box', 'Bottle Initial Engraving Option'],
    is_active: true,
    is_featured: false,
    is_customizable: true,
    customization_fields: [DEFAULT_TEMPLATES[1]],
    is_hamper_eligible: true,
    created_at: '2026-11-09T10:00:00Z',
  },
  {
    id: 'prod-10',
    category_id: 'cat-6',
    category_name: 'Mini Portraits',
    category_slug: 'mini-portraits',
    name: 'Pocket Easel Hand-Painted Mini Portrait',
    slug: 'pocket-easel-mini-portrait',
    description: 'Charming 4x4 inch mini canvas portrait complete with a natural beechwood tabletop display easel.',
    base_price: 899,
    compare_at_price: 1199,
    sku: 'UNO-MPR-010',
    stock_quantity: 11,
    low_stock_threshold: 4,
    images: [
      'https://images.unsplash.com/photo-1513364776144-60967b0f800f?q=80&w=800&auto=format&fit=crop',
    ],
    variants: [
      { id: 'v-4x4', label: '4 x 4 Inch Mini Canvas + Easel', price_delta: 0 },
    ],
    badge: 'Keepsake Art',
    features: ['Includes Beechwood Display Easel', 'Hand-Painted Acrylic Detail', 'Ideal for Desk or Gift Hampers'],
    is_active: true,
    is_featured: false,
    is_customizable: true,
    customization_fields: [DEFAULT_TEMPLATES[2], DEFAULT_TEMPLATES[3]],
    is_hamper_eligible: true,
    created_at: '2026-11-10T10:00:00Z',
  },
];

const DEFAULT_BANNERS: PromotionalBanner[] = [
  {
    id: 'banner-1',
    title: 'Welcome to UNO TODO — Bespoke Gifting & Boutique Craft',
    subtitle: 'Complimentary wax-sealed greeting notes & protective gift wrapping on all hampers.',
    cta_label: 'Explore Full Catalog',
    cta_link: '/shop',
    badge_text: 'Estd 2026',
    theme: 'flamingo',
    display_order: 1,
    is_active: true,
  },
];

const DEFAULT_DISCOUNTS: DiscountCode[] = [
  {
    id: 'disc-1',
    code: 'FLAMINGO10',
    description: '10% welcome privilege on boutique orders over ₹999',
    discount_type: 'percentage',
    discount_value: 10,
    min_order_amount: 999,
    max_discount_amount: 500,
    is_active: true,
    expires_at: null,
  },
];

const DEFAULT_SETTINGS: StoreSettings = {
  id: 'store-settings-1',
  store_name: BRAND_IDENTITY.name,
  tagline: BRAND_IDENTITY.tagline,
  support_email: BRAND_IDENTITY.email,
  whatsapp_number: '',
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

function createInitialSnapshot(): DevStoreSnapshot {
  return {
    categories: DEFAULT_CATEGORIES,
    products: DEFAULT_PRODUCTS,
    customizationTemplates: DEFAULT_TEMPLATES,
    banners: DEFAULT_BANNERS,
    discounts: DEFAULT_DISCOUNTS,
    settings: DEFAULT_SETTINGS,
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
    return JSON.parse(raw) as DevStoreSnapshot;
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
