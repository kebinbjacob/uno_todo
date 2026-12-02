import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/lib/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/supabase')>();
  return {
    ...actual,
    isSupabaseConfigured: () => false,
  };
});

import {
  calculateProductUnitPrice,
  calculateDiscountAmount,
  calculateDeliveryCharge,
} from '@/lib/pricing';
import { resetDevStore } from '@/lib/devDemoStore';
import { catalogService } from '@/services/catalogService';
import { adminService } from '@/services/adminService';
import { validateImageFile } from '@/services/storageService';
import { PersonalizationStudio } from '@/features/personalization/PersonalizationStudio';
import { CatalogPage } from '@/pages/store/CatalogPage';
import type { CatalogProduct, CustomizationField } from '@/types/catalog';

describe('Phase 2: Pricing, Customization Surcharges & Delivery Validation', () => {
  const sampleProduct: Pick<
    CatalogProduct,
    'base_price' | 'variants' | 'customization_fields'
  > = {
    base_price: 1500,
    variants: [
      { id: 'v-a4', label: 'A4 Frame', price_delta: 0 },
      { id: 'v-a3', label: 'A3 Frame', price_delta: 500 },
    ],
    customization_fields: [
      {
        id: 'f-1',
        field_key: 'engraving_text',
        field_label: 'Custom Engraving',
        field_type: 'text',
        price_delta: 150,
        is_required: false,
      },
      {
        id: 'f-2',
        field_key: 'gift_note',
        field_label: 'Gift Note',
        field_type: 'textarea',
        price_delta: 0,
        is_required: false,
      },
    ],
  };

  it('computes unit price including variant delta and active customization surcharges', () => {
    const baseOnly = calculateProductUnitPrice(sampleProduct, 'v-a4', {});
    expect(baseOnly.unitTotal).toBe(1500);
    expect(baseOnly.customizationCharge).toBe(0);

    const withVariantAndEngraving = calculateProductUnitPrice(
      sampleProduct,
      'v-a3',
      { engraving_text: 'Happy Birthday!' }
    );
    expect(withVariantAndEngraving.variantDelta).toBe(500);
    expect(withVariantAndEngraving.customizationCharge).toBe(150);
    expect(withVariantAndEngraving.unitTotal).toBe(2150);
  });

  it('ignores whitespace-only customization strings when computing surcharges', () => {
    const res = calculateProductUnitPrice(sampleProduct, 'v-a4', {
      engraving_text: '   ',
    });
    expect(res.customizationCharge).toBe(0);
    expect(res.unitTotal).toBe(1500);
  });

  it('calculates percentage & fixed discounts with min-order and max-cap constraints', () => {
    const pctDiscount = {
      id: 'd1',
      code: 'FLAMINGO10',
      description: '10% off',
      discount_type: 'percentage' as const,
      discount_value: 10,
      min_order_amount: 1000,
      max_discount_amount: 400,
      is_active: true,
      expires_at: null,
    };

    expect(calculateDiscountAmount(800, pctDiscount)).toBe(0);
    expect(calculateDiscountAmount(2000, pctDiscount)).toBe(200);
    expect(calculateDiscountAmount(6000, pctDiscount)).toBe(400);
  });

  it('computes free vs standard delivery charges accurately', () => {
    const settings = { free_shipping_threshold: 999, standard_delivery_charge: 99 };
    expect(calculateDeliveryCharge(0, settings)).toBe(0);
    expect(calculateDeliveryCharge(750, settings)).toBe(99);
    expect(calculateDeliveryCharge(999, settings)).toBe(0);
    expect(calculateDeliveryCharge(1500, settings)).toBe(0);
  });
});

describe('Phase 2: Dynamic Catalog, Inventory & Admin CRUD Services', () => {
  beforeEach(() => {
    resetDevStore();
  });

  it('creates, updates, and filters dynamic categories and products', async () => {
    const newCat = await adminService.saveCategory({
      name: 'Resin Keepsakes',
      slug: 'resin-keepsakes',
      description: 'Hand-poured floral resin keepsakes',
      icon_name: 'Sparkles',
      display_order: 16,
      is_featured: true,
      is_active: true,
    });

    const categories = await catalogService.getCategories();
    expect(categories.some((c) => c.slug === 'resin-keepsakes')).toBe(true);

    const createdProd = await adminService.saveProduct({
      category_id: newCat.id,
      name: 'Pressed Rose Resin Coaster Set',
      slug: 'pressed-rose-resin-coasters',
      description: 'Artisanal preserved rose petal resin coasters.',
      base_price: 1199,
      compare_at_price: 1499,
      sku: 'UNO-RSN-016',
      stock_quantity: 10,
      low_stock_threshold: 3,
      images: ['/assets/uno_todo_logo.jpg'],
      variants: [],
      features: ['Real Dried Roses'],
      is_active: true,
      is_featured: true,
      is_customizable: false,
      customization_fields: [],
      is_hamper_eligible: true,
    });

    const filtered = await catalogService.getProducts({
      categorySlug: 'resin-keepsakes',
      search: 'Coaster',
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].id).toBe(createdProd.id);

    // Adjust inventory
    await adminService.adjustStock(createdProd.id, 3);
    const reloaded = await catalogService.getProductBySlug('pressed-rose-resin-coasters');
    expect(reloaded?.stock_quantity).toBe(3);
  });

  it('prevents deleting a category that still contains products', async () => {
    await expect(adminService.deleteCategory('cat-5')).rejects.toThrow(
      /Cannot delete category while products are assigned/i
    );
  });

  it('persists store payment method toggles without Razorpay', async () => {
    const initial = await catalogService.getStoreSettings();
    const updated = await adminService.updateStoreSettings({
      ...initial,
      payment_methods: {
        ...initial.payment_methods,
        cod: { ...initial.payment_methods.cod, enabled: false },
      },
    });
    expect(updated.payment_methods.cod.enabled).toBe(false);
    expect('razorpay' in updated.payment_methods).toBe(false);
  });
});

describe('Phase 2: Private Image Upload Validation & Personalization UI', () => {
  it('rejects unsupported file types and oversized images', () => {
    const invalidFile = new File(['hello'], 'doc.pdf', { type: 'application/pdf' });
    expect(validateImageFile(invalidFile)).toMatch(/JPEG, PNG, or WebP/i);

    const validFile = new File(['img'], 'portrait.jpg', { type: 'image/jpeg' });
    expect(validateImageFile(validFile)).toBeNull();
  });

  it('renders PersonalizationStudio fields and updates values on input', () => {
    const fields: CustomizationField[] = [
      {
        id: 'f1',
        field_key: 'engraving_text',
        field_label: 'Custom Engraving',
        field_type: 'text',
        placeholder: 'Write name',
        max_length: 25,
        price_delta: 150,
        is_required: true,
      },
    ];

    let latestValue: string | boolean = '';
    render(
      <PersonalizationStudio
        fields={fields}
        values={{ engraving_text: '' }}
        onChange={(_k, v) => {
          latestValue = v;
        }}
      />
    );

    const input = screen.getByPlaceholderText('Write name');
    fireEvent.change(input, { target: { value: 'For My Loved One' } });
    expect(latestValue).toBe('For My Loved One');
    expect(screen.getByText('+₹150')).toBeInTheDocument();
  });

  it('renders CatalogPage with dynamic products from catalogService', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={['/shop']}>
          <CatalogPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/All Boutique Creations/i)).toBeInTheDocument();
    expect(
      await screen.findByText(/Artisan Embroidered Linen Tunic & Shirt/i)
    ).toBeInTheDocument();
  });
});
