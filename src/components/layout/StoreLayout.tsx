import React from 'react';
import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { CartDrawer } from './CartDrawer';
import { Toaster } from '@/components/ui/toaster';

export const StoreLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-white text-boutique-text">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <CartDrawer />
      <Toaster />
      <Footer />
    </div>
  );
};
