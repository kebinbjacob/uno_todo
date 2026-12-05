// Supabase Edge Function: create-order
// Server-side checkout & pricing validation + order creation.
// Strictly enforces: NO Razorpay; manual_upi/bank_transfer/whatsapp ALWAYS start as 'pending_verification'.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

const ALLOWED_PAYMENT_METHODS = new Set(['cod', 'manual_upi', 'bank_transfer', 'whatsapp']);

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const authHeader = req.headers.get('Authorization') || '';
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { data: userData } = await userClient.auth.getUser();
    const customerId = userData?.user?.id || null;

    const body = await req.json();
    const paymentMethod = String(body.paymentMethod || '');

    if (!ALLOWED_PAYMENT_METHODS.has(paymentMethod)) {
      return new Response(
        JSON.stringify({ error: `Unsupported payment method: ${paymentMethod}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Order must contain at least one item.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Recompute authoritative totals server-side via validate-pricing
    const pricingResp = await fetch(`${supabaseUrl}/functions/v1/validate-pricing`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${serviceRoleKey}`,
      },
      body: JSON.stringify({
        items: body.items,
        discountCode: body.discountCode,
      }),
    });

    const pricing = await pricingResp.json();
    if (!pricingResp.ok) {
      return new Response(
        JSON.stringify({ error: pricing.error || 'Server-side pricing validation failed.' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // CRITICAL: Manual online payments NEVER become 'verified_paid' on customer submission.
    const paymentStatus = paymentMethod === 'cod' ? 'cod_pending' : 'pending_verification';
    const orderNumber = `UNO-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

    const { data: order, error: orderError } = await adminClient
      .from('orders')
      .insert({
        order_number: orderNumber,
        customer_id: customerId,
        customer_name: String(body.customerName || '').trim(),
        customer_email: String(body.customerEmail || '').trim(),
        customer_phone: String(body.customerPhone || '').trim(),
        shipping_address: body.shippingAddress || {},
        subtotal: pricing.subtotal,
        customization_charges: pricing.customizationCharges,
        discount_amount: pricing.discountAmount,
        delivery_charge: pricing.deliveryCharge,
        total_amount: pricing.totalAmount,
        discount_code: pricing.appliedCode,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        payment_reference: body.paymentReference ? String(body.paymentReference).trim() : null,
        payment_proof_path: body.paymentProofPath ? String(body.paymentProofPath).trim() : null,
        order_status: 'placed',
      })
      .select()
      .single();

    if (orderError || !order) {
      throw new Error(orderError?.message || 'Failed to create order.');
    }

    const orderItemsPayload = (pricing.validatedItems || []).map(
      (vi: Record<string, unknown>, idx: number) => {
        const reqItem = body.items[idx] || {};
        const isCustomHamper = vi.type === 'custom_hamper';
        return {
          order_id: order.id,
          product_id: isCustomHamper
            ? String(reqItem.productId || vi.boxId || 'custom-hamper')
            : String(vi.productId || reqItem.productId || ''),
          product_name: String(reqItem.name || (isCustomHamper ? 'Custom Hamper' : 'UNO TODO Creation')),
          product_slug: reqItem.slug || null,
          image_url: reqItem.imageUrl || null,
          variant_label: reqItem.selectedVariant || null,
          quantity: Number(vi.quantity || 1),
          unit_price: Number(vi.unitBasePrice || 0) + Number(vi.unitCustomizationFee || 0),
          line_total: Number(vi.lineTotal || 0),
          is_hamper: isCustomHamper,
          customization: reqItem.customization || null,
        };
      }
    );

    if (orderItemsPayload.length > 0) {
      await adminClient.from('order_items').insert(orderItemsPayload);
    }

    return new Response(JSON.stringify({ order }), {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : 'Checkout failed.' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
