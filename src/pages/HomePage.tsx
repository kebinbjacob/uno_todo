import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Gift,
  Palette,
  ShieldCheck,
  Truck,
  ArrowRight,
  Droplet,
  Scissors,
  CheckCircle2,
  Clock,
  MessageCircle,
  Award,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BRAND_IDENTITY } from '@/types/brand';
import { ProductCard } from '@/components/store/ProductCard';
import { HamperPreviewWidget } from '@/components/store/HamperPreviewWidget';
import { FaqSection } from '@/components/store/FaqSection';
import { useCategories, useProducts, useBanners } from '@/hooks/useCatalog';
import { usePageSeo } from '@/hooks/usePageSeo';
import { SeoHead } from '@/components/seo/SeoHead';
import { JsonLd } from '@/components/seo/JsonLd';

const CATEGORY_PILLARS = [
  {
    title: 'Clothing & Embroidery',
    headline: 'Wearable Stories & Stitched Details',
    description:
      'Custom-printed tees, everyday essentials for men, women, and kids, and intricate embroidery made to stand out.',
    cta: 'Explore Apparel & Embroidery',
    to: '/category/embroidery-collections',
    icon: Scissors,
  },
  {
    title: 'Portraits & Wall Art',
    headline: 'Art That Holds a Memory',
    description:
      'Custom portraits, mini keepsakes, mural pieces, and personalized frames—with draft approval so your likeness feels just right.',
    cta: 'Commission a Portrait',
    to: '/category/customized-portraits',
    icon: Palette,
  },
  {
    title: 'Perfumes, Attars & Soy Candles',
    headline: 'Mood, Memory & Warmth in Every Note',
    description:
      'Rich attars, signature perfumes, and clean-burning soy wax candles designed for calm evenings and thoughtful gifting.',
    cta: 'Shop Scents & Candles',
    to: '/category/perfumes',
    icon: Droplet,
  },
  {
    title: 'Hampers & Pipeline Crafts',
    headline: 'Curated Gift Boxes & Bold Industrial Decor',
    description:
      'Ready-to-gift hampers alongside rustic pipeline crafts for spaces that crave character.',
    cta: 'Browse Hampers & Decor',
    to: '/category/gifts-and-hampers',
    icon: Gift,
  },
];

export const HomePage: React.FC = () => {
  usePageSeo({
    title: 'UNO TODO | Handcrafted Gifts, Custom Portraits & Boutique Hampers',
    description:
      'Gifts that feel made for them—not pulled off a shelf. Shop custom portraits, embroidered apparel, wax-sealed hampers, attars, perfumes, and soy candles.',
    canonicalPath: '/',
  });
  const { data: categories = [] } = useCategories(false);
  const { data: allProducts = [] } = useProducts({ sort: 'featured' }, false);
  const { data: banners = [] } = useBanners(false);

  const featuredProducts = allProducts.slice(0, 8);
  const activeBanner = banners[0];

  return (
    <div className="space-y-16 sm:space-y-24 pb-24 overflow-hidden">
      <SeoHead
        title="UNO TODO | Handcrafted Gifts, Custom Portraits & Boutique Hampers"
        description="Gifts that feel made for them—not pulled off a shelf. Shop custom portraits, embroidered apparel, wax-sealed hampers, attars, perfumes, and soy candles."
        path="/"
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'UNO TODO',
          url: 'https://unotodo.in',
          logo: 'https://unotodo.in/assets/uno_todo_logo.jpg',
          email: 'unotodoonline@gmail.com',
          foundingDate: '2026',
          sameAs: ['https://www.instagram.com/uno_todo_/'],
        }}
      />
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-flamingo-50/70 via-white to-white pt-10 pb-16 sm:pt-16 sm:pb-24">
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-gradient-to-r from-flamingo-200/30 to-rose-200/20 rounded-full blur-3xl -z-10 pointer-events-none" />

        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Copy */}
            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-flamingo-200/80 shadow-soft text-rose-accent text-xs font-semibold tracking-wide">
                <Sparkles className="h-3.5 w-3.5 text-rose-accent" />
                <span>{BRAND_IDENTITY.secondaryTagline} • Estd {BRAND_IDENTITY.estd}</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-[3.25rem] font-bold tracking-tight text-boutique-text leading-[1.15]">
                Gifts That Feel Made for Them—
                <span className="bg-gradient-to-r from-flamingo-400 via-flamingo-500 to-rose-accent bg-clip-text text-transparent block mt-1">
                  Not Pulled Off a Shelf.
                </span>
              </h1>

              <p className="text-sm sm:text-base text-boutique-muted leading-relaxed max-w-xl mx-auto lg:mx-0">
                From hand-drawn portraits and custom embroidery to wax-sealed hampers and
                small-batch fragrances—crafted in India and tailored before we ship.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                <Link to="/hamper-builder">
                  <Button variant="luxury" size="lg" className="gap-2.5 text-sm font-semibold shadow-boutique">
                    <Gift className="h-4 w-4" />
                    Build Your Custom Hamper
                  </Button>
                </Link>
                <a
                  href={`https://wa.me/918111912582?text=${encodeURIComponent(
                    'Hello UNO TODO, I would like to chat with a gift stylist!'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="outline" size="lg" className="gap-2 text-sm font-semibold">
                    <MessageCircle className="h-4 w-4" />
                    Chat With a Gift Stylist
                  </Button>
                </a>
              </div>

              {/* Trust & Craft Indicators */}
              <div className="pt-6 grid grid-cols-3 gap-3 sm:gap-6 border-t border-flamingo-100 max-w-lg mx-auto lg:mx-0 text-left">
                <div className="space-y-0.5">
                  <div className="font-serif font-bold text-lg text-rose-accent">100%</div>
                  <p className="text-[11px] text-boutique-muted font-medium">Human Quality Check</p>
                </div>

                <div className="space-y-0.5">
                  <div className="font-serif font-bold text-lg text-rose-accent">
                    {categories.length}
                  </div>
                  <p className="text-[11px] text-boutique-muted font-medium">Curated Categories</p>
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-1 text-rose-accent font-serif font-bold text-lg">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Verified</span>
                  </div>
                  <p className="text-[11px] text-boutique-muted font-medium">UPI, Bank, COD & WA</p>
                </div>
              </div>
            </div>

            {/* Right Brand Showcase Emblem */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-full max-w-md">
                <div className="absolute -top-3 -left-3 z-20 hidden sm:flex items-center gap-2 p-3 rounded-2xl bg-white/95 backdrop-blur-md border border-flamingo-200 shadow-boutique">
                  <div className="h-8 w-8 rounded-full bg-flamingo-100 flex items-center justify-center text-rose-accent">
                    <Award className="h-4 w-4" />
                  </div>
                  <div className="text-left">
                    <p className="text-xs font-bold text-boutique-text">Artisan Made</p>
                    <p className="text-[10px] text-rose-accent">Draft Preview Before Dispatch</p>
                  </div>
                </div>

                <div className="rounded-4xl border-2 border-flamingo-200/80 bg-white p-8 shadow-boutique text-center space-y-5 relative">
                  <div className="mx-auto w-44 h-44 sm:w-52 sm:h-52 rounded-full overflow-hidden border-4 border-flamingo-300 shadow-boutique p-1.5 bg-white">
                    <img
                      src={BRAND_IDENTITY.logoUrl}
                      alt="UNO TODO Official Brand Flamingo Logo"
                      className="w-full h-full object-cover rounded-full"
                    />
                  </div>

                  <div className="space-y-1">
                    <h2 className="font-serif text-3xl font-bold text-boutique-text">
                      UNO TODO
                    </h2>
                    <p className="text-xs font-bold text-rose-accent uppercase tracking-widest">
                      {BRAND_IDENTITY.tagline}
                    </p>
                    <p className="text-xs text-boutique-muted pt-1 italic font-serif">
                      &quot;For Your Loved Ones&quot;
                    </p>
                  </div>

                  <div className="pt-2 flex items-center justify-center gap-2">
                    <Badge variant="default" className="text-xs py-1">
                      Handcrafted Keepsakes
                    </Badge>
                    <Badge variant="gold" className="text-xs py-1">
                      Estd {BRAND_IDENTITY.estd}
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Dynamic Promotional Banner (only shown when configured in Admin) */}
      {activeBanner && (
        <section className="container mx-auto px-4">
          <div className="rounded-3xl gradient-flamingo p-6 sm:p-8 text-white shadow-boutique flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              {activeBanner.badge_text && (
                <Badge variant="outline" className="border-white/50 text-white text-[10px]">
                  {activeBanner.badge_text}
                </Badge>
              )}
              <h2 className="font-serif text-xl sm:text-2xl font-bold">{activeBanner.title}</h2>
              {activeBanner.subtitle && (
                <p className="text-xs sm:text-sm text-white/90">{activeBanner.subtitle}</p>
              )}
            </div>
            <Link to={activeBanner.cta_link || '/shop'}>
              <Button variant="secondary" size="sm" className="bg-white text-rose-accent hover:bg-flamingo-50 shrink-0">
                {activeBanner.cta_label || 'Explore Now'}
              </Button>
            </Link>
          </div>
        </section>
      )}

      {/* 2. Gifting Moods — 4 Category Pillars */}
      <section className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <Badge variant="default">Shop by Gifting Mood</Badge>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-boutique-text">
            Four Ways to Make Someone&apos;s Day
          </h2>
          <p className="text-xs sm:text-sm text-boutique-muted">
            Self-select by occasion—from wearable embroidered stories to hand-painted memories and small-batch scents.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CATEGORY_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <Card
                key={pillar.title}
                boutiqueHover
                className="p-6 sm:p-8 border-flamingo-100 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="h-11 w-11 rounded-2xl bg-flamingo-50 flex items-center justify-center text-rose-accent">
                      <Icon className="h-5 w-5" />
                    </div>
                    <span className="text-xs font-bold uppercase tracking-wider text-rose-accent">
                      {pillar.title}
                    </span>
                  </div>
                  <h3 className="font-serif text-2xl font-bold text-boutique-text">
                    {pillar.headline}
                  </h3>
                  <p className="text-xs sm:text-sm text-boutique-muted leading-relaxed">
                    {pillar.description}
                  </p>
                </div>

                <div>
                  <Link to={pillar.to}>
                    <Button variant="secondary" size="sm" className="gap-1.5 font-semibold">
                      {pillar.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 3. Flagship Boutique Products Showcase */}
      {featuredProducts.length > 0 && (
        <section id="featured-catalog" className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10 pb-4 border-b border-flamingo-100">
            <div>
              <Badge variant="primary" className="mb-2">
                Curated Creations
              </Badge>
              <h2 className="font-serif text-3xl sm:text-4xl font-bold text-boutique-text">
                Flagship Boutique Creations
              </h2>
              <p className="text-xs sm:text-sm text-boutique-muted mt-1">
                Hand-stitched apparel, fine custom portraits, botanical fragrances, and engraved keepsakes.
              </p>
            </div>

            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-accent hover:underline"
            >
              View All Creations &amp; Search
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Interactive "Build Your Own Hamper" Experience */}
      <section id="hamper-builder" className="container mx-auto px-4 scroll-mt-24">
        <HamperPreviewWidget />
      </section>

      {/* 5. Trust, Custom Approvals & Payment Clarity */}
      <section className="container mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 p-6 sm:p-8 border-flamingo-200 bg-flamingo-50/40 space-y-3">
            <div className="flex items-center gap-2 text-rose-accent">
              <ShieldCheck className="h-5 w-5" />
              <span className="text-xs font-bold uppercase tracking-wider">
                Human Quality Control
              </span>
            </div>
            <h3 className="font-serif text-2xl font-bold text-boutique-text">
              Personal Verification on Every Custom Order
            </h3>
            <p className="text-xs sm:text-sm text-boutique-muted leading-relaxed">
              No automated guesswork on custom orders. Our team confirms your personalization
              details, shares portrait previews where applicable, and verifies UPI, bank transfer,
              COD, or WhatsApp orders personally.
            </p>
          </Card>

          <Card className="lg:col-span-5 p-6 sm:p-8 border-flamingo-100 space-y-3 flex flex-col justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-rose-accent">
                <Clock className="h-5 w-5" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Fast-Track Ready-to-Ship
                </span>
              </div>
              <h3 className="font-serif text-xl font-bold text-boutique-text">
                Need Something Quickly?
              </h3>
              <p className="text-xs sm:text-sm text-boutique-muted leading-relaxed">
                Ready-to-ship favorites like candles, attars, and standard apparel ship directly
                without design back-and-forths.
              </p>
            </div>
            <div>
              <Link to="/shop">
                <Button variant="outline" size="sm" className="gap-1.5">
                  Shop Ready-to-Ship
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* 6. Closing Concierge Banner */}
      <section className="container mx-auto px-4">
        <div className="rounded-3xl border border-flamingo-200 bg-gradient-to-r from-flamingo-50 via-white to-flamingo-100/50 p-8 sm:p-12 shadow-soft">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <Badge variant="accent" className="gap-1.5">
                <MessageCircle className="h-3.5 w-3.5" />
                Dedicated Gifting Concierge
              </Badge>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-boutique-text">
                Need help picking the right gift on a budget?
              </h2>
              <p className="text-xs sm:text-sm text-boutique-muted leading-relaxed max-w-2xl">
                Message our stylist on WhatsApp—we&apos;ll put together options in minutes.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={`https://wa.me/918111912582?text=${encodeURIComponent(
                    'Hello UNO TODO, I need help picking a gift on a budget!'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="luxury" size="lg" className="gap-2 font-semibold text-sm">
                    <MessageCircle className="h-4 w-4" />
                    Message Our Stylist on WhatsApp
                  </Button>
                </a>
                <Link to="/contact">
                  <Button variant="outline" size="lg" className="text-sm font-semibold">
                    Order Help &amp; Contact
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-flamingo-200 shadow-sm space-y-3">
              <h4 className="font-serif font-bold text-base text-boutique-text">
                What Happens Next
              </h4>
              <ul className="space-y-2.5 text-xs text-boutique-muted">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-rose-accent shrink-0 mt-0.5" />
                  <span>Share your budget, occasion, and recipient&apos;s style.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-rose-accent shrink-0 mt-0.5" />
                  <span>Preview custom portraits or hamper pairings before dispatch.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Truck className="h-4 w-4 text-rose-accent shrink-0 mt-0.5" />
                  <span>Triple-layer cushioned pan-India delivery.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <FaqSection />
    </div>
  );
};
