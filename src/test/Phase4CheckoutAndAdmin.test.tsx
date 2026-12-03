import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

vi.mock('@/lib/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/supabase')>();
  return {
    ...actual,
    isSupabaseConfigured: () => false,
  };
});

import { orderService } from '@/services/orderService';
import { useCartStore } from '@/stores/cartStore';
import { CheckoutPage } from '@/pages/store/CheckoutPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';

describe('Phase 4: Checkout, Manual Payment Verification & Order Lifecycle', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useCartStore.getState().clearCart();
  });

  it('records manual_upi and bank_transfer orders in pending_verification state', async () => {
    const upiOrder = await orderService.createOrder({
      customerId: null,
      shippingAddress: {
        fullName: 'Aarav Sharma',
        email: 'aarav@example.com',
        phone: '9876543210',
        addressLine1: '12 Rose Lane',
        city: 'Jaipur',
        state: 'Rajasthan',
        pincode: '302001',
      },
      paymentMethod: 'manual_upi',
      paymentReference: 'UTR429018293012',
      items: [
        {
          productId: 'prod-4',
          name: 'Royal Oud & Damascus Rose Pure Attar (12ml)',
          slug: 'royal-oud-damascus-rose-attar',
          imageUrl: '/assets/uno_todo_logo.jpg',
          quantity: 1,
          unitPrice: 1250,
        },
      ],
    });

    expect(upiOrder.payment_status).toBe('pending_verification');
    expect(upiOrder.order_status).toBe('placed');
    expect(upiOrder.total_amount).toBe(1250);

    const tracked = await orderService.trackOrder(upiOrder.order_number, 'aarav@example.com');
    expect(tracked?.id).toBe(upiOrder.id);
  });

  it('records cod orders in cod_pending state', async () => {
    const codOrder = await orderService.createOrder({
      customerId: 'cust-1',
      shippingAddress: {
        fullName: 'Meera Nair',
        email: 'meera@example.com',
        phone: '9123456789',
        addressLine1: '45 Palm Street',
        city: 'Kochi',
        state: 'Kerala',
        pincode: '682001',
      },
      paymentMethod: 'cod',
      items: [
        {
          productId: 'prod-5',
          name: 'Hand-Poured Soy Wax Botanical Candle',
          slug: 'hand-poured-soy-wax-botanical-candle',
          imageUrl: '/assets/uno_todo_logo.jpg',
          quantity: 1,
          unitPrice: 799,
        },
      ],
    });

    expect(codOrder.payment_status).toBe('cod_pending');
    expect(codOrder.delivery_charge).toBe(99);
    expect(codOrder.total_amount).toBe(898);
  });

  it('transitions pending_verification to verified_paid only on explicit admin confirmation', async () => {
    const order = await orderService.createOrder({
      customerId: null,
      shippingAddress: {
        fullName: 'Riya Verma',
        email: 'riya@example.com',
        phone: '9988776655',
        addressLine1: '88 Lake View',
        city: 'Pune',
        state: 'Maharashtra',
        pincode: '411001',
      },
      paymentMethod: 'bank_transfer',
      paymentReference: 'IMPS998877',
      items: [
        {
          productId: 'prod-1',
          name: 'Artisan Embroidered Linen Tunic & Shirt',
          slug: 'artisan-embroidered-linen-shirt',
          imageUrl: '/assets/uno_todo_logo.jpg',
          quantity: 1,
          unitPrice: 1899,
        },
      ],
    });

    expect(order.payment_status).toBe('pending_verification');

    const verified = await orderService.verifyManualPayment(order.id, 'verified_paid', 'Matched UTR');
    expect(verified.payment_status).toBe('verified_paid');
    expect(verified.order_status).toBe('confirmed');

    const customers = await orderService.getCustomerSummaries();
    expect(customers).toHaveLength(1);
    expect(customers[0].totalSpent).toBe(1899);
  });

  it('renders CheckoutPage with configurable manual payment methods and zero Razorpay', async () => {
    useCartStore.getState().addItem({
      id: 'prod-4-std',
      productId: 'prod-4',
      name: 'Royal Oud & Damascus Rose Pure Attar (12ml)',
      slug: 'royal-oud-damascus-rose-attar',
      price: 1250,
      imageUrl: '/assets/uno_todo_logo.jpg',
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <CheckoutPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/Boutique Checkout/i)).toBeInTheDocument();
    expect(screen.getByText(/Manual UPI/i)).toBeInTheDocument();
    expect(screen.getByText(/Direct Bank Transfer/i)).toBeInTheDocument();
    expect(screen.getByText(/Cash on Delivery/i)).toBeInTheDocument();
    expect(screen.queryByText(/Razorpay/i)).not.toBeInTheDocument();
  });

  it('renders AdminPaymentsPage with pending verification orders', async () => {
    await orderService.createOrder({
      customerId: null,
      shippingAddress: {
        fullName: 'Karan Johar',
        email: 'karan@example.com',
        phone: '9000011111',
        addressLine1: '10 Hill Road',
        city: 'Mumbai',
        state: 'Maharashtra',
        pincode: '400050',
      },
      paymentMethod: 'manual_upi',
      paymentReference: 'UTR555666777',
      items: [
        {
          productId: 'prod-4',
          name: 'Royal Oud & Damascus Rose Pure Attar (12ml)',
          slug: 'royal-oud-damascus-rose-attar',
          imageUrl: '/assets/uno_todo_logo.jpg',
          quantity: 1,
          unitPrice: 1250,
        },
      ],
    });

    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <AdminPaymentsPage />
        </MemoryRouter>
      </QueryClientProvider>
    );

    expect(await screen.findByText(/UTR555666777/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Confirm Payment Received/i })).toBeInTheDocument();
  });
});
