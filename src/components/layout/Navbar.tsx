import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Menu,
  Mail,
  Sparkles,
  MessageCircle,
  User,
} from 'lucide-react';
import { InstagramIcon } from '@/components/ui/icons';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useUIStore } from '@/stores/uiStore';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useCategories } from '@/hooks/useCatalog';
import { BRAND_IDENTITY } from '@/types/brand';

export const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const { toggleCart, isMobileMenuOpen, setIsMobileMenuOpen, searchQuery, setSearchQuery } =
    useUIStore();
  const totalCartItems = useCartStore((state) => state.getTotalItems());
  const user = useAuthStore((state) => state.user);
  const { data: categories = [] } = useCategories(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      navigate(`/search?q=${encodeURIComponent(q)}`);
    } else {
      navigate('/shop');
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-flamingo-100/80 shadow-sm">
      {/* Top Announcement Bar */}
      <div className="bg-gradient-to-r from-flamingo-400 via-rose-accent to-flamingo-500 text-white text-xs font-medium py-1.5 px-4 text-center">
        <div className="container mx-auto flex items-center justify-between">
          <span className="hidden sm:inline-flex items-center gap-1.5 opacity-90 text-[11px] tracking-wide">
            <Sparkles className="h-3 w-3" />
            FLAMINGO CONCIERGE: COMPLIMENTARY GIFT WRAPPING ON ORDERS OVER ₹999
          </span>
          <span className="mx-auto sm:mx-0 font-semibold tracking-wide text-xs">
            Estd {BRAND_IDENTITY.estd} • Free Pan-India Delivery Over ₹999
          </span>
          <div className="hidden sm:flex items-center gap-4 text-[11px] opacity-90">
            <a
              href={BRAND_IDENTITY.instagram}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:underline flex items-center gap-1"
            >
              <InstagramIcon className="h-3 w-3" /> Instagram
            </a>
            <a
              href={`mailto:${BRAND_IDENTITY.email}`}
              className="hover:underline flex items-center gap-1"
            >
              <Mail className="h-3 w-3" /> Email
            </a>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="container mx-auto px-4 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-3 md:gap-8">
          {/* Mobile Menu Trigger */}
          <div className="flex items-center lg:hidden">
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-boutique-text hover:bg-flamingo-50"
                  aria-label="Open Navigation Menu"
                >
                  <Menu className="h-6 w-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[310px] sm:w-[380px] p-0 overflow-y-auto">
                <SheetHeader className="p-6 pb-4 bg-flamingo-50/70 border-b border-flamingo-100">
                  <div className="flex items-center gap-3">
                    <img
                      src={BRAND_IDENTITY.logoUrl}
                      alt="UNO TODO Logo"
                      className="h-12 w-12 rounded-full object-cover border-2 border-flamingo-300 shadow-sm"
                    />
                    <div className="text-left">
                      <SheetTitle className="text-xl text-rose-accent">UNO TODO</SheetTitle>
                      <p className="text-xs text-boutique-muted">{BRAND_IDENTITY.secondaryTagline}</p>
                    </div>
                  </div>
                </SheetHeader>

                <div className="p-4 space-y-6">
                  <div>
                    <Link
                      to="/shop"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-3 py-2.5 mb-2 rounded-xl bg-rose-accent text-white text-sm font-semibold text-center"
                    >
                      Browse All Creations
                    </Link>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-rose-accent mb-2 px-2">
                      Shop Categories ({categories.length})
                    </h4>
                    <div className="space-y-1">
                      {categories.map((cat) => (
                        <Link
                          key={cat.id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setIsMobileMenuOpen(false)}
                          className="flex items-center justify-between px-3 py-2 text-sm font-medium text-boutique-text rounded-xl hover:bg-flamingo-50 hover:text-rose-accent transition-colors"
                        >
                          <span>{cat.name}</span>
                          {cat.is_featured && (
                            <Badge variant="outline" className="text-[10px] py-0">
                              Popular
                            </Badge>
                          )}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-flamingo-100 space-y-2">
                    <Link
                      to="/hamper-builder"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="flex items-center justify-between p-3 rounded-2xl bg-flamingo-100 text-rose-accent font-semibold text-sm"
                    >
                      <span>🎁 Build Your Own Hamper</span>
                      <Badge variant="accent" className="text-[10px]">Custom</Badge>
                    </Link>
                    <Link
                      to={user ? '/account' : '/login'}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-3 py-2 text-xs font-semibold text-boutique-text hover:text-rose-accent"
                    >
                      👤 {user ? `My Account (${user.fullName})` : 'Sign In / Register'}
                    </Link>
                    <Link
                      to="/track-order"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-3 py-2 text-xs text-boutique-muted hover:text-rose-accent"
                    >
                      📦 Track Order
                    </Link>
                    <Link
                      to="/contact"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block px-3 py-2 text-xs text-boutique-muted hover:text-rose-accent"
                    >
                      💬 Order Help &amp; Support
                    </Link>
                  </div>
                </div>
              </SheetContent>
            </Sheet>
          </div>

          {/* Brand Logo & Title */}
          <Link to="/" className="flex items-center gap-3.5 group">
            <div className="relative">
              <img
                src={BRAND_IDENTITY.logoUrl}
                alt="UNO TODO Brand Logo"
                className="h-12 w-12 sm:h-14 sm:w-14 rounded-full object-cover border-2 border-flamingo-300 shadow-boutique transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-accent text-[9px] text-white shadow-xs">
                ♥
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-boutique-text group-hover:text-rose-accent transition-colors">
                UNO TODO
              </span>
              <span className="text-[10px] sm:text-xs font-semibold tracking-wide text-rose-accent -mt-1 hidden xs:block">
                {BRAND_IDENTITY.tagline}
              </span>
            </div>
          </Link>

          {/* Search Bar - Desktop */}
          <form
            onSubmit={handleSearchSubmit}
            className="hidden md:flex flex-1 max-w-md mx-4 relative"
          >
            <input
              type="text"
              placeholder="Search personalized gifts, shirts, portraits, attars..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-10 pr-4 rounded-full border border-flamingo-200 bg-flamingo-50/40 text-xs sm:text-sm text-boutique-text placeholder:text-boutique-light focus:bg-white focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-300 transition-all shadow-2xs"
            />
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-boutique-light" />
          </form>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href={`https://wa.me/918111912582?text=${encodeURIComponent('Hello UNO TODO, I would like to inquire about a personalized order!')}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold hover:bg-emerald-100 transition-colors"
            >
              <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
              <span>WhatsApp</span>
            </a>

            <Link to="/shop" className="hidden lg:inline-flex">
              <Button variant="ghost" size="sm" className="text-xs text-boutique-text font-semibold hover:text-rose-accent">
                Shop
              </Button>
            </Link>

            <Link to="/track-order" className="hidden lg:inline-flex">
              <Button variant="ghost" size="sm" className="text-xs text-boutique-text font-semibold hover:text-rose-accent">
                Track Order
              </Button>
            </Link>

            <Link to="/contact" className="hidden lg:inline-flex">
              <Button variant="ghost" size="sm" className="text-xs text-boutique-text font-semibold hover:text-rose-accent">
                Support
              </Button>
            </Link>

            <Link to={user ? '/account' : '/login'} className="hidden sm:inline-flex">
              <Button variant="ghost" size="sm" className="gap-1.5 text-xs font-semibold text-boutique-text hover:text-rose-accent">
                <User className="h-3.5 w-3.5" />
                <span>{user ? 'Account' : 'Sign In'}</span>
              </Button>
            </Link>

            <Link to="/hamper-builder" className="hidden sm:inline-flex">
              <Button variant="secondary" size="sm" className="gap-1.5 text-xs font-semibold shadow-2xs">
                <span>🎁 Hamper Builder</span>
              </Button>
            </Link>

            <Button
              variant="default"
              size="sm"
              onClick={toggleCart}
              className="relative gap-2 px-3 sm:px-4 shadow-boutique font-semibold"
              aria-label="Shopping Cart"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Bag</span>
              {totalCartItems > 0 && (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-accent text-[11px] font-bold text-white shadow-sm">
                  {totalCartItems}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Search Bar - Mobile */}
        <form onSubmit={handleSearchSubmit} className="mt-3 md:hidden relative">
          <input
            type="text"
            placeholder="Search gifts, portraits, perfumes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-3 rounded-full border border-flamingo-200 bg-flamingo-50/50 text-xs text-boutique-text placeholder:text-boutique-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-flamingo-400"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-boutique-light" />
        </form>
      </div>

      {/* Categories Horizontal Ribbon */}
      {/* <nav className="border-t border-flamingo-100 bg-white hidden lg:block">
        <div className="container mx-auto px-4">
          <ul className="flex items-center justify-between overflow-x-auto py-2 text-xs font-medium text-boutique-muted no-scrollbar gap-6">
            {categories.slice(0, 8).map((cat) => (
              <li key={cat.id} className="shrink-0">
                <Link
                  to={`/category/${cat.slug}`}
                  className="hover:text-rose-accent transition-colors pb-1 hover:border-b-2 hover:border-rose-accent"
                >
                  {cat.name}
                </Link>
              </li>
            ))}
            <li className="shrink-0">
              <Link
                to="/shop"
                className="font-semibold text-rose-accent hover:underline flex items-center gap-1"
              >
                All {categories.length} Categories &rarr;
              </Link>
            </li>
          </ul>
        </div>
      </nav> */}
    </header>
  );
};
