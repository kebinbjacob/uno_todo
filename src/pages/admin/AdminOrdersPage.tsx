import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, Search } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { orderService } from '@/services/orderService';
import { formatPrice } from '@/lib/utils';
import type { OrderStatus } from '@/types/order';

const ORDER_STATUSES: OrderStatus[] = [
  'placed',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export const AdminOrdersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => orderService.getAllOrders(),
  });

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.order_status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        o.order_number.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.customer_email.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      await orderService.updateOrderStatus(orderId, status);
      await queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      toast({ title: 'Order Status Updated', description: `Marked as ${status}.`, variant: 'success' });
    } catch (err) {
      toast({
        title: 'Update Failed',
        description: err instanceof Error ? err.message : 'Unable to update order.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h2 className="font-serif text-2xl font-bold text-boutique-text flex items-center gap-2">
          <ShoppingBag className="h-6 w-6 text-rose-accent" />
          Order Management
        </h2>
        <p className="text-xs text-boutique-muted mt-0.5">
          Track fulfillment stages and inspect customer orders.
        </p>
      </div>

      <Card className="p-4 border-flamingo-100 flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <input
            type="text"
            placeholder="Search order # or customer..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-3 rounded-xl border border-flamingo-200 bg-flamingo-50/40 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-flamingo-300"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-boutique-light" />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 px-3 rounded-xl border border-flamingo-200 bg-white text-xs"
        >
          <option value="all">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s} className="capitalize">
              {s}
            </option>
          ))}
        </select>
      </Card>

      {isLoading ? (
        <div className="h-48 rounded-3xl bg-white border border-flamingo-100 animate-pulse" />
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center border-flamingo-100 text-xs text-boutique-muted">
          No orders found. Orders placed from storefront checkout will appear here.
        </Card>
      ) : (
        <Card className="border-flamingo-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-flamingo-50/70 border-b border-flamingo-100 text-[11px] uppercase tracking-wider text-rose-accent">
                <tr>
                  <th className="py-3.5 px-4">Order</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Fulfillment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-flamingo-100/70">
                {filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-flamingo-50/30">
                    <td className="py-3 px-4">
                      <span className="font-mono font-bold text-rose-accent">{o.order_number}</span>
                      <div className="text-[10px] text-boutique-muted">
                        {new Date(o.created_at).toLocaleDateString()}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-boutique-text">{o.customer_name}</div>
                      <div className="text-[10px] text-boutique-muted">{o.customer_email}</div>
                    </td>
                    <td className="py-3 px-4 font-bold">{formatPrice(o.total_amount)}</td>
                    <td className="py-3 px-4">
                      <Badge
                        variant={
                          o.payment_status === 'verified_paid'
                            ? 'success'
                            : o.payment_status === 'failed'
                            ? 'outline'
                            : 'gold'
                        }
                        className="text-[10px]"
                      >
                        {o.payment_status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={o.order_status}
                        onChange={(e) =>
                          void handleStatusChange(o.id, e.target.value as OrderStatus)
                        }
                        className="h-8 px-2.5 rounded-xl border border-flamingo-200 bg-white text-xs capitalize"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
