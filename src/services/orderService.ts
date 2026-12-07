import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { getDevStore } from '@/lib/devDemoStore';
import { calculateDiscountAmount, calculateDeliveryCharge } from '@/lib/pricing';
import type {
  CreateOrderInput,
  CustomerSummary,
  OrderRecord,
  OrderStatus,
  SupportInquiry,
} from '@/types/order';
import type { DiscountCode } from '@/types/catalog';

const DEV_ORDERS_KEY = 'uno_todo_dev_orders_v1';
const DEV_SUPPORT_KEY = 'uno_todo_dev_support_v1';

function getDevOrders(): OrderRecord[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(DEV_ORDERS_KEY);
    return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
  } catch {
    return [];
  }
}

function saveDevOrders(orders: OrderRecord[]): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(DEV_ORDERS_KEY, JSON.stringify(orders));
  }
}

function getDevSupportInquiries(): SupportInquiry[] {
  if (typeof window === 'undefined' || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(DEV_SUPPORT_KEY);
    return raw ? (JSON.parse(raw) as SupportInquiry[]) : [];
  } catch {
    return [];
  }
}

function saveDevSupportInquiries(list: SupportInquiry[]): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.setItem(DEV_SUPPORT_KEY, JSON.stringify(list));
  }
}

export const orderService = {
  async validateDiscountCode(
    code: string,
    grossSubtotal: number
  ): Promise<{ valid: boolean; discount?: DiscountCode; discountAmount: number; message: string }> {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      return { valid: false, discountAmount: 0, message: 'Enter a promo code.' };
    }

    let matched: DiscountCode | undefined;
    if (!isSupabaseConfigured()) {
      matched = getDevStore().discounts.find((d) => d.code === normalized && d.is_active);
    } else {
      const { data } = await supabase
        .from('discount_codes')
        .select('*')
        .eq('code', normalized)
        .eq('is_active', true)
        .maybeSingle();
      if (data) {
        matched = {
          id: data.id,
          code: data.code,
          description: data.description || '',
          discount_type: data.discount_type,
          discount_value: Number(data.discount_value),
          min_order_amount: Number(data.min_order_amount),
          max_discount_amount: data.max_discount_amount ? Number(data.max_discount_amount) : null,
          is_active: data.is_active,
          expires_at: data.expires_at,
        };
      }
    }

    if (!matched) {
      return { valid: false, discountAmount: 0, message: 'Invalid or expired promo code.' };
    }

    if (grossSubtotal < matched.min_order_amount) {
      return {
        valid: false,
        discountAmount: 0,
        message: `Minimum order of ₹${matched.min_order_amount} required for ${matched.code}.`,
      };
    }

    const discountAmount = calculateDiscountAmount(grossSubtotal, matched);
    return {
      valid: true,
      discount: matched,
      discountAmount,
      message: `${matched.code} applied (-₹${discountAmount})`,
    };
  },

  async createOrder(input: CreateOrderInput): Promise<OrderRecord> {
    if (!input.items || input.items.length === 0) {
      throw new Error('Your shopping bag is empty.');
    }

    if (!isSupabaseConfigured()) {
      const devStore = getDevStore();
      let subtotal = 0;
      let customizationCharges = 0;

      const orderItems = input.items.map((item, idx) => {
        const catalogProduct = devStore.products.find((p) => p.id === item.productId);
        // Server-equivalent authoritative pricing check against catalog when product is not a custom hamper
        let authoritativeUnitPrice = item.unitPrice;
        if (catalogProduct && !item.isHamper) {
          let base = catalogProduct.base_price;
          if (item.variantId) {
            const v = catalogProduct.variants.find((vr) => vr.id === item.variantId);
            if (v) base += v.price_delta;
          }
          const customFee = Number(
            (item.customization?.customizationCharge as number | undefined) || 0
          );
          authoritativeUnitPrice = base + customFee;
          customizationCharges += customFee * item.quantity;
        }
        const lineTotal = authoritativeUnitPrice * item.quantity;
        subtotal += lineTotal;

        return {
          id: `oi-${Date.now()}-${idx}`,
          product_id: item.productId,
          product_name: item.name,
          product_slug: item.slug,
          image_url: item.imageUrl,
          variant_label: item.selectedVariant,
          quantity: item.quantity,
          unit_price: authoritativeUnitPrice,
          line_total: lineTotal,
          is_hamper: Boolean(item.isHamper),
          customization: item.customization || null,
        };
      });

      let discountAmount = 0;
      let appliedCode: string | null = null;
      if (input.discountCode) {
        const res = await this.validateDiscountCode(input.discountCode, subtotal);
        if (res.valid && res.discount) {
          discountAmount = res.discountAmount;
          appliedCode = res.discount.code;
        }
      }

      const netMerchandise = Math.max(0, subtotal - discountAmount);
      const deliveryCharge = calculateDeliveryCharge(netMerchandise, devStore.settings);
      const totalAmount = netMerchandise + deliveryCharge;

      // CRITICAL: Manual online payments ALWAYS start as pending_verification
      const paymentStatus =
        input.paymentMethod === 'cod' ? 'cod_pending' : 'pending_verification';

      const created: OrderRecord = {
        id: `ord-${Date.now()}`,
        created_at: new Date().toISOString(),
        order_number: `UNO-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`,
        customer_id: input.customerId ?? null,
        customer_email: input.shippingAddress.email,
        customer_phone: input.shippingAddress.phone,
        customer_name: input.shippingAddress.fullName,
        shipping_address: input.shippingAddress,
        subtotal: Math.max(0, subtotal - customizationCharges),
        customization_charges: customizationCharges,
        discount_amount: discountAmount,
        delivery_charge: deliveryCharge,
        total_amount: totalAmount,
        discount_code: appliedCode,
        payment_method: input.paymentMethod,
        payment_status: paymentStatus,
        payment_reference: input.paymentReference?.trim() || null,
        payment_proof_path: input.paymentProofPath?.trim() || null,
        order_status: 'placed',
        admin_notes: null,
        items: orderItems,
      };

      const orders = getDevOrders();
      orders.unshift(created);
      saveDevOrders(orders);
      return created;
    }

    const serverItems = input.items.map((item) => {
      if (item.isHamper && item.hamperConfig) {
        return {
          type: 'custom_hamper',
          boxId: item.hamperConfig.boxId,
          fillerItems: item.hamperConfig.fillerItems,
          addonIds: item.hamperConfig.addonIds,
          quantity: item.quantity,
          productId: item.productId,
          name: item.name,
          slug: item.slug,
          imageUrl: item.imageUrl,
          selectedVariant: item.selectedVariant,
          isHamper: true,
          customization: {
            ...(item.customization ?? {}),
            hamperConfig: item.hamperConfig,
          },
        };
      }

      const fields = item.customization?.fields;
      return {
        type: 'product',
        productId: item.productId,
        quantity: item.quantity,
        variantId: item.variantId,
        customizationValues:
          fields && typeof fields === 'object' && !Array.isArray(fields)
            ? fields
            : undefined,
        name: item.name,
        slug: item.slug,
        imageUrl: item.imageUrl,
        selectedVariant: item.selectedVariant,
        isHamper: false,
        customization: item.customization,
      };
    });

    const { data, error } = await supabase.functions.invoke('create-order', {
      body: {
        customerName: input.shippingAddress.fullName,
        customerEmail: input.shippingAddress.email,
        customerPhone: input.shippingAddress.phone,
        shippingAddress: input.shippingAddress,
        paymentMethod: input.paymentMethod,
        paymentReference: input.paymentReference,
        paymentProofPath: input.paymentProofPath,
        discountCode: input.discountCode,
        items: serverItems,
      },
    });

    if (error) {
      let serverError = '';
      try {
        const context = (error as unknown as { context?: Response }).context;
        if (context) {
          const body = await context.clone().json();
          serverError = typeof body?.error === 'string' ? body.error : '';
        }
      } catch {
        // Fall through to the function error message.
      }
      throw new Error(serverError || error.message || 'Unable to place order.');
    }

    if (!data?.order) {
      throw new Error(data?.error || 'Unable to place order.');
    }

    return data.order as OrderRecord;
  },

  async getAllOrders(): Promise<OrderRecord[]> {
    if (!isSupabaseConfigured()) {
      return getDevOrders();
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
      ...(row as unknown as OrderRecord),
      items: Array.isArray((row as { items?: unknown }).items)
        ? ((row as unknown as { items: OrderRecord['items'] }).items)
        : [],
    }));
  },

  async getCustomerOrders(customerId: string): Promise<OrderRecord[]> {
    if (!isSupabaseConfigured()) {
      return getDevOrders().filter((o) => o.customer_id === customerId);
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*, items:order_items(*)')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []).map((row) => ({
      ...(row as unknown as OrderRecord),
      items: Array.isArray((row as { items?: unknown }).items)
        ? ((row as unknown as { items: OrderRecord['items'] }).items)
        : [],
    }));
  },

  async trackOrder(orderNumber: string, contact: string): Promise<OrderRecord | null> {
    const cleanNum = orderNumber.trim().toUpperCase();
    const cleanContact = contact.trim().toLowerCase();

    if (!isSupabaseConfigured()) {
      return (
        getDevOrders().find(
          (o) =>
            o.order_number.toUpperCase() === cleanNum &&
            (o.customer_email.toLowerCase() === cleanContact ||
              o.customer_phone.toLowerCase() === cleanContact)
        ) || null
      );
    }

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .eq('order_number', cleanNum)
      .maybeSingle();

    if (error || !data) return null;
    if (
      data.customer_email.toLowerCase() !== cleanContact &&
      data.customer_phone.toLowerCase() !== cleanContact
    ) {
      return null;
    }
    return { ...(data as unknown as OrderRecord), items: [] };
  },

  async verifyManualPayment(
    orderId: string,
    decision: 'verified_paid' | 'failed',
    adminNotes?: string
  ): Promise<OrderRecord> {
    if (!isSupabaseConfigured()) {
      const orders = getDevOrders();
      const target = orders.find((o) => o.id === orderId);
      if (!target) throw new Error('Order not found.');

      const updated: OrderRecord = {
        ...target,
        payment_status: decision,
        order_status:
          decision === 'verified_paid' && target.order_status === 'placed'
            ? 'confirmed'
            : target.order_status,
        admin_notes: adminNotes ?? target.admin_notes,
      };
      saveDevOrders(orders.map((o) => (o.id === orderId ? updated : o)));
      return updated;
    }

    const { data, error } = await supabase
      .from('orders')
      .update({
        payment_status: decision,
        order_status: decision === 'verified_paid' ? 'confirmed' : undefined,
        admin_notes: adminNotes ?? null,
      })
      .eq('id', orderId)
      .select()
      .single();

    if (error || !data) throw new Error(error?.message || 'Failed to update payment status.');
    return { ...(data as unknown as OrderRecord), items: [] };
  },

  async updateOrderStatus(orderId: string, status: OrderStatus, adminNotes?: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      const orders = getDevOrders();
      saveDevOrders(
        orders.map((o) =>
          o.id === orderId
            ? { ...o, order_status: status, admin_notes: adminNotes ?? o.admin_notes }
            : o
        )
      );
      return;
    }

    const { error } = await supabase
      .from('orders')
      .update({ order_status: status, admin_notes: adminNotes ?? null })
      .eq('id', orderId);
    if (error) throw new Error(error.message);
  },

  async getCustomerSummaries(): Promise<CustomerSummary[]> {
    const orders = await this.getAllOrders();
    const map = new Map<string, CustomerSummary>();

    for (const o of orders) {
      const key = o.customer_email.toLowerCase();
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          key,
          name: o.customer_name,
          email: o.customer_email,
          phone: o.customer_phone,
          orderCount: 1,
          totalSpent: o.total_amount,
          lastOrderAt: o.created_at,
          isRegistered: Boolean(o.customer_id),
        });
      } else {
        existing.orderCount += 1;
        existing.totalSpent += o.total_amount;
        if (new Date(o.created_at) > new Date(existing.lastOrderAt)) {
          existing.lastOrderAt = o.created_at;
        }
      }
    }
    return Array.from(map.values());
  },

  async submitSupportInquiry(
    payload: Omit<SupportInquiry, 'id' | 'created_at' | 'status'>
  ): Promise<SupportInquiry> {
    if (!isSupabaseConfigured()) {
      const inquiry: SupportInquiry = {
        ...payload,
        id: `inq-${Date.now()}`,
        created_at: new Date().toISOString(),
        status: 'open',
      };
      const list = getDevSupportInquiries();
      list.unshift(inquiry);
      saveDevSupportInquiries(list);
      return inquiry;
    }

    const { data, error } = await supabase
      .from('support_inquiries' as never)
      .insert(payload as never)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as unknown as SupportInquiry;
  },

  async getSupportInquiries(): Promise<SupportInquiry[]> {
    if (!isSupabaseConfigured()) {
      return getDevSupportInquiries();
    }

    const { data, error } = await supabase
      .from('support_inquiries' as never)
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data as unknown as SupportInquiry[]) || [];
  },

  async updateSupportInquiryStatus(
    id: string,
    status: SupportInquiry['status']
  ): Promise<SupportInquiry> {
    if (!isSupabaseConfigured()) {
      const list = getDevSupportInquiries();
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) throw new Error('Support inquiry not found.');
      const updated: SupportInquiry = { ...list[idx], status };
      list[idx] = updated;
      saveDevSupportInquiries(list);
      return updated;
    }

    const { data, error } = await supabase
      .from('support_inquiries' as never)
      .update({ status } as never)
      .eq('id', id)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return data as unknown as SupportInquiry;
  },
};
