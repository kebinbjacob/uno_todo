// Supabase Edge Function: validate-pricing
// Server-side validation of product pricing, customization surcharges, discounts, and delivery charges.
// Never trust client-submitted prices.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PricingRequestItem {
  productId: string;
  quantity: number;
  variantId?: string;
  customizationValues?: Record<string, string | boolean>;
}

interface PricingRequestBody {
  items: PricingRequestItem[];
  discountCode?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    const body: PricingRequestBody = await req.json();
    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Cart items are required for pricing validation.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const productIds = body.items.map((item) => item.productId);
    const { data: products, error: prodError } = await supabase
      .from('products')
      .select('id, name, base_price, stock_quantity, is_active, variants, customization_fields')
      .in('id', productIds);

    if (prodError || !products) {
      throw new Error(prodError?.message || 'Failed to fetch products for pricing.');
    }

    const { data: settings } = await supabase
      .from('store_settings')
      .select('free_shipping_threshold, standard_delivery_charge')
      .limit(1)
      .maybeSingle();

    const freeThreshold = Number(settings?.free_shipping_threshold ?? 999);
    const standardDelivery = Number(settings?.standard_delivery_charge ?? 99);

    let subtotal = 0;
    let customizationCharges = 0;
    const validatedItems = [];

    for (const reqItem of body.items) {
      const dbProduct = products.find((p) => p.id === reqItem.productId);
      if (!dbProduct || !dbProduct.is_active) {
        return new Response(
          JSON.stringify({ error: `Product ${reqItem.productId} is unavailable.` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const qty = Math.max(1, Math.floor(Number(reqItem.quantity) || 1));
      if (dbProduct.stock_quantity < qty) {
        return new Response(
          JSON.stringify({ error: `Insufficient stock for ${dbProduct.name}.` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      let unitBasePrice = Number(dbProduct.base_price);
      if (reqItem.variantId && Array.isArray(dbProduct.variants)) {
        const matchedVariant = dbProduct.variants.find(
          (v: { id?: string; price_delta?: number }) => v.id === reqItem.variantId
        );
        if (matchedVariant && typeof matchedVariant.price_delta === 'number') {
          unitBasePrice += matchedVariant.price_delta;
        }
      }

      let unitCustomizationFee = 0;
      if (reqItem.customizationValues && Array.isArray(dbProduct.customization_fields)) {
        for (const field of dbProduct.customization_fields as Array<{
          field_key?: string;
          price_delta?: number;
          is_required?: boolean;
        }>) {
          const val = field.field_key ? reqItem.customizationValues[field.field_key] : undefined;
          const hasValue = typeof val === 'string' ? val.trim().length > 0 : Boolean(val);
          if (field.is_required && !hasValue) {
            return new Response(
              JSON.stringify({
                error: `Required personalization field '${field.field_key}' is missing for ${dbProduct.name}.`,
              }),
              { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
          if (hasValue && typeof field.price_delta === 'number' && field.price_delta > 0) {
            unitCustomizationFee += field.price_delta;
          }
        }
      }

      subtotal += unitBasePrice * qty;
      customizationCharges += unitCustomizationFee * qty;

      validatedItems.push({
        productId: dbProduct.id,
        quantity: qty,
        unitBasePrice,
        unitCustomizationFee,
        lineTotal: (unitBasePrice + unitCustomizationFee) * qty,
      });
    }

    const grossAmount = subtotal + customizationCharges;
    let discountAmount = 0;
    let appliedCode: string | null = null;

    if (body.discountCode && body.discountCode.trim()) {
      const code = body.discountCode.trim().toUpperCase();
      const { data: discount } = await supabase
        .from('discount_codes')
        .select('*')
        .eq('code', code)
        .eq('is_active', true)
        .maybeSingle();

      if (discount) {
        const notExpired = !discount.expires_at || new Date(discount.expires_at) > new Date();
        if (notExpired && grossAmount >= Number(discount.min_order_amount)) {
          appliedCode = discount.code;
          if (discount.discount_type === 'percentage') {
            discountAmount = Math.round((grossAmount * Number(discount.discount_value)) / 100);
            if (discount.max_discount_amount) {
              discountAmount = Math.min(discountAmount, Number(discount.max_discount_amount));
            }
          } else {
            discountAmount = Math.min(grossAmount, Number(discount.discount_value));
          }
        }
      }
    }

    const netMerchandise = Math.max(0, grossAmount - discountAmount);
    const deliveryCharge = netMerchandise >= freeThreshold || netMerchandise === 0 ? 0 : standardDelivery;
    const totalAmount = netMerchandise + deliveryCharge;

    return new Response(
      JSON.stringify({
        validatedItems,
        subtotal,
        customizationCharges,
        discountAmount,
        appliedCode,
        deliveryCharge,
        totalAmount,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Pricing validation failed.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
