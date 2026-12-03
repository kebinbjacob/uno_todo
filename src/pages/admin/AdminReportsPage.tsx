import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { BarChart3 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { orderService } from '@/services/orderService';
import { useProducts } from '@/hooks/useCatalog';
import { formatPrice } from '@/lib/utils';

export const AdminReportsPage: React.FC = () => {
  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => orderService.getAllOrders(),
  });
  const { data: products = [] } = useProducts({}, true);

  const verifiedRevenue = orders
    .filter((o) => o.payment_status === 'verified_paid')
    .reduce((sum, o) => sum + o.total_amount, 0);

  const pendingRevenue = orders
    .filter((o) => o.payment_status === 'pending_verification')
    .reduce((sum, o) => sum + o.total_amount, 0);

  const byMethod = orders.reduce<Record<string, number>>((acc, o) => {
    acc[o.payment_method] = (acc[o.payment_method] || 0) + 1;
    return acc;
  }, {});

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h2 className="font-serif text-2xl font-bold text-boutique-text flex items-center gap-2">
          <BarChart3 className="h-6 w-6 text-rose-accent" />
          Basic Store Reports
        </h2>
        <p className="text-xs text-boutique-muted mt-0.5">
          Live summary computed strictly from real recorded orders and catalog inventory.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 border-flamingo-100 space-y-1">
          <span className="text-xs font-semibold text-boutique-muted uppercase">Total Orders</span>
          <p className="font-serif text-3xl font-bold text-boutique-text">{orders.length}</p>
        </Card>
        <Card className="p-5 border-flamingo-100 space-y-1">
          <span className="text-xs font-semibold text-boutique-muted uppercase">Verified Revenue</span>
          <p className="font-serif text-3xl font-bold text-emerald-700">
            {formatPrice(verifiedRevenue)}
          </p>
        </Card>
        <Card className="p-5 border-flamingo-100 space-y-1">
          <span className="text-xs font-semibold text-boutique-muted uppercase">Pending Verification</span>
          <p className="font-serif text-3xl font-bold text-rose-accent">
            {formatPrice(pendingRevenue)}
          </p>
        </Card>
        <Card className="p-5 border-flamingo-100 space-y-1">
          <span className="text-xs font-semibold text-boutique-muted uppercase">Catalog SKUs</span>
          <p className="font-serif text-3xl font-bold text-boutique-text">{products.length}</p>
        </Card>
      </div>

      <Card className="p-6 border-flamingo-100 space-y-3">
        <h3 className="font-serif text-base font-bold text-boutique-text">
          Orders by Payment Method
        </h3>
        {Object.keys(byMethod).length === 0 ? (
          <p className="text-xs text-boutique-muted">No orders recorded yet.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {Object.entries(byMethod).map(([method, count]) => (
              <div
                key={method}
                className="px-4 py-2 rounded-2xl bg-flamingo-50 border border-flamingo-200 text-xs font-semibold flex items-center gap-2"
              >
                <span className="uppercase">{method.replace('_', ' ')}</span>
                <Badge variant="primary">{count}</Badge>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
