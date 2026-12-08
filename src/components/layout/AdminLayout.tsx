import React, { useState, useEffect } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Layers,
  ShoppingBag,
  Gift,
  Users,
  Settings,
  ArrowLeft,
  Menu,
  X,
  CreditCard,
  Sliders,
  LogOut,
  BarChart3,
  Moon,
  Sun,
  MessageSquare,
  Sparkles,
} from 'lucide-react';
import { BRAND_IDENTITY } from '@/types/brand';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/toaster';
import { useAuthStore } from '@/stores/authStore';
import { AdminCopilotDrawer } from '@/components/admin/AdminCopilotDrawer';

export const AdminLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCopilotOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem('uno_todo_admin_dark_mode') === 'true';
  });
  const { user, signOut } = useAuthStore();

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('uno_todo_admin_dark_mode', String(next));
      }
      return next;
    });
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const navItems: Array<{
    label: string;
    path: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: string;
  }> = [
    { label: 'Overview', path: '/admin', icon: LayoutDashboard },
    { label: 'Manual Payments', path: '/admin/payments', icon: CreditCard },
    { label: 'Orders', path: '/admin/orders', icon: ShoppingBag },
    { label: 'Products & Inventory', path: '/admin/products', icon: Package },
    { label: 'Categories', path: '/admin/categories', icon: Layers },
    { label: 'Hamper Builder', path: '/admin/hampers', icon: Gift },
    { label: 'Customization Config', path: '/admin/customizations', icon: Sliders },
    { label: 'Customers', path: '/admin/customers', icon: Users },
    { label: 'Support Messages', path: '/admin/support', icon: MessageSquare },
    { label: 'Reports', path: '/admin/reports', icon: BarChart3 },
    { label: 'Store & Payments', path: '/admin/settings', icon: Settings },
  ];

  return (
    <div className={`min-h-screen bg-boutique-surface flex flex-col md:flex-row text-boutique-text ${isDarkMode ? 'admin-dark' : ''}`}>
      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-flamingo-100">
        <div className="flex items-center gap-2">
          <img
            src={BRAND_IDENTITY.logoUrl}
            alt="UNO TODO Logo"
            className="h-9 w-9 rounded-full object-cover border border-flamingo-300"
          />
          <span className="font-serif font-bold text-lg text-boutique-text">Admin Panel</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleDarkMode}
            className="p-2 text-boutique-muted hover:text-rose-accent"
            aria-label="Toggle Admin Dark Mode"
          >
            {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 text-boutique-muted hover:text-rose-accent"
            aria-label="Toggle Sidebar"
          >
            {isSidebarOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-flamingo-100 flex flex-col transition-transform duration-300 md:static md:translate-x-0 ${
          isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 border-b border-flamingo-100">
          <Link to="/" className="flex items-center gap-3">
            <img
              src={BRAND_IDENTITY.logoUrl}
              alt="UNO TODO Logo"
              className="h-11 w-11 rounded-full object-cover border-2 border-flamingo-300 shadow-sm"
            />
            <div>
              <h2 className="font-serif font-bold text-base text-boutique-text">
                UNO TODO
              </h2>
              <p className="text-[11px] font-semibold text-rose-accent uppercase tracking-wider">
                Admin Console
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setIsSidebarOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-flamingo-100 text-rose-accent shadow-sm'
                    : 'text-boutique-muted hover:bg-flamingo-50 hover:text-rose-accent'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${isActive ? 'text-rose-accent' : 'text-boutique-light'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <Badge variant="outline" className="text-[9px] py-0 px-1.5">
                    {item.badge}
                  </Badge>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-flamingo-100 space-y-2.5">
          {user && (
            <div className="p-3 rounded-2xl bg-flamingo-50/70 border border-flamingo-100 text-[11px] space-y-1">
              <p className="font-semibold text-boutique-text truncate">{user.fullName}</p>
              <p className="text-[10px] text-boutique-muted truncate">{user.email}</p>
              {user.isDevPreview && (
                <Badge variant="gold" className="text-[9px] py-0">
                  Dev Preview Session
                </Badge>
              )}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-boutique-muted hover:bg-flamingo-50 hover:text-rose-accent transition-colors border border-flamingo-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Storefront</span>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void handleSignOut()}
              className="text-xs text-rose-accent hover:bg-rose-50 px-2.5"
              title="Sign Out"
            >
              <LogOut className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Admin Content Canvas */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="hidden md:flex items-center justify-between px-8 py-4 bg-white border-b border-flamingo-100">
          <div>
            <h1 className="font-serif text-xl font-bold text-boutique-text">
              UNO TODO Administration
            </h1>
            <p className="text-xs text-boutique-muted">
              Fashion, Art, Lifestyle & Personalized Gifting Operations
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={toggleDarkMode}
              className="gap-1.5 text-xs"
              aria-label="Toggle Admin Dark Mode"
            >
              {isDarkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {isDarkMode ? 'Light Mode' : 'Dark Mode'}
            </Button>
            <Link to="/shop">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <ArrowLeft className="h-3.5 w-3.5" />
                Live Catalog
              </Button>
            </Link>
            <div className="flex items-center gap-2 pl-3 border-l border-flamingo-200">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-boutique-muted">
                Manual Payment Mode
              </span>
            </div>
          </div>
        </header>

        <main className="flex-1 p-6 sm:p-8 overflow-y-auto">
          <Outlet />
        </main>
        <Toaster />
      </div>

      {/* Floating AI Copilot Trigger */}
      <button
        type="button"
        onClick={() => setIsCopilotOpen(true)}
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full bg-rose-accent text-white shadow-lg hover:shadow-xl hover:scale-[1.02] transition-all text-xs font-semibold"
        title="Open AI Copilot (Ctrl+K)"
      >
        <Sparkles className="h-4 w-4" />
        <span>AI Copilot</span>
      </button>

      <AdminCopilotDrawer open={isCopilotOpen} onClose={() => setIsCopilotOpen(false)} />
    </div>
  );
};
