import React, { useState } from 'react';
import { Search, PackageCheck, Clock, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { orderService } from '@/services/orderService';
import { formatPrice } from '@/lib/utils';
import type { OrderRecord } from '@/types/order';

export const OrderTrackingPage: React.FC = () => {
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState('');
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [searched, setSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber.trim() || !contact.trim()) return;
    setIsLoading(true);
    setSearched(true);
    try {
      const found = await orderService.trackOrder(orderNumber, contact);
      setOrder(found);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-2xl space-y-8">
      <div className="text-center space-y-2">
        <Badge variant="default">Order Tracking</Badge>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-boutique-text">
          Track Your UNO TODO Order
        </h1>
        <p className="text-xs sm:text-sm text-boutique-muted">
          Enter your order number (e.g. UNO-2026-XXXXXX) and the email or phone used at checkout.
        </p>
      </div>

      <Card className="p-6 border-flamingo-200 shadow-soft">
        <form onSubmit={handleTrack} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Order Number</label>
              <Input
                placeholder="UNO-2026-123456"
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Email or Phone</label>
              <Input
                placeholder="you@example.com or 9876543210"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                required
              />
            </div>
          </div>
          <Button type="submit" variant="luxury" size="lg" disabled={isLoading} className="w-full gap-2">
            <Search className="h-4 w-4" />
            {isLoading ? 'Checking Order...' : 'Track Order Status'}
          </Button>
        </form>
      </Card>

      {searched && !isLoading && !order && (
        <Card className="p-6 text-center border-flamingo-100 text-xs text-boutique-muted">
          No matching order found. Please double-check your order number and email/phone.
        </Card>
      )}

      {order && (
        <Card className="p-6 border-flamingo-200 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-flamingo-100 pb-3">
            <div>
              <span className="font-mono font-bold text-base text-rose-accent">
                {order.order_number}
              </span>
              <p className="text-xs text-boutique-muted">
                Recipient: {order.customer_name} • {order.shipping_address.city}
              </p>
            </div>
            <span className="font-serif text-xl font-bold text-boutique-text">
              {formatPrice(order.total_amount)}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-2xl bg-flamingo-50/70 border border-flamingo-100 flex items-center gap-2">
              {order.payment_status === 'verified_paid' ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              ) : (
                <Clock className="h-4 w-4 text-amber-600 shrink-0" />
              )}
              <div>
                <p className="font-semibold">Payment Status</p>
                <p className="text-boutique-muted">
                  {order.payment_status === 'pending_verification'
                    ? 'Pending Verification by Admin'
                    : order.payment_status === 'verified_paid'
                    ? 'Verified & Paid'
                    : order.payment_status === 'cod_pending'
                    ? 'Cash on Delivery'
                    : 'Verification Failed'}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-flamingo-50/70 border border-flamingo-100 flex items-center gap-2">
              <PackageCheck className="h-4 w-4 text-rose-accent shrink-0" />
              <div>
                <p className="font-semibold">Fulfillment Status</p>
                <p className="text-boutique-muted capitalize">{order.order_status}</p>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};
