import type {
  CatalogProduct,
  CustomizationField,
  DiscountCode,
  StoreSettings,
} from '@/types/catalog';

export interface UnitPriceBreakdown {
  basePrice: number;
  variantDelta: number;
  customizationCharge: number;
  unitTotal: number;
}

export function calculateProductUnitPrice(
  product: Pick<CatalogProduct, 'base_price' | 'variants' | 'customization_fields'>,
  selectedVariantId?: string,
  customizationValues: Record<string, string | boolean | undefined> = {}
): UnitPriceBreakdown {
  const basePrice = Number(product.base_price) || 0;

  let variantDelta = 0;
  if (selectedVariantId && Array.isArray(product.variants)) {
    const matched = product.variants.find((v) => v.id === selectedVariantId);
    if (matched) {
      variantDelta = Number(matched.price_delta) || 0;
    }
  }

  let customizationCharge = 0;
  if (Array.isArray(product.customization_fields)) {
    for (const field of product.customization_fields as CustomizationField[]) {
      const value = customizationValues[field.field_key];
      const hasValue =
        typeof value === 'string' ? value.trim().length > 0 : Boolean(value);
      if (hasValue && field.price_delta > 0) {
        customizationCharge += Number(field.price_delta);
      }
    }
  }

  return {
    basePrice,
    variantDelta,
    customizationCharge,
    unitTotal: Math.max(0, basePrice + variantDelta + customizationCharge),
  };
}

export function calculateDiscountAmount(
  grossSubtotal: number,
  discount?: DiscountCode | null
): number {
  if (!discount || !discount.is_active) return 0;
  if (discount.expires_at && new Date(discount.expires_at) <= new Date()) {
    return 0;
  }
  if (grossSubtotal < discount.min_order_amount) return 0;

  if (discount.discount_type === 'percentage') {
    const raw = Math.round((grossSubtotal * discount.discount_value) / 100);
    return discount.max_discount_amount
      ? Math.min(raw, discount.max_discount_amount)
      : raw;
  }

  return Math.min(grossSubtotal, discount.discount_value);
}

export function calculateDeliveryCharge(
  netMerchandiseAmount: number,
  settings?: Pick<StoreSettings, 'free_shipping_threshold' | 'standard_delivery_charge'> | null
): number {
  if (netMerchandiseAmount <= 0) return 0;
  const threshold = settings?.free_shipping_threshold ?? 999;
  const standardFee = settings?.standard_delivery_charge ?? 99;
  return netMerchandiseAmount >= threshold ? 0 : standardFee;
}
