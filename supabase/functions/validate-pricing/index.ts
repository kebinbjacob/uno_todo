// Supabase Edge Function: validate-pricing
// Server-side validation of product & custom hamper pricing, customization surcharges,
// stock availability, discounts, and delivery charges. Never trust client-submitted prices.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

interface StandardProductRequestItem {
  type?: 'product';
  productId: string;
  quantity: number;
  variantId?: string;
  customizationValues?: Record<string, string | boolean>;
}

interface HamperFillerRequestItem {
  productId: string;
  quantity: number;
  variantId?: string;
  customizationValues?: Record<string, string | boolean>;
}

interface CustomHamperRequestItem {
  type: 'custom_hamper';
  boxId: string;
  fillerItems: HamperFillerRequestItem[];
  addonIds?: string[];
  quantity: number;
}

type PricingRequestItem = StandardProductRequestItem | CustomHamperRequestItem;

interface PricingRequestBody {
  items: PricingRequestItem[];
  discountCode?: string;
}

interface DbProductRow {
  id: string;
  name: string;
  base_price: number;
  stock_quantity: number;
  is_active: boolean;
  is_hamper_eligible: boolean;
  variants: Array<{ id?: string; price_delta?: number }> | null;
  customization_fields: Array<{
    field_key?: string;
    price_delta?: number;
    is_required?: boolean;
  }> | null;
}

interface DbHamperBoxRow {
  id: string;
  name: string;
  price: number;
  max_items: number;
  stock_quantity: number;
  is_active: boolean;
}

interface DbHamperAddonRow {
  id: string;
  name: string;
  price: number;
  is_active: boolean;
}

function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function parsePositiveInt(value: unknown): number | null {
  const num = Number(value);
  if (!Number.isFinite(num) || !Number.isInteger(num) || num < 1) {
    return null;
  }
  return num;
}

function computeProductUnitPricing(
  dbProduct: DbProductRow,
  variantId?: string,
  customizationValues?: Record<string, string | boolean>
): { unitBasePrice: number; unitCustomizationFee: number } | { error: string } {
  let unitBasePrice = Math.max(0, Number(dbProduct.base_price) || 0);

  if (variantId !== undefined && variantId !== null && String(variantId).trim().length > 0) {
    const cleanVariantId = String(variantId).trim();
    const variants = Array.isArray(dbProduct.variants) ? dbProduct.variants : [];
    const matchedVariant = variants.find((v) => v && v.id === cleanVariantId);
    if (!matchedVariant) {
      return { error: `Invalid variant '${cleanVariantId}' for ${dbProduct.name}.` };
    }
    if (typeof matchedVariant.price_delta === 'number' && Number.isFinite(matchedVariant.price_delta)) {
      unitBasePrice = Math.max(0, unitBasePrice + matchedVariant.price_delta);
    }
  }

  let unitCustomizationFee = 0;
  const fields = Array.isArray(dbProduct.customization_fields)
    ? dbProduct.customization_fields
    : [];
  const providedValues = isPlainObject(customizationValues) ? customizationValues : {};

  for (const field of fields) {
    if (!field || !field.field_key) continue;
    const val = providedValues[field.field_key];
    const hasValue = typeof val === 'string' ? val.trim().length > 0 : Boolean(val);
    if (field.is_required && !hasValue) {
      return {
        error: `Required personalization field '${field.field_key}' is missing for ${dbProduct.name}.`,
      };
    }
    if (hasValue && typeof field.price_delta === 'number' && field.price_delta > 0) {
      unitCustomizationFee += field.price_delta;
    }
  }

  return {
    unitBasePrice: roundCurrency(unitBasePrice),
    unitCustomizationFee: roundCurrency(unitCustomizationFee),
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    let body: PricingRequestBody;
    try {
      const parsed = await req.json();
      if (!isPlainObject(parsed)) {
        return jsonResponse({ error: 'Invalid request body.' }, 400);
      }
      body = parsed as unknown as PricingRequestBody;
    } catch {
      return jsonResponse({ error: 'Invalid JSON request body.' }, 400);
    }

    if (!body.items || !Array.isArray(body.items) || body.items.length === 0) {
      return jsonResponse({ error: 'Cart items are required for pricing validation.' }, 400);
    }

    const productIdSet = new Set<string>();
    const boxIdSet = new Set<string>();
    const addonIdSet = new Set<string>();

    for (const rawItem of body.items) {
      if (!isPlainObject(rawItem)) {
        return jsonResponse({ error: 'Each cart item must be an object.' }, 400);
      }

      const itemType = rawItem.type === undefined ? 'product' : rawItem.type;
      if (itemType !== 'product' && itemType !== 'custom_hamper') {
        return jsonResponse({ error: `Unsupported cart item type: ${String(itemType)}.` }, 400);
      }

      const qty = parsePositiveInt(rawItem.quantity);
      if (qty === null) {
        return jsonResponse({ error: 'Item quantity must be a positive integer.' }, 400);
      }

      if (itemType === 'product') {
        if (typeof rawItem.productId !== 'string' || !rawItem.productId.trim()) {
          return jsonResponse({ error: 'productId is required for product items.' }, 400);
        }
        productIdSet.add(rawItem.productId.trim());
      } else {
        if (typeof rawItem.boxId !== 'string' || !rawItem.boxId.trim()) {
          return jsonResponse({ error: 'boxId is required for custom hamper items.' }, 400);
        }
        boxIdSet.add(rawItem.boxId.trim());

        if (!Array.isArray(rawItem.fillerItems) || rawItem.fillerItems.length === 0) {
          return jsonResponse({ error: 'Custom hamper must include at least one filler item.' }, 400);
        }

        for (const filler of rawItem.fillerItems) {
          if (!isPlainObject(filler)) {
            return jsonResponse({ error: 'Each hamper filler item must be an object.' }, 400);
          }
          if (typeof filler.productId !== 'string' || !filler.productId.trim()) {
            return jsonResponse({ error: 'productId is required for each hamper filler item.' }, 400);
          }
          if (parsePositiveInt(filler.quantity) === null) {
            return jsonResponse(
              { error: 'Hamper filler item quantity must be a positive integer.' },
              400
            );
          }
          productIdSet.add(filler.productId.trim());
        }

        if (rawItem.addonIds !== undefined) {
          if (!Array.isArray(rawItem.addonIds)) {
            return jsonResponse({ error: 'addonIds must be an array of addon IDs.' }, 400);
          }
          for (const addonId of rawItem.addonIds) {
            if (typeof addonId !== 'string' || !addonId.trim()) {
              return jsonResponse({ error: 'Each addonId must be a non-empty string.' }, 400);
            }
            addonIdSet.add(addonId.trim());
          }
        }
      }
    }

    let products: DbProductRow[] = [];
    if (productIdSet.size > 0) {
      const { data, error: prodError } = await supabase
        .from('products')
        .select(
          'id, name, base_price, stock_quantity, is_active, is_hamper_eligible, variants, customization_fields'
        )
        .in('id', Array.from(productIdSet));

      if (prodError || !data) {
        throw new Error(prodError?.message || 'Failed to fetch products for pricing.');
      }
      products = data as DbProductRow[];
    }

    let boxes: DbHamperBoxRow[] = [];
    if (boxIdSet.size > 0) {
      const { data, error: boxError } = await supabase
        .from('hamper_boxes')
        .select('id, name, price, max_items, stock_quantity, is_active')
        .in('id', Array.from(boxIdSet));

      if (boxError || !data) {
        throw new Error(boxError?.message || 'Failed to fetch hamper boxes for pricing.');
      }
      boxes = data as DbHamperBoxRow[];
    }

    let addons: DbHamperAddonRow[] = [];
    if (addonIdSet.size > 0) {
      const { data, error: addonError } = await supabase
        .from('hamper_addons')
        .select('id, name, price, is_active')
        .in('id', Array.from(addonIdSet));

      if (addonError || !data) {
        throw new Error(addonError?.message || 'Failed to fetch hamper addons for pricing.');
      }
      addons = data as DbHamperAddonRow[];
    }

    const { data: settings } = await supabase
      .from('store_settings')
      .select('free_shipping_threshold, standard_delivery_charge')
      .limit(1)
      .maybeSingle();

    const freeThreshold = Number(settings?.free_shipping_threshold ?? 999);
    const standardDelivery = Number(settings?.standard_delivery_charge ?? 99);

    const productMap = new Map(products.map((p) => [p.id, p]));
    const boxMap = new Map(boxes.map((b) => [b.id, b]));
    const addonMap = new Map(addons.map((a) => [a.id, a]));

    const requiredProductStock: Record<string, { name: string; needed: number; available: number }> = {};
    const requiredBoxStock: Record<string, { name: string; needed: number; available: number }> = {};

    let subtotal = 0;
    let customizationCharges = 0;
    const validatedItems = [];

    for (const reqItem of body.items) {
      const itemType = reqItem.type ?? 'product';

      if (itemType === 'product') {
        const stdItem = reqItem as StandardProductRequestItem;
        const productId = stdItem.productId.trim();
        const dbProduct = productMap.get(productId);
        if (!dbProduct || !dbProduct.is_active) {
          return jsonResponse({ error: `Product ${productId} is unavailable.` }, 400);
        }

        const qty = parsePositiveInt(stdItem.quantity)!;
        const existingStock = requiredProductStock[dbProduct.id];
        requiredProductStock[dbProduct.id] = {
          name: dbProduct.name,
          needed: (existingStock?.needed ?? 0) + qty,
          available: Number(dbProduct.stock_quantity || 0),
        };

        const pricing = computeProductUnitPricing(
          dbProduct,
          stdItem.variantId,
          stdItem.customizationValues
        );
        if ('error' in pricing) {
          return jsonResponse({ error: pricing.error }, 400);
        }

        const lineTotal = roundCurrency(
          (pricing.unitBasePrice + pricing.unitCustomizationFee) * qty
        );
        subtotal += pricing.unitBasePrice * qty;
        customizationCharges += pricing.unitCustomizationFee * qty;

        validatedItems.push({
          productId: dbProduct.id,
          quantity: qty,
          unitBasePrice: pricing.unitBasePrice,
          unitCustomizationFee: pricing.unitCustomizationFee,
          lineTotal,
        });
      } else {
        const hamperItem = reqItem as CustomHamperRequestItem;
        const boxId = hamperItem.boxId.trim();
        const box = boxMap.get(boxId);
        if (!box || !box.is_active) {
          return jsonResponse({ error: `Hamper box ${boxId} is unavailable.` }, 400);
        }

        const hamperQty = parsePositiveInt(hamperItem.quantity)!;
        const existingBoxStock = requiredBoxStock[box.id];
        requiredBoxStock[box.id] = {
          name: box.name,
          needed: (existingBoxStock?.needed ?? 0) + hamperQty,
          available: Number(box.stock_quantity || 0),
        };

        let totalFillerCount = 0;
        let fillersBaseTotal = 0;
        let fillerCustomizationTotal = 0;

        for (const filler of hamperItem.fillerItems) {
          const fillerProductId = filler.productId.trim();
          const dbProduct = productMap.get(fillerProductId);
          if (!dbProduct || !dbProduct.is_active) {
            return jsonResponse(
              { error: `Hamper filler product ${fillerProductId} is unavailable.` },
              400
            );
          }
          if (!dbProduct.is_hamper_eligible) {
            return jsonResponse(
              { error: `Product ${dbProduct.name} is not eligible for custom hampers.` },
              400
            );
          }

          const fillerQty = parsePositiveInt(filler.quantity)!;
          const existingProdStock = requiredProductStock[dbProduct.id];
          requiredProductStock[dbProduct.id] = {
            name: dbProduct.name,
            needed: (existingProdStock?.needed ?? 0) + fillerQty * hamperQty,
            available: Number(dbProduct.stock_quantity || 0),
          };

          const fillerPricing = computeProductUnitPricing(
            dbProduct,
            filler.variantId,
            filler.customizationValues
          );
          if ('error' in fillerPricing) {
            return jsonResponse({ error: fillerPricing.error }, 400);
          }

          totalFillerCount += fillerQty;
          fillersBaseTotal += fillerPricing.unitBasePrice * fillerQty;
          fillerCustomizationTotal += fillerPricing.unitCustomizationFee * fillerQty;
        }

        const maxItems = Number(box.max_items || 1);
        if (totalFillerCount < 1 || totalFillerCount > maxItems) {
          return jsonResponse(
            {
              error: `Hamper box ${box.name} allows between 1 and ${maxItems} items (received ${totalFillerCount}).`,
            },
            400
          );
        }

        const uniqueAddonIds = Array.from(
          new Set((hamperItem.addonIds || []).map((id) => id.trim()))
        );
        let addonsTotal = 0;
        for (const addonId of uniqueAddonIds) {
          const addon = addonMap.get(addonId);
          if (!addon || !addon.is_active) {
            return jsonResponse({ error: `Hamper addon ${addonId} is unavailable.` }, 400);
          }
          addonsTotal += Math.max(0, Number(addon.price) || 0);
        }

        const boxPrice = roundCurrency(Math.max(0, Number(box.price) || 0));
        const roundedFillersBaseTotal = roundCurrency(fillersBaseTotal);
        const roundedFillerCustTotal = roundCurrency(fillerCustomizationTotal);
        const fillersTotal = roundCurrency(roundedFillersBaseTotal + roundedFillerCustTotal);
        const roundedAddonsTotal = roundCurrency(addonsTotal);

        const unitBasePrice = roundCurrency(
          boxPrice + roundedFillersBaseTotal + roundedAddonsTotal
        );
        const unitCustomizationFee = roundedFillerCustTotal;
        const lineTotal = roundCurrency((unitBasePrice + unitCustomizationFee) * hamperQty);

        subtotal += unitBasePrice * hamperQty;
        customizationCharges += unitCustomizationFee * hamperQty;

        validatedItems.push({
          type: 'custom_hamper',
          boxId: box.id,
          quantity: hamperQty,
          unitBasePrice,
          unitCustomizationFee,
          boxPrice,
          fillersTotal,
          addonsTotal: roundedAddonsTotal,
          lineTotal,
        });
      }
    }

    for (const boxStock of Object.values(requiredBoxStock)) {
      if (boxStock.available < boxStock.needed) {
        return jsonResponse({ error: `Insufficient stock for hamper box ${boxStock.name}.` }, 400);
      }
    }

    for (const prodStock of Object.values(requiredProductStock)) {
      if (prodStock.available < prodStock.needed) {
        return jsonResponse({ error: `Insufficient stock for ${prodStock.name}.` }, 400);
      }
    }

    const roundedSubtotal = roundCurrency(subtotal);
    const roundedCustomizationCharges = roundCurrency(customizationCharges);
    const grossAmount = roundCurrency(roundedSubtotal + roundedCustomizationCharges);
    let discountAmount = 0;
    let appliedCode: string | null = null;

    if (body.discountCode && typeof body.discountCode === 'string' && body.discountCode.trim()) {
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
            discountAmount = roundCurrency(
              Math.min(grossAmount, Number(discount.discount_value))
            );
          }
        }
      }
    }

    const netMerchandise = roundCurrency(Math.max(0, grossAmount - discountAmount));
    const deliveryCharge =
      netMerchandise >= freeThreshold || netMerchandise === 0
        ? 0
        : roundCurrency(standardDelivery);
    const totalAmount = roundCurrency(netMerchandise + deliveryCharge);

    return jsonResponse(
      {
        validatedItems,
        subtotal: roundedSubtotal,
        customizationCharges: roundedCustomizationCharges,
        discountAmount,
        appliedCode,
        deliveryCharge,
        totalAmount,
      },
      200
    );
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Pricing validation failed.' },
      500
    );
  }
});
