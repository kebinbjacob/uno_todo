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

function roundCurrency(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

function clampNonNegativeNumber(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

export interface HamperFillerPriceInput {
  quantity: number;
  unitPrice?: number;
  product?: Pick<CatalogProduct, 'base_price' | 'variants' | 'customization_fields'>;
  variantId?: string;
  customizationValues?: Record<string, string | boolean | undefined>;
}

export interface HamperAddonPriceInput {
  price: number;
}

export interface CalculateHamperPriceInput {
  boxPrice: number;
  fillerItems: HamperFillerPriceInput[];
  addons?: HamperAddonPriceInput[];
}

export interface HamperPriceBreakdown {
  boxPrice: number;
  fillersBaseTotal: number;
  fillerCustomizationTotal: number;
  fillersTotal: number;
  addonsTotal: number;
  totalFillerCount: number;
  unitTotal: number;
}

export function calculateHamperPrice({
  boxPrice,
  fillerItems,
  addons = [],
}: CalculateHamperPriceInput): HamperPriceBreakdown {
  const safeBoxPrice = clampNonNegativeNumber(boxPrice);

  let totalFillerCount = 0;
  let fillersBaseTotal = 0;
  let fillerCustomizationTotal = 0;
  let fillersTotal = 0;

  for (const item of fillerItems || []) {
    const rawQty = Number(item.quantity);
    const qty = Number.isFinite(rawQty) ? Math.max(0, Math.floor(rawQty)) : 0;
    if (qty === 0) continue;

    let unitBase = 0;
    let unitCust = 0;
    let unitPrice = 0;

    if (item.product) {
      const breakdown = calculateProductUnitPrice(
        item.product,
        item.variantId,
        item.customizationValues || {}
      );
      unitBase = clampNonNegativeNumber(breakdown.basePrice + breakdown.variantDelta);
      unitCust = clampNonNegativeNumber(breakdown.customizationCharge);
      unitPrice = clampNonNegativeNumber(breakdown.unitTotal);
    } else {
      unitPrice = clampNonNegativeNumber(item.unitPrice);
      unitBase = unitPrice;
      unitCust = 0;
    }

    totalFillerCount += qty;
    fillersBaseTotal += unitBase * qty;
    fillerCustomizationTotal += unitCust * qty;
    fillersTotal += unitPrice * qty;
  }

  let addonsTotal = 0;
  for (const addon of addons || []) {
    addonsTotal += clampNonNegativeNumber(addon.price);
  }

  const roundedBoxPrice = roundCurrency(safeBoxPrice);
  const roundedFillersBaseTotal = roundCurrency(fillersBaseTotal);
  const roundedFillerCustTotal = roundCurrency(fillerCustomizationTotal);
  const roundedFillersTotal = roundCurrency(fillersTotal);
  const roundedAddonsTotal = roundCurrency(addonsTotal);
  const unitTotal = roundCurrency(
    roundedBoxPrice + roundedFillersTotal + roundedAddonsTotal
  );

  return {
    boxPrice: roundedBoxPrice,
    fillersBaseTotal: roundedFillersBaseTotal,
    fillerCustomizationTotal: roundedFillerCustTotal,
    fillersTotal: roundedFillersTotal,
    addonsTotal: roundedAddonsTotal,
    totalFillerCount,
    unitTotal,
  };
}
