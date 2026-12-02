import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { StoreLayout } from '@/components/layout/StoreLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AdminGuard } from '@/features/auth/AdminGuard';
import { HomePage } from '@/pages/HomePage';
import { DesignSystemShowcase } from '@/pages/DesignSystemShowcase';
import { CatalogPage } from '@/pages/store/CatalogPage';
import { ProductDetailPage } from '@/pages/store/ProductDetailPage';
import { AdminDashboard } from '@/pages/AdminDashboard';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminCustomizationPage } from '@/pages/admin/AdminCustomizationPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

const UpcomingPhaseView: React.FC<{ title: string; phase: string }> = ({ title, phase }) => (
  <div className="p-8 text-center bg-white rounded-3xl border border-flamingo-100 shadow-soft space-y-4 max-w-xl mx-auto my-12">
    <div className="inline-block p-4 rounded-full bg-flamingo-50 text-rose-accent">
      <span className="text-3xl">✨</span>
    </div>
    <h2 className="font-serif text-2xl font-bold text-boutique-text">{title}</h2>
    <p className="text-xs text-boutique-muted">
      This subsystem is scheduled for <strong>{phase}</strong>. Catalog, personalization, and store settings from Phases 1–2 are active.
    </p>
  </div>
);

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Storefront Customer Routes */}
      <Route path="/" element={<StoreLayout />}>
        <Route index element={<HomePage />} />
        <Route path="design-system" element={<DesignSystemShowcase />} />
        <Route path="shop" element={<CatalogPage />} />
        <Route path="categories" element={<CatalogPage />} />
        <Route path="category/:slug" element={<CatalogPage />} />
        <Route path="search" element={<CatalogPage />} />
        <Route path="product/:slug" element={<ProductDetailPage />} />
        <Route
          path="hamper-builder"
          element={<UpcomingPhaseView title="Full-Screen Interactive Hamper Builder" phase="Phase 3" />}
        />
        <Route
          path="checkout"
          element={<UpcomingPhaseView title="Manual UPI, Bank Transfer & COD Checkout" phase="Phase 4" />}
        />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Admin Authentication */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Protected Admin Dashboard Operations Routes */}
      <Route
        path="/admin"
        element={
          <AdminGuard>
            <AdminLayout />
          </AdminGuard>
        }
      >
        <Route index element={<AdminDashboard />} />
        <Route path="products" element={<AdminProductsPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="customizations" element={<AdminCustomizationPage />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route
          path="payments"
          element={<UpcomingPhaseView title="Manual Payment Verification Queue" phase="Phase 4" />}
        />
        <Route
          path="orders"
          element={<UpcomingPhaseView title="Order Management" phase="Phase 4" />}
        />
        <Route
          path="hampers"
          element={<UpcomingPhaseView title="Hamper Configurator & Packaging" phase="Phase 3" />}
        />
        <Route
          path="customers"
          element={<UpcomingPhaseView title="Customer Profiles & History" phase="Phase 4" />}
        />
      </Route>
    </Routes>
  );
};
