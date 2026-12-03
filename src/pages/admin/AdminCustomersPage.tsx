import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Users } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { orderService } from '@/services/orderService';
import { formatPrice } from '@/lib/utils';

export const AdminCustomersPage: React.FC = () => {
  const { data: customers = [], isLoading } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: () => orderService.getCustomerSummaries(),
  });

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h2 className="font-serif text-2xl font-bold text-boutique-text flex items-center gap-2">
          <Users className="h-6 w-6 text-rose-accent" />
          Customer Management
        </h2>
        <p className="text-xs text-boutique-muted mt-0.5">
          Registered members and guest shoppers derived from real storefront orders.
        </p>
      </div>

      {isLoading ? (
        <div className="h-48 rounded-3xl bg-white border border-flamingo-100 animate-pulse" />
      ) : customers.length === 0 ? (
        <Card className="p-10 text-center border-flamingo-100 text-xs text-boutique-muted">
          No customer records yet. Customer profiles appear automatically once orders are placed.
        </Card>
      ) : (
        <Card className="border-flamingo-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-flamingo-50/70 border-b border-flamingo-100 text-[11px] uppercase tracking-wider text-rose-accent">
                <tr>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Phone</th>
                  <th className="py-3.5 px-4">Type</th>
                  <th className="py-3.5 px-4">Orders</th>
                  <th className="py-3.5 px-4">Total Spent</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-flamingo-100/70">
                {customers.map((c) => (
                  <tr key={c.key} className="hover:bg-flamingo-50/30">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-boutique-text">{c.name}</div>
                      <div className="text-[10px] text-boutique-muted">{c.email}</div>
                    </td>
                    <td className="py-3 px-4 text-boutique-muted">{c.phone}</td>
                    <td className="py-3 px-4">
                      <Badge variant={c.isRegistered ? 'primary' : 'outline'} className="text-[10px]">
                        {c.isRegistered ? 'Registered' : 'Guest'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 font-bold">{c.orderCount}</td>
                    <td className="py-3 px-4 font-bold text-rose-accent">
                      {formatPrice(c.totalSpent)}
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
