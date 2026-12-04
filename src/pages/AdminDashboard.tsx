import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Package,
  Layers,
  CheckCircle,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  Sliders,
  ShoppingBag,
  Clock,
  Users,
  BarChart3,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  useCategories,
  useProducts,
  useStoreSettings,
  useCustomizationTemplates,
} from '@/hooks/useCatalog';
import { orderService } from '@/services/orderService';
import { formatPrice } from '@/lib/utils';

export const AdminDashboard: React.FC = () => {
  const { data: categories = [] } = useCategories(true);
  const { data: products = [] } = useProducts({}, true);
  const { data: templates = [] } = useCustomizationTemplates();
  const { data: settings } = useStoreSettings();
  const { data: orders = [] } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: () => orderService.getAllOrders(),
  });
  const { data: customers = [] } = useQuery({
    queryKey: ['admin-customers'],
    queryFn: () => orderService.getCustomerSummaries(),
  });

  const pendingPaymentsCount = orders.filter(
    (o) => o.payment_status === 'pending_verification'
  ).length;
  const verifiedRevenue = orders
    .filter((o) => o.payment_status === 'verified_paid')
    .reduce((sum, o) => sum + o.total_amount, 0);

  const activeCategories = categories.filter((c) => c.is_active);
  const activeProducts = products.filter((p) => p.is_active);
  const lowStockProducts = products.filter(
    (p) => p.stock_quantity <= p.low_stock_threshold
  );

  const enabledPaymentsCount = settings
    ? [
        settings.payment_methods.manual_upi.enabled,
        settings.payment_methods.bank_transfer.enabled,
        settings.payment_methods.cod.enabled,
        settings.payment_methods.whatsapp.enabled,
      ].filter(Boolean).length
    : 4;

  return (
    <div className="space-y-8 max-w-6xl">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-3xl bg-gradient-to-r from-flamingo-500 via-rose-accent to-flamingo-600 text-white shadow-boutique">
        <div className="space-y-1">
          <Badge variant="outline" className="text-white border-white/40 text-[10px] py-0">
            Operations Center
          </Badge>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold">
            Store Operations Overview
          </h2>
          <p className="text-xs sm:text-sm text-white/90">
            Manage dynamic categories, product inventory, customizations, banners, and manual payment methods.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to="/admin/products">
            <Button
              variant="secondary"
              size="sm"
              className="bg-white text-rose-accent hover:bg-flamingo-50 font-semibold"
            >
              Manage Products
            </Button>
          </Link>
        </div>
      </div>

      {/* Live Operational Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link to="/admin/orders" className="block">
          <Card boutiqueHover className="p-5 border-flamingo-100 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-boutique-muted uppercase tracking-wider">
                Total Orders
              </span>
              <div className="h-8 w-8 rounded-xl bg-flamingo-50 flex items-center justify-center text-rose-accent">
                <ShoppingBag className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-3xl font-bold text-boutique-text">
                {orders.length}
              </span>
              <span className="text-xs text-boutique-muted">placed</span>
            </div>
            <p className="text-[11px] text-boutique-muted">
              View &amp; manage order fulfillment
            </p>
          </Card>
        </Link>

        <Link to="/admin/payments" className="block">
          <Card boutiqueHover className="p-5 border-flamingo-100 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-boutique-muted uppercase tracking-wider">
                Pending Payments
              </span>
              <div className="h-8 w-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700">
                <Clock className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-3xl font-bold text-rose-accent">
                {pendingPaymentsCount}
              </span>
              <Badge
                variant={pendingPaymentsCount > 0 ? 'gold' : 'success'}
                className="text-[10px] py-0"
              >
                {pendingPaymentsCount > 0 ? 'Needs Review' : 'All Clear'}
              </Badge>
            </div>
            <p className="text-[11px] text-boutique-muted">
              Manual UPI / Bank / WA queue
            </p>
          </Card>
        </Link>

        <Link to="/admin/customers" className="block">
          <Card boutiqueHover className="p-5 border-flamingo-100 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-boutique-muted uppercase tracking-wider">
                Customers
              </span>
              <div className="h-8 w-8 rounded-xl bg-flamingo-50 flex items-center justify-center text-rose-accent">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-3xl font-bold text-boutique-text">
                {customers.length}
              </span>
              <span className="text-xs text-boutique-muted">active</span>
            </div>
            <p className="text-[11px] text-boutique-muted">
              Registered &amp; guest shoppers
            </p>
          </Card>
        </Link>

        <Link to="/admin/reports" className="block">
          <Card boutiqueHover className="p-5 border-flamingo-100 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-boutique-muted uppercase tracking-wider">
                Verified Revenue
              </span>
              <div className="h-8 w-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700">
                <BarChart3 className="h-4 w-4" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-2xl font-bold text-emerald-700">
                {formatPrice(verifiedRevenue)}
              </span>
            </div>
            <p className="text-[11px] text-boutique-muted">
              From admin-confirmed payments
            </p>
          </Card>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 border-flamingo-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-boutique-muted uppercase tracking-wider">
              Live Products
            </span>
            <div className="h-8 w-8 rounded-xl bg-flamingo-50 flex items-center justify-center text-rose-accent">
              <Package className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-3xl font-bold text-boutique-text">
              {activeProducts.length}
            </span>
            <span className="text-xs text-boutique-muted">of {products.length} total</span>
          </div>
          <p className="text-[11px] text-boutique-muted">
            {products.filter((p) => p.is_customizable).length} customizable creations
          </p>
        </Card>

        <Card className="p-5 border-flamingo-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-boutique-muted uppercase tracking-wider">
              Low Stock Alerts
            </span>
            <div className="h-8 w-8 rounded-xl bg-amber-50 flex items-center justify-center text-amber-700">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-3xl font-bold text-rose-accent">
              {lowStockProducts.length}
            </span>
            <Badge
              variant={lowStockProducts.length > 0 ? 'gold' : 'success'}
              className="text-[10px] py-0"
            >
              {lowStockProducts.length > 0 ? 'Restock Check' : 'Healthy'}
            </Badge>
          </div>
          <p className="text-[11px] text-boutique-muted">
            Products at or below threshold
          </p>
        </Card>

        <Card className="p-5 border-flamingo-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-boutique-muted uppercase tracking-wider">
              Active Categories
            </span>
            <div className="h-8 w-8 rounded-xl bg-flamingo-50 flex items-center justify-center text-rose-accent">
              <Layers className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-serif text-3xl font-bold text-boutique-text">
              {activeCategories.length}
            </span>
            <span className="text-xs text-emerald-600 font-semibold">
              of {categories.length}
            </span>
          </div>
          <p className="text-[11px] text-boutique-muted">
            {templates.length} customization field templates
          </p>
        </Card>

        <Card className="p-5 border-flamingo-100 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-boutique-muted uppercase tracking-wider">
              Payment Modes
            </span>
            <div className="h-8 w-8 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-700">
              <CheckCircle className="h-4 w-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-sm font-bold text-boutique-text">
              {enabledPaymentsCount} Manual Active
            </span>
            <Badge variant="success" className="text-[10px] py-0">No Razorpay</Badge>
          </div>
          <p className="text-[11px] text-boutique-muted">
            UPI, Bank Transfer, COD & WhatsApp
          </p>
        </Card>
      </div>

      {/* Quick Operations Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link to="/admin/categories" className="group">
          <Card boutiqueHover className="p-5 border-flamingo-100 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <Layers className="h-5 w-5 text-rose-accent" />
              <ArrowRight className="h-4 w-4 text-boutique-light group-hover:text-rose-accent group-hover:translate-x-1 transition-all" />
            </div>
            <h3 className="font-serif text-base font-bold">Manage Categories</h3>
            <p className="text-xs text-boutique-muted">
              Add, edit, reorder, or hide any of the 15+ business categories.
            </p>
          </Card>
        </Link>

        <Link to="/admin/products" className="group">
          <Card boutiqueHover className="p-5 border-flamingo-100 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <Package className="h-5 w-5 text-rose-accent" />
              <ArrowRight className="h-4 w-4 text-boutique-light group-hover:text-rose-accent group-hover:translate-x-1 transition-all" />
            </div>
            <h3 className="font-serif text-base font-bold">Products & Inventory</h3>
            <p className="text-xs text-boutique-muted">
              Manage pricing, variants, stock adjustments, and customization hooks.
            </p>
          </Card>
        </Link>

        <Link to="/admin/customizations" className="group">
          <Card boutiqueHover className="p-5 border-flamingo-100 space-y-2 h-full">
            <div className="flex items-center justify-between">
              <Sliders className="h-5 w-5 text-rose-accent" />
              <ArrowRight className="h-4 w-4 text-boutique-light group-hover:text-rose-accent group-hover:translate-x-1 transition-all" />
            </div>
            <h3 className="font-serif text-base font-bold">Customization Studio</h3>
            <p className="text-xs text-boutique-muted">
              Configure engraving, photo uploads, monograms, and surcharges.
            </p>
          </Card>
        </Link>
      </div>

      {/* Manual Verification Policy Safeguard */}
      <Card className="border-flamingo-200 bg-white p-6 space-y-4">
        <div className="flex items-start gap-4">
          <div className="h-10 w-10 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
            <ShieldAlert className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <h3 className="font-serif text-base font-bold text-boutique-text">
              Manual Payment Verification Rules Active
            </h3>
            <p className="text-xs text-boutique-muted leading-relaxed">
              Orders placed via <strong>Manual UPI</strong> or <strong>Direct Bank Transfer</strong> enter{' '}
              <code className="bg-flamingo-50 px-1 py-0.5 rounded text-rose-accent font-semibold">
                pending_verification
              </code>{' '}
              until confirmed by an administrator. Order checkout & verification workflows activate in Phase 4.
            </p>
          </div>
        </div>
      </Card>

      {/* Low Stock Watchlist */}
      {lowStockProducts.length > 0 && (
        <Card className="border-amber-200">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Low Stock Inventory Watchlist</CardTitle>
            <Link to="/admin/products" className="text-xs font-semibold text-rose-accent hover:underline">
              Adjust Stock &rarr;
            </Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {lowStockProducts.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between p-3 rounded-2xl bg-amber-50/50 border border-amber-200 text-xs"
              >
                <span className="font-semibold text-boutique-text">{p.name}</span>
                <Badge variant="gold">{p.stock_quantity} left</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
