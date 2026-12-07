import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, Search, X, MapPin, Phone, Mail, Package, Gift } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { orderService } from '@/services/orderService';
import { formatPrice } from '@/lib/utils';
import type { OrderRecord, OrderStatus } from '@/types/order';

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
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => orderService.getAllOrders(),
    refetchInterval: 15000,
    refetchOnWindowFocus: true,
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
                  <tr
                    key={o.id}
                    onClick={() => setSelectedOrder(o)}
                    className="hover:bg-flamingo-50/50 cursor-pointer transition-colors"
                  >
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
                    <td className="py-3 px-4" onClick={(e) => e.stopPropagation()}>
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

      {/* Order Details Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onClick={() => setSelectedOrder(null)}
        >
          <Card
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto border-flamingo-200 bg-white p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-flamingo-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-serif text-xl font-bold text-boutique-text">
                    Order {selectedOrder.order_number}
                  </h3>
                  <Badge variant="default" className="capitalize text-[10px]">
                    {selectedOrder.order_status}
                  </Badge>
                </div>
                <p className="text-xs text-boutique-muted mt-1">
                  Placed on {new Date(selectedOrder.created_at).toLocaleString()}
                </p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close order details"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Customer & Shipping */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3.5 rounded-2xl bg-flamingo-50/50 border border-flamingo-100 space-y-1.5">
                <p className="font-semibold text-boutique-text uppercase tracking-wider text-[10px]">
                  Customer
                </p>
                <p className="font-bold text-boutique-text text-sm">{selectedOrder.customer_name}</p>
                <p className="flex items-center gap-1.5 text-boutique-muted">
                  <Mail className="h-3.5 w-3.5 text-rose-accent" />
                  {selectedOrder.customer_email}
                </p>
                <p className="flex items-center gap-1.5 text-boutique-muted">
                  <Phone className="h-3.5 w-3.5 text-rose-accent" />
                  {selectedOrder.customer_phone}
                </p>
              </div>

              <div className="p-3.5 rounded-2xl bg-flamingo-50/50 border border-flamingo-100 space-y-1.5">
                <p className="font-semibold text-boutique-text uppercase tracking-wider text-[10px] flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-rose-accent" />
                  Shipping Address
                </p>
                <p className="font-semibold text-boutique-text">
                  {selectedOrder.shipping_address?.fullName || selectedOrder.customer_name}
                </p>
                <p className="text-boutique-muted leading-relaxed">
                  {selectedOrder.shipping_address?.addressLine1}
                  {selectedOrder.shipping_address?.addressLine2
                    ? `, ${selectedOrder.shipping_address.addressLine2}`
                    : ''}
                  <br />
                  {selectedOrder.shipping_address?.city}, {selectedOrder.shipping_address?.state} -{' '}
                  {selectedOrder.shipping_address?.pincode}
                </p>
              </div>
            </div>

            {/* Ordered Products */}
            <div className="space-y-3">
              <h4 className="font-serif text-base font-bold text-boutique-text flex items-center gap-2">
                <Package className="h-4 w-4 text-rose-accent" />
                Ordered Products ({selectedOrder.items?.length || 0})
              </h4>

              {!selectedOrder.items || selectedOrder.items.length === 0 ? (
                <p className="text-xs text-boutique-muted p-4 rounded-xl bg-flamingo-50/40 border border-flamingo-100">
                  No line items recorded for this order.
                </p>
              ) : (
                <div className="divide-y divide-flamingo-100 border border-flamingo-100 rounded-2xl overflow-hidden">
                  {selectedOrder.items.map((item) => (
                    <div key={item.id} className="p-3.5 flex items-start gap-3 bg-white">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.product_name}
                          className="h-14 w-14 rounded-xl object-cover border border-flamingo-100 shrink-0"
                        />
                      ) : (
                        <div className="h-14 w-14 rounded-xl bg-flamingo-50 border border-flamingo-100 flex items-center justify-center shrink-0">
                          {item.is_hamper ? (
                            <Gift className="h-5 w-5 text-rose-accent" />
                          ) : (
                            <Package className="h-5 w-5 text-flamingo-300" />
                          )}
                        </div>
                      )}

                      <div className="flex-1 min-w-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-semibold text-sm text-boutique-text">
                              {item.product_name}
                            </p>
                            {item.variant_label && (
                              <p className="text-[11px] text-boutique-muted">
                                Variant: {item.variant_label}
                              </p>
                            )}
                          </div>
                          <p className="font-bold text-sm text-boutique-text shrink-0">
                            {formatPrice(item.line_total)}
                          </p>
                        </div>

                        <p className="text-xs text-boutique-muted">
                          Qty: {item.quantity} × {formatPrice(item.unit_price)}
                        </p>

                        {(() => {
                          const custom = (item.customization ?? {}) as Record<string, unknown>;
                          const hamperCfg = (item.hamper_config ?? custom.hamperConfig) as
                            | {
                                boxName?: string;
                                boxPrice?: number;
                                fillerItems?: Array<{
                                  productId?: string;
                                  name?: string;
                                  productName?: string;
                                  variantLabel?: string;
                                  quantity?: number;
                                  unitPrice?: number;
                                  customization?: Record<string, unknown>;
                                }>;
                                addonNames?: string[];
                                addonsPrice?: number;
                                greetingNote?: string;
                              }
                            | undefined;

                          if (!hamperCfg && Object.keys(custom).length === 0) return null;

                          if (hamperCfg) {
                            return (
                              <div className="mt-2 p-3 rounded-xl bg-flamingo-50/70 border border-flamingo-200 text-[11px] space-y-2">
                                <p className="font-bold text-rose-accent flex items-center gap-1.5">
                                  <Gift className="h-3.5 w-3.5" />
                                  Custom Hamper Breakdown
                                </p>

                                {hamperCfg.boxName && (
                                  <p className="text-boutique-text">
                                    <span className="font-semibold">Box:</span> {hamperCfg.boxName}
                                    {typeof hamperCfg.boxPrice === 'number'
                                      ? ` (${formatPrice(hamperCfg.boxPrice)})`
                                      : ''}
                                  </p>
                                )}

                                {Array.isArray(hamperCfg.fillerItems) &&
                                  hamperCfg.fillerItems.length > 0 && (
                                    <div className="space-y-1">
                                      <p className="font-semibold text-boutique-text">
                                        Packed Products ({hamperCfg.fillerItems.length}):
                                      </p>
                                      <ul className="space-y-1 pl-2 border-l-2 border-flamingo-300">
                                        {hamperCfg.fillerItems.map((filler, idx) => (
                                          <li key={`${filler.productId || idx}-${idx}`} className="text-boutique-muted">
                                            <span className="font-medium text-boutique-text">
                                              {filler.quantity || 1} × {filler.name || filler.productName || 'Item'}
                                            </span>
                                            {filler.variantLabel ? ` (${filler.variantLabel})` : ''}
                                            {typeof filler.unitPrice === 'number'
                                              ? ` — ${formatPrice(filler.unitPrice)}`
                                              : ''}
                                          </li>
                                        ))}
                                      </ul>
                                    </div>
                                  )}

                                {Array.isArray(hamperCfg.addonNames) &&
                                  hamperCfg.addonNames.length > 0 && (
                                    <p className="text-boutique-muted">
                                      <span className="font-semibold text-boutique-text">Add-ons:</span>{' '}
                                      {hamperCfg.addonNames.join(', ')}
                                      {typeof hamperCfg.addonsPrice === 'number' && hamperCfg.addonsPrice > 0
                                        ? ` (+${formatPrice(hamperCfg.addonsPrice)})`
                                        : ''}
                                    </p>
                                  )}

                                {hamperCfg.greetingNote && (
                                  <p className="text-boutique-muted italic">
                                    <span className="font-semibold not-italic text-boutique-text">
                                      Greeting Note:
                                    </span>{' '}
                                    &quot;{hamperCfg.greetingNote}&quot;
                                  </p>
                                )}
                              </div>
                            );
                          }

                          return (
                            <div className="mt-1.5 p-2 rounded-lg bg-flamingo-50/60 border border-flamingo-100 text-[11px] text-boutique-muted space-y-0.5">
                              <p className="font-semibold text-rose-accent">Customization:</p>
                              {Object.entries(custom).map(([key, val]) => {
                                if (val === null || val === undefined || val === '') return null;
                                const formatted =
                                  typeof val === 'object' ? JSON.stringify(val) : String(val);
                                return (
                                  <p key={key}>
                                    <span className="capitalize">{key.replace(/_/g, ' ')}:</span>{' '}
                                    <span className="text-boutique-text font-medium">{formatted}</span>
                                  </p>
                                );
                              })}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Totals */}
            <div className="border-t border-flamingo-100 pt-4 space-y-1.5 text-xs">
              <div className="flex justify-between text-boutique-muted">
                <span>Subtotal</span>
                <span>{formatPrice(selectedOrder.subtotal)}</span>
              </div>
              {selectedOrder.customization_charges > 0 && (
                <div className="flex justify-between text-boutique-muted">
                  <span>Customization Charges</span>
                  <span>{formatPrice(selectedOrder.customization_charges)}</span>
                </div>
              )}
              {selectedOrder.discount_amount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span>-{formatPrice(selectedOrder.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between text-boutique-muted">
                <span>Delivery Charge</span>
                <span>
                  {selectedOrder.delivery_charge === 0
                    ? 'FREE'
                    : formatPrice(selectedOrder.delivery_charge)}
                </span>
              </div>
              <div className="flex justify-between font-bold text-sm text-boutique-text pt-2 border-t border-flamingo-100">
                <span>Total</span>
                <span className="text-rose-accent">{formatPrice(selectedOrder.total_amount)}</span>
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
};
