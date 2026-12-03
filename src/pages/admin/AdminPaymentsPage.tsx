import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, CheckCircle2, XCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { orderService } from '@/services/orderService';
import { formatPrice } from '@/lib/utils';

export const AdminPaymentsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [notesByOrder, setNotesByOrder] = useState<Record<string, string>>({});

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => orderService.getAllOrders(),
  });

  const pendingOrders = orders.filter((o) => o.payment_status === 'pending_verification');
  const reviewedOrders = orders.filter(
    (o) => o.payment_status === 'verified_paid' || o.payment_status === 'failed'
  );

  const handleDecision = async (orderId: string, decision: 'verified_paid' | 'failed') => {
    try {
      await orderService.verifyManualPayment(orderId, decision, notesByOrder[orderId]);
      await queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      toast({
        title: decision === 'verified_paid' ? 'Payment Confirmed' : 'Payment Marked Failed',
        description:
          decision === 'verified_paid'
            ? 'Order marked paid and moved to Confirmed.'
            : 'Order payment rejected.',
        variant: decision === 'verified_paid' ? 'success' : 'destructive',
      });
    } catch (err) {
      toast({
        title: 'Verification Failed',
        description: err instanceof Error ? err.message : 'Unable to update payment.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h2 className="font-serif text-2xl font-bold text-boutique-text flex items-center gap-2">
          <CreditCard className="h-6 w-6 text-rose-accent" />
          Manual Payment Verification Queue
        </h2>
        <p className="text-xs text-boutique-muted mt-0.5">
          Verify UPI UTR or Bank Transfer references against your bank statement before confirming payment.
        </p>
      </div>

      {isLoading ? (
        <div className="h-48 rounded-3xl bg-white border border-flamingo-100 animate-pulse" />
      ) : pendingOrders.length === 0 ? (
        <Card className="p-10 text-center border-flamingo-100 space-y-2">
          <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto" />
          <h3 className="font-serif text-lg font-bold">No Pending Verifications</h3>
          <p className="text-xs text-boutique-muted">
            All manual UPI, Bank Transfer, and WhatsApp payments have been reviewed.
          </p>
        </Card>
      ) : (
        <div className="space-y-4">
          {pendingOrders.map((order) => (
            <Card key={order.id} className="p-5 border-amber-200 bg-white space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-flamingo-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-rose-accent">
                      {order.order_number}
                    </span>
                    <Badge variant="gold">
                      <Clock className="h-3 w-3 mr-1" /> Pending Verification
                    </Badge>
                  </div>
                  <p className="text-xs text-boutique-muted mt-0.5">
                    {order.customer_name} • {order.customer_phone} •{' '}
                    {order.payment_method.replace('_', ' ').toUpperCase()}
                  </p>
                </div>
                <span className="font-serif text-2xl font-bold text-boutique-text">
                  {formatPrice(order.total_amount)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-flamingo-50/70 border border-flamingo-100">
                  <span className="font-semibold text-boutique-text block">
                    Submitted Transaction / UTR Reference:
                  </span>
                  <span className="font-mono text-rose-accent font-bold">
                    {order.payment_reference || 'WhatsApp / No reference entered'}
                  </span>
                </div>
                <div>
                  <Input
                    placeholder="Admin verification note (optional)"
                    value={notesByOrder[order.id] || ''}
                    onChange={(e) =>
                      setNotesByOrder((prev) => ({ ...prev, [order.id]: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="flex flex-wrap justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => void handleDecision(order.id, 'failed')}
                  className="text-rose-accent border-rose-200 hover:bg-rose-50 gap-1.5"
                >
                  <XCircle className="h-4 w-4" />
                  Reject Payment
                </Button>
                <Button
                  variant="luxury"
                  size="sm"
                  onClick={() => void handleDecision(order.id, 'verified_paid')}
                  className="gap-1.5"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Confirm Payment Received
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {reviewedOrders.length > 0 && (
        <Card className="p-5 border-flamingo-100 space-y-3">
          <h3 className="font-serif text-base font-bold text-boutique-text">
            Recently Verified / Reviewed ({reviewedOrders.length})
          </h3>
          <div className="space-y-2 text-xs">
            {reviewedOrders.slice(0, 10).map((o) => (
              <div
                key={o.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-flamingo-50/40 border border-flamingo-100"
              >
                <div>
                  <span className="font-mono font-bold text-rose-accent">{o.order_number}</span>{' '}
                  <span className="text-boutique-muted">• {o.customer_name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{formatPrice(o.total_amount)}</span>
                  <Badge variant={o.payment_status === 'verified_paid' ? 'success' : 'outline'}>
                    {o.payment_status === 'verified_paid' ? 'Verified Paid' : 'Failed'}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
};
