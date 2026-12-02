export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  iconName: string;
  featured?: boolean;
}

export const BRAND_IDENTITY = {
  name: 'UNO TODO',
  tagline: 'Everything You Love, All in One Place!',
  secondaryTagline: 'For Your Loved Ones',
  estd: '2026',
  instagram: 'https://www.instagram.com/uno_todo_/',
  email: 'unotodoonline@gmail.com',
  logoUrl: '/assets/uno_todo_logo.jpg',
  colors: {
    primary: '#FC8EAD', // Flamingo Pink
    secondary: '#FCE5EC', // Soft Pink
    background: '#FFFFFF', // White
    accent: '#BD2454', // Deep Rose
  },
} as const;

export const INITIAL_CATEGORIES: Category[] = [
  {
    id: 'cat-1',
    name: "Men's Clothing",
    slug: 'mens-clothing',
    description: 'Elevated, contemporary apparel tailored with premium fabrics.',
    iconName: 'Shirt',
    featured: true,
  },
  {
    id: 'cat-2',
    name: "Women's Clothing",
    slug: 'womens-clothing',
    description: 'Timeless silhouettes and chic everyday luxury for women.',
    iconName: 'Sparkles',
    featured: true,
  },
  {
    id: 'cat-3',
    name: "Kids' Clothing",
    slug: 'kids-clothing',
    description: 'Playful, soft, and comfortable clothing for little ones.',
    iconName: 'Smile',
  },
  {
    id: 'cat-4',
    name: 'Customized Printed T-shirts & Shirts',
    slug: 'custom-printed-tees',
    description: 'High-definition customized graphic tees, shirts, and custom quotes.',
    iconName: 'Printer',
    featured: true,
  },
  {
    id: 'cat-5',
    name: 'Embroidery Collections & Dresses',
    slug: 'embroidery-collections',
    description: 'Intricately hand-embroidered motifs and artisanal boutique dresses.',
    iconName: 'Scissors',
    featured: true,
  },
  {
    id: 'cat-6',
    name: 'Mini Portraits',
    slug: 'mini-portraits',
    description: 'Charming pocket-sized artwork and hand-painted mini canvases.',
    iconName: 'Image',
  },
  {
    id: 'cat-7',
    name: 'Customized Portraits',
    slug: 'customized-portraits',
    description: 'Custom bespoke watercolor, charcoal, and acrylic portraits from your memories.',
    iconName: 'Palette',
    featured: true,
  },
  {
    id: 'cat-8',
    name: 'Mural Artwork',
    slug: 'mural-artwork',
    description: 'Statement wall art pieces and hand-crafted artistic centerpieces.',
    iconName: 'Brush',
  },
  {
    id: 'cat-9',
    name: 'Personalized Photo Frames',
    slug: 'personalized-frames',
    description: 'Engraved, archival-quality wooden and acrylic photo keepsakes.',
    iconName: 'Frame',
    featured: true,
  },
  {
    id: 'cat-10',
    name: 'Gifts & Hampers',
    slug: 'gifts-and-hampers',
    description: 'Curated gift boxes wrapped with flamingo satin ribbons.',
    iconName: 'Gift',
    featured: true,
  },
  {
    id: 'cat-11',
    name: 'Pipeline Crafts',
    slug: 'pipeline-crafts',
    description: 'Industrial rustic piping accents, lighting, and geometric craft decor.',
    iconName: 'Wrench',
  },
  {
    id: 'cat-12',
    name: 'Perfumes',
    slug: 'perfumes',
    description: 'Artisanal boutique eau de parfums with intoxicating lingering notes.',
    iconName: 'Droplet',
    featured: true,
  },
  {
    id: 'cat-13',
    name: 'Attars',
    slug: 'attars',
    description: 'Traditional pure concentrated botanical perfume oils and ouds.',
    iconName: 'FlaskConical',
  },
  {
    id: 'cat-14',
    name: 'Candles',
    slug: 'candles',
    description: 'Hand-poured pure soy wax scented candles with delicate floral notes.',
    iconName: 'Flame',
    featured: true,
  },
  {
    id: 'cat-15',
    name: 'Build Your Own Hamper',
    slug: 'build-your-own-hamper',
    description: 'Handpick items, select luxury packaging, and craft a bespoke hamper.',
    iconName: 'PackageOpen',
    featured: true,
  },
];

export type PaymentMethodType = 'cod' | 'manual_upi' | 'bank_transfer' | 'whatsapp';

export interface PaymentMethodConfig {
  id: PaymentMethodType;
  name: string;
  description: string;
  enabled: boolean;
  instructions?: string;
  requiresVerification: boolean;
}

export const DEFAULT_PAYMENT_METHODS: PaymentMethodConfig[] = [
  {
    id: 'manual_upi',
    name: 'Manual UPI (GPay, PhonePe, Paytm, BHIM)',
    description: 'Scan our official UPI QR code or enter our VPA. Orders remain in Pending Verification until confirmed.',
    enabled: true,
    requiresVerification: true,
  },
  {
    id: 'bank_transfer',
    name: 'Direct Bank Transfer (IMPS / NEFT)',
    description: 'Transfer directly to our boutique current account. Verified by admin within 2 hours.',
    enabled: true,
    requiresVerification: true,
  },
  {
    id: 'cod',
    name: 'Cash on Delivery (COD)',
    description: 'Pay with cash upon delivery at your doorstep.',
    enabled: true,
    requiresVerification: false,
  },
  {
    id: 'whatsapp',
    name: 'WhatsApp-Assisted Ordering',
    description: 'Chat directly with our boutique gifting stylist on WhatsApp to place your order.',
    enabled: true,
    requiresVerification: true,
  },
];
