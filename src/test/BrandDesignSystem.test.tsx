import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardTitle } from '@/components/ui/card';
import { BRAND_IDENTITY, INITIAL_CATEGORIES, DEFAULT_PAYMENT_METHODS } from '@/types/brand';
import { useCartStore } from '@/stores/cartStore';

describe('Brand Identity & Design System Standards', () => {
  it('preserves exact UNO TODO brand identity, colors, and tagline', () => {
    expect(BRAND_IDENTITY.name).toBe('UNO TODO');
    expect(BRAND_IDENTITY.tagline).toBe('Everything You Love, All in One Place!');
    expect(BRAND_IDENTITY.secondaryTagline).toBe('For Your Loved Ones');
    expect(BRAND_IDENTITY.estd).toBe('2026');
    expect(BRAND_IDENTITY.colors.primary).toBe('#FC8EAD');
    expect(BRAND_IDENTITY.colors.secondary).toBe('#FCE5EC');
    expect(BRAND_IDENTITY.colors.accent).toBe('#BD2454');
    expect(BRAND_IDENTITY.colors.background).toBe('#FFFFFF');
    expect(BRAND_IDENTITY.logoUrl).toBe('/assets/uno_todo_logo.jpg');
  });

  it('contains all 15 business categories defined in requirements', () => {
    expect(INITIAL_CATEGORIES).toHaveLength(15);
    const categoryNames = INITIAL_CATEGORIES.map((c) => c.name);

    expect(categoryNames).toContain("Men's Clothing");
    expect(categoryNames).toContain("Women's Clothing");
    expect(categoryNames).toContain("Kids' Clothing");
    expect(categoryNames).toContain('Customized Printed T-shirts & Shirts');
    expect(categoryNames).toContain('Embroidery Collections & Dresses');
    expect(categoryNames).toContain('Mini Portraits');
    expect(categoryNames).toContain('Customized Portraits');
    expect(categoryNames).toContain('Mural Artwork');
    expect(categoryNames).toContain('Personalized Photo Frames');
    expect(categoryNames).toContain('Gifts & Hampers');
    expect(categoryNames).toContain('Pipeline Crafts');
    expect(categoryNames).toContain('Perfumes');
    expect(categoryNames).toContain('Attars');
    expect(categoryNames).toContain('Candles');
    expect(categoryNames).toContain('Build Your Own Hamper');
  });

  it('strictly excludes Razorpay from payment configurations', () => {
    const paymentIds = DEFAULT_PAYMENT_METHODS.map((p) => p.id as string);
    expect(paymentIds).not.toContain('razorpay');
    expect(paymentIds).toEqual(
      expect.arrayContaining(['manual_upi', 'bank_transfer', 'cod', 'whatsapp'])
    );
  });
});

describe('UI Primitives Rendering', () => {
  it('renders Button with primary boutique style', () => {
    render(<Button variant="default">Flamingo Action</Button>);
    const btn = screen.getByRole('button', { name: /flamingo action/i });
    expect(btn).toBeInTheDocument();
    expect(btn.className).toContain('bg-flamingo-400');
  });

  it('renders Button with accent deep rose style', () => {
    render(<Button variant="accent">Deep Rose Action</Button>);
    const btn = screen.getByRole('button', { name: /deep rose action/i });
    expect(btn).toBeInTheDocument();
    expect(btn.className).toContain('bg-rose-accent');
  });

  it('renders Badge with correct variant classes', () => {
    render(<Badge variant="gold">Bespoke Artisan</Badge>);
    const badge = screen.getByText(/bespoke artisan/i);
    expect(badge).toBeInTheDocument();
    expect(badge.className).toContain('bg-amber-50');
  });

  it('renders Card with boutique rounded styling', () => {
    render(
      <Card boutiqueHover data-testid="boutique-card">
        <CardTitle>Boutique Item</CardTitle>
      </Card>
    );
    const card = screen.getByTestId('boutique-card');
    expect(card.className).toContain('rounded-3xl');
    expect(card.className).toContain('boutique-card-hover');
  });
});

describe('Zustand Shopping Cart Logic', () => {
  beforeEach(() => {
    useCartStore.getState().clearCart();
  });

  it('adds items, calculates total count, and subtotal accurately', () => {
    const { addItem, getTotalItems, getSubtotal } = useCartStore.getState();

    addItem({
      id: 'item-1',
      productId: 'p-1',
      name: 'Custom Mini Portrait',
      slug: 'custom-mini-portrait',
      price: 1200,
      imageUrl: '/assets/uno_todo_logo.jpg',
      customization: { textEngraving: 'Happy Anniversary' },
    });

    addItem(
      {
        id: 'item-2',
        productId: 'p-2',
        name: 'Artisan Perfume Oil',
        slug: 'artisan-perfume-oil',
        price: 800,
        imageUrl: '/assets/uno_todo_logo.jpg',
      },
      2
    );

    expect(getTotalItems()).toBe(3);
    // 1200*1 + 800*2 = 1200 + 1600 = 2800
    expect(getSubtotal()).toBe(2800);
  });
});
