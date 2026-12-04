import React from 'react';
import { Routes, Route } from 'react-router-dom';
import { StoreLayout } from '@/components/layout/StoreLayout';
import { AdminLayout } from '@/components/layout/AdminLayout';
import { AdminGuard } from '@/features/auth/AdminGuard';
import { HomePage } from '@/pages/HomePage';
import { DesignSystemShowcase } from '@/pages/DesignSystemShowcase';
import { CatalogPage } from '@/pages/store/CatalogPage';
import { ProductDetailPage } from '@/pages/store/ProductDetailPage';
import { HamperBuilderPage } from '@/pages/store/HamperBuilderPage';
import { CheckoutPage } from '@/pages/store/CheckoutPage';
import { CustomerAuthPage } from '@/pages/store/CustomerAuthPage';
import { CustomerAccountPage } from '@/pages/store/CustomerAccountPage';
import { OrderTrackingPage } from '@/pages/store/OrderTrackingPage';
import { ContactSupportPage } from '@/pages/store/ContactSupportPage';
import { AboutPage } from '@/pages/store/AboutPage';
import { AdminDashboard } from '@/pages/AdminDashboard';
import { AdminLoginPage } from '@/pages/admin/AdminLoginPage';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';
import { AdminProductsPage } from '@/pages/admin/AdminProductsPage';
import { AdminCustomizationPage } from '@/pages/admin/AdminCustomizationPage';
import { AdminSettingsPage } from '@/pages/admin/AdminSettingsPage';
import { AdminHampersPage } from '@/pages/admin/AdminHampersPage';
import { AdminPaymentsPage } from '@/pages/admin/AdminPaymentsPage';
import { AdminOrdersPage } from '@/pages/admin/AdminOrdersPage';
import { AdminCustomersPage } from '@/pages/admin/AdminCustomersPage';
import { AdminReportsPage } from '@/pages/admin/AdminReportsPage';
import { AdminSupportPage } from '@/pages/admin/AdminSupportPage';
import { NotFoundPage } from '@/pages/NotFoundPage';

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
        <Route path="checkout" element={<CheckoutPage />} />
        <Route path="login" element={<CustomerAuthPage initialMode="login" />} />
        <Route path="register" element={<CustomerAuthPage initialMode="register" />} />
        <Route path="account" element={<CustomerAccountPage />} />
        <Route path="track-order" element={<OrderTrackingPage />} />
        <Route path="contact" element={<ContactSupportPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Full-Screen Standalone Interactive Hamper Studio */}
      <Route path="/hamper-builder" element={<HamperBuilderPage />} />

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
        <Route path="payments" element={<AdminPaymentsPage />} />
        <Route path="orders" element={<AdminOrdersPage />} />
        <Route path="hampers" element={<AdminHampersPage />} />
        <Route path="customers" element={<AdminCustomersPage />} />
        <Route path="support" element={<AdminSupportPage />} />
        <Route path="reports" element={<AdminReportsPage />} />
      </Route>
    </Routes>
  );
};
