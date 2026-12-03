import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Mail,
  ShieldCheck,
  Heart,
  QrCode,
  Building2,
  Truck,
  MessageCircle,
  ArrowRight,
  Sparkles,
  Check,
} from 'lucide-react';
import { InstagramIcon } from '@/components/ui/icons';
import { Button } from '@/components/ui/button';
import { BRAND_IDENTITY, INITIAL_CATEGORIES } from '@/types/brand';

export const Footer: React.FC = () => {
  const [emailInput, setEmailInput] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (emailInput.trim()) {
      setIsSubscribed(true);
      setEmailInput('');
    }
  };

  return (
    <footer className="border-t border-flamingo-100 bg-gradient-to-b from-white via-flamingo-50/40 to-flamingo-100/50 pt-16 pb-12 text-boutique-text">
      <div className="container mx-auto px-4 space-y-16">
        {/* Newsletter & Club Invite */}
        <div className="rounded-3xl border border-flamingo-200/80 bg-white p-8 sm:p-10 shadow-soft flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="space-y-2 text-center md:text-left max-w-lg">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-accent">
              <Sparkles className="h-3.5 w-3.5" />
              The Flamingo Circle
            </span>
            <h3 className="font-serif text-2xl sm:text-3xl font-bold text-boutique-text">
              Receive 10% Off Your First Personalized Gift
            </h3>
            <p className="text-xs text-boutique-muted leading-relaxed">
              Subscribe for private previews of seasonal capsule collections, limited-run attars,
              and bespoke gifting inspirations.
            </p>
          </div>

          <div className="w-full md:w-auto flex-1 max-w-md">
            {isSubscribed ? (
              <div className="p-4 rounded-2xl bg-flamingo-50 border border-flamingo-200 text-center space-y-1">
                <p className="font-serif font-bold text-sm text-rose-accent flex items-center justify-center gap-1.5">
                  <Check className="h-4 w-4" /> Welcome to The Flamingo Circle!
                </p>
                <p className="text-[11px] text-boutique-muted">
                  Check your inbox for your welcome gifting code.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  required
                  placeholder="Enter your email address..."
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="flex-1 h-11 px-4 rounded-2xl border border-flamingo-200 bg-flamingo-50/40 text-xs text-boutique-text placeholder:text-boutique-light focus:bg-white focus:outline-none focus:ring-2 focus:ring-flamingo-400 transition-all"
                />
                <Button
                  type="submit"
                  variant="luxury"
                  className="h-11 px-5 rounded-2xl text-xs font-semibold shrink-0 gap-1.5"
                >
                  Join Circle
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </form>
            )}
          </div>
        </div>

        {/* Main Columns Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={BRAND_IDENTITY.logoUrl}
                alt="UNO TODO Logo"
                className="h-14 w-14 rounded-full object-cover border-2 border-flamingo-300 shadow-boutique"
              />
              <div>
                <span className="font-serif text-2xl font-bold tracking-tight text-boutique-text">
                  UNO TODO
                </span>
                <p className="text-xs font-semibold text-rose-accent">
                  {BRAND_IDENTITY.tagline}
                </p>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-boutique-muted leading-relaxed max-w-sm">
              Founded in {BRAND_IDENTITY.estd}. Dedicated to crafting personalized fashion,
              fine portraits, fragrant perfumes, and bespoke gift hampers designed
              especially <em>{BRAND_IDENTITY.secondaryTagline}</em>.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={BRAND_IDENTITY.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-flamingo-200 text-xs font-semibold text-rose-accent hover:bg-flamingo-100 transition-colors shadow-sm"
              >
                <InstagramIcon className="h-4 w-4" />
                @uno_todo_
              </a>
              <a
                href={`mailto:${BRAND_IDENTITY.email}`}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-flamingo-200 text-xs font-semibold text-boutique-muted hover:text-rose-accent hover:bg-flamingo-100 transition-colors shadow-sm"
              >
                <Mail className="h-4 w-4" />
                {BRAND_IDENTITY.email}
              </a>
            </div>
          </div>

          {/* Quick Shop Links */}
          <div className="space-y-3">
            <h4 className="font-serif text-base font-semibold text-boutique-text">
              Apparel & Embroidery
            </h4>
            <ul className="space-y-2 text-xs text-boutique-muted">
              {INITIAL_CATEGORIES.slice(0, 5).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="hover:text-rose-accent transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to="/hamper-builder"
                  className="font-semibold text-rose-accent hover:underline flex items-center gap-1"
                >
                  🎁 Build Custom Hamper
                </Link>
              </li>
            </ul>
          </div>

          {/* Art & Fragrances */}
          <div className="space-y-3">
            <h4 className="font-serif text-base font-semibold text-boutique-text">
              Art, Decor & Scents
            </h4>
            <ul className="space-y-2 text-xs text-boutique-muted">
              {INITIAL_CATEGORIES.slice(5, 14).map((cat) => (
                <li key={cat.id}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="hover:text-rose-accent transition-colors"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Boutique Guarantee & Payment Badges */}
          <div className="space-y-3">
            <h4 className="font-serif text-base font-semibold text-boutique-text">
              Boutique Guarantees
            </h4>
            <ul className="space-y-2 text-xs text-boutique-muted">
              <li className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-rose-accent shrink-0" />
                <span>100% Hand-inspected Quality</span>
              </li>
              <li className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-rose-accent shrink-0" />
                <span>Safe Pan-India Delivery</span>
              </li>
              <li className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-rose-accent shrink-0" />
                <span>Complimentary Wax-Sealed Letters</span>
              </li>
            </ul>

            <div className="pt-3">
              <span className="text-[10px] font-bold text-boutique-text uppercase tracking-wider block mb-2">
                Verified Payment Modes
              </span>
              <div className="flex flex-wrap gap-1.5 text-[10px] text-boutique-muted">
                <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-flamingo-200 shadow-2xs">
                  <QrCode className="h-3 w-3 text-rose-accent" /> Manual UPI
                </span>
                <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-flamingo-200 shadow-2xs">
                  <Building2 className="h-3 w-3 text-rose-accent" /> Bank IMPS/NEFT
                </span>
                <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-flamingo-200 shadow-2xs">
                  <Truck className="h-3 w-3 text-rose-accent" /> Cash on Delivery
                </span>
                <span className="inline-flex items-center gap-1 bg-white px-2.5 py-1 rounded-lg border border-flamingo-200 shadow-2xs">
                  <MessageCircle className="h-3 w-3 text-rose-accent" /> WhatsApp Order
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-flamingo-200/80 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-boutique-muted">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
            <p>© {new Date().getFullYear()} UNO TODO. All rights reserved. Estd {BRAND_IDENTITY.estd}.</p>
            <span className="hidden sm:inline text-flamingo-300">|</span>
            <p>
              Developed by{' '}
              <a
                href="https://www.appmatixsolutions.com"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-rose-accent hover:underline"
              >
                Appmatix Solutions
              </a>
            </p>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/track-order" className="hover:text-rose-accent">
              Track Order
            </Link>
            <Link to="/contact" className="hover:text-rose-accent">
              Order Help
            </Link>
            <Link to="/admin" className="hover:text-rose-accent">
              Admin Portal
            </Link>
            <span className="text-rose-accent font-medium">
              Handcrafted with ♥ for your loved ones
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
