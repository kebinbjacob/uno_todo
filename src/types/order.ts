import type { PaymentMethodType } from '@/types/brand';
import type { CartHamperConfig } from '@/types/hamper';

export type PaymentStatus =
  | 'pending_verification'
  | 'verified_paid'
  | 'failed'
  | 'cod_pending';

export type OrderStatus =
  | 'placed'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface ShippingAddress {
  fullName: string;
  phone: string;
  email: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
}

export interface OrderItemRecord {
  id: string;
  product_id: string;
  product_name: string;
  product_slug?: string;
  image_url?: string;
  variant_label?: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  is_hamper?: boolean;
  customization?: Record<string, unknown> | null;
  hamper_config?: CartHamperConfig | null;
}

export interface OrderRecord {
  id: string;
  created_at: string;
  order_number: string;
  customer_id: string | null;
  customer_email: string;
  customer_phone: string;
  customer_name: string;
  shipping_address: ShippingAddress;
  subtotal: number;
  customization_charges: number;
  discount_amount: number;
  delivery_charge: number;
  total_amount: number;
  discount_code?: string | null;
  payment_method: PaymentMethodType;
  payment_status: PaymentStatus;
  payment_reference?: string | null;
  payment_proof_path?: string | null;
  order_status: OrderStatus;
  admin_notes?: string | null;
  items: OrderItemRecord[];
}

export interface CreateOrderInput {
  customerId?: string | null;
  shippingAddress: ShippingAddress;
  paymentMethod: PaymentMethodType;
  paymentReference?: string;
  paymentProofPath?: string;
  discountCode?: string;
  items: Array<{
    productId: string;
    name: string;
    slug: string;
    imageUrl: string;
    variantId?: string;
    selectedVariant?: string;
    quantity: number;
    unitPrice: number;
    isHamper?: boolean;
    hamperConfig?: CartHamperConfig;
    customization?: Record<string, unknown>;
  }>;
}

export interface SupportInquiry {
  id: string;
  created_at: string;
  customer_id?: string | null;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  order_number?: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
}

export interface CustomerSummary {
  key: string;
  name: string;
  email: string;
  phone: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string;
  isRegistered: boolean;
}
