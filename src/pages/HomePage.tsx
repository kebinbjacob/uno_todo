import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Gift,
  Heart,
  Palette,
  ShieldCheck,
  Truck,
  ArrowRight,
  Flame,
  Droplet,
  Scissors,
  Printer,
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
import { useCategories, useProducts, useBanners } from '@/hooks/useCatalog';

export const HomePage: React.FC = () => {
  const [selectedCategoryTab, setSelectedCategoryTab] = useState<string>('all');
  const { data: categories = [] } = useCategories(false);
  const { data: allProducts = [] } = useProducts({ sort: 'featured' }, false);
  const { data: banners = [] } = useBanners(false);

  const featuredProducts = allProducts.slice(0, 8);
  const activeBanner = banners[0];

  const filteredCategories = categories.filter((cat) => {
    if (selectedCategoryTab === 'all') return true;
    if (selectedCategoryTab === 'apparel') {
      return cat.slug.includes('cloth') || cat.slug.includes('printed') || cat.slug.includes('embroidery');
    }
    if (selectedCategoryTab === 'art') {
      return cat.slug.includes('portrait') || cat.slug.includes('mural') || cat.slug.includes('frame');
    }
    if (selectedCategoryTab === 'fragrance') {
      return cat.slug.includes('perfume') || cat.slug.includes('attar') || cat.slug.includes('candle');
    }
    if (selectedCategoryTab === 'gifts') {
      return cat.slug.includes('hamper') || cat.slug.includes('gift') || cat.slug.includes('craft');
    }
    return true;
  });

  return (
    <div className="space-y-16 sm:space-y-24 pb-24 overflow-hidden">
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

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-boutique-text leading-[1.12]">
                Everything You Love, <br />
                <span className="text-transparent bg-clip-text gradient-flamingo">
                  All in One Place!
                </span>
              </h1>

              <p className="text-sm sm:text-base text-boutique-muted leading-relaxed max-w-xl mx-auto lg:mx-0">
                A premier boutique destination for handcrafted fashion, customized portraits,
                pure botanical fragrances, and bespoke gift hampers designed especially for your loved ones.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-2">
                <a href="#hamper-builder">
                  <Button variant="luxury" size="lg" className="gap-2.5 text-sm font-semibold shadow-boutique">
                    <Gift className="h-4 w-4" />
                    Build Your Own Hamper
                  </Button>
                </a>
                <Link to="/shop">
                  <Button variant="outline" size="lg" className="text-sm font-semibold">
                    Explore Full Catalog
                  </Button>
                </Link>
              </div>

              {/* Trust & Craft Indicators */}
              <div className="pt-6 grid grid-cols-3 gap-3 sm:gap-6 border-t border-flamingo-100 max-w-lg mx-auto lg:mx-0 text-left">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-1 text-rose-accent font-serif font-bold text-lg">
                    <span>100%</span>
                  </div>
                  <p className="text-[11px] text-boutique-muted font-medium">Bespoke Artisan Finish</p>
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-1 text-rose-accent font-serif font-bold text-lg">
                    <span>{categories.length}</span>
                  </div>
                  <p className="text-[11px] text-boutique-muted font-medium">Boutique Categories</p>
                </div>

                <div className="space-y-0.5">
                  <div className="flex items-center gap-1 text-rose-accent font-serif font-bold text-lg">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Verified</span>
                  </div>
                  <p className="text-[11px] text-boutique-muted font-medium">Manual Payment Check</p>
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
                    <p className="text-[10px] text-rose-accent">Custom Craftsmanship</p>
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
                      Flamingo Collection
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

      {/* Dynamic Promotional Banner */}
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

      {/* 2. Flagship Boutique Products Showcase */}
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
            View All Creations & Search
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {featuredProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </section>

      {/* 3. Interactive "Build Your Own Hamper" Experience */}
      <section id="hamper-builder" className="container mx-auto px-4 scroll-mt-24">
        <HamperPreviewWidget />
      </section>

      {/* 4. Dynamic Categories Showcase */}
      <section className="container mx-auto px-4">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
          <Badge variant="default">Dynamic Brand Catalog</Badge>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-boutique-text">
            Explore Our {categories.length} Collections
          </h2>
          <p className="text-xs sm:text-sm text-boutique-muted">
            Carefully categorized for seamless gifting, fashion styling, and home aesthetics.
          </p>

          <div className="flex flex-wrap justify-center gap-2 pt-4">
            {[
              { id: 'all', label: `All Collections (${categories.length})` },
              { id: 'apparel', label: 'Clothing & Embroidery' },
              { id: 'art', label: 'Portraits & Wall Art' },
              { id: 'fragrance', label: 'Perfumes & Candles' },
              { id: 'gifts', label: 'Hampers & Crafts' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSelectedCategoryTab(tab.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  selectedCategoryTab === tab.id
                    ? 'bg-rose-accent text-white shadow-soft'
                    : 'bg-flamingo-50 text-boutique-muted hover:bg-flamingo-100 hover:text-rose-accent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 sm:gap-6">
          {filteredCategories.map((category) => (
            <Link
              key={category.id}
              to={`/category/${category.slug}`}
              className="group"
            >
              <Card boutiqueHover className="h-full flex flex-col justify-between p-5 border-flamingo-100 hover:border-flamingo-300 transition-all">
                <div className="space-y-3">
                  <div className="h-11 w-11 rounded-2xl bg-flamingo-50 flex items-center justify-center text-rose-accent group-hover:bg-flamingo-400 group-hover:text-white transition-colors">
                    {category.slug.includes('cloth') ? (
                      <Scissors className="h-5 w-5" />
                    ) : category.slug.includes('printed') ? (
                      <Printer className="h-5 w-5" />
                    ) : category.slug.includes('portrait') || category.slug.includes('artwork') ? (
                      <Palette className="h-5 w-5" />
                    ) : category.slug.includes('perfume') || category.slug.includes('attar') ? (
                      <Droplet className="h-5 w-5" />
                    ) : category.slug.includes('candle') ? (
                      <Flame className="h-5 w-5" />
                    ) : (
                      <Gift className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-serif text-sm sm:text-base font-semibold text-boutique-text group-hover:text-rose-accent transition-colors leading-snug">
                      {category.name}
                    </h3>
                    <p className="text-[11px] text-boutique-muted line-clamp-2 mt-1 leading-relaxed">
                      {category.description}
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex items-center text-xs font-semibold text-rose-accent group-hover:translate-x-1 transition-transform">
                  <span>Explore Collection</span>
                  <ArrowRight className="h-3 w-3 ml-1" />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Gifting Concierge & WhatsApp Assistance Banner */}
      <section className="container mx-auto px-4">
        <div className="rounded-3xl border border-flamingo-200 bg-gradient-to-r from-flamingo-50 via-white to-flamingo-100/50 p-8 sm:p-12 shadow-soft">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-8 space-y-4">
              <Badge variant="accent" className="gap-1.5">
                <MessageCircle className="h-3.5 w-3.5" />
                Dedicated Gifting Concierge
              </Badge>
              <h2 className="font-serif text-2xl sm:text-3xl lg:text-4xl font-bold text-boutique-text">
                Need Help Crafting a One-of-a-Kind Gift?
              </h2>
              <p className="text-xs sm:text-sm text-boutique-muted leading-relaxed max-w-2xl">
                Whether you need a custom commissioned portrait, wedding hampers,
                engraved favors, or specialized sizing, our boutique stylist is ready to assist you.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href={`https://wa.me/?text=${encodeURIComponent('Hello UNO TODO, I would like to inquire about a custom personalized gift!')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button variant="luxury" size="lg" className="gap-2 font-semibold text-sm">
                    <MessageCircle className="h-4 w-4" />
                    Chat with Stylist on WhatsApp
                  </Button>
                </a>
                <a href={`mailto:${BRAND_IDENTITY.email}`}>
                  <Button variant="outline" size="lg" className="text-sm font-semibold">
                    Email: {BRAND_IDENTITY.email}
                  </Button>
                </a>
              </div>
            </div>

            <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-flamingo-200 shadow-sm space-y-3">
              <h4 className="font-serif font-bold text-base text-boutique-text">
                How Our Concierge Works
              </h4>
              <ul className="space-y-2.5 text-xs text-boutique-muted">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-rose-accent shrink-0 mt-0.5" />
                  <span>Share your budget, recipient preferences, and date.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-rose-accent shrink-0 mt-0.5" />
                  <span>Receive customized photo drafts & fragrance suggestions.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-4 w-4 text-rose-accent shrink-0 mt-0.5" />
                  <span>Manual payment verification before dispatch.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Brand Values & Guarantees */}
      <section className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <Card className="p-6 text-center space-y-2.5 border-flamingo-100">
            <div className="mx-auto h-12 w-12 rounded-full bg-flamingo-100 flex items-center justify-center text-rose-accent">
              <Heart className="h-6 w-6" />
            </div>
            <h3 className="font-serif text-base font-semibold text-boutique-text">
              For Your Loved Ones
            </h3>
            <p className="text-xs text-boutique-muted leading-relaxed">
              Every package is nestled with signature flamingo aesthetic, satin ribbon, and wax-sealed letters.
            </p>
          </Card>

          <Card className="p-6 text-center space-y-2.5 border-flamingo-100">
            <div className="mx-auto h-12 w-12 rounded-full bg-flamingo-100 flex items-center justify-center text-rose-accent">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="font-serif text-base font-semibold text-boutique-text">
              Manual Payment Security
            </h3>
            <p className="text-xs text-boutique-muted leading-relaxed">
              Manual UPI, Direct Bank Transfers, and COD confirmed directly with transparent human verification.
            </p>
          </Card>

          <Card className="p-6 text-center space-y-2.5 border-flamingo-100">
            <div className="mx-auto h-12 w-12 rounded-full bg-flamingo-100 flex items-center justify-center text-rose-accent">
              <Clock className="h-6 w-6" />
            </div>
            <h3 className="font-serif text-base font-semibold text-boutique-text">
              Artisan Craftsmanship
            </h3>
            <p className="text-xs text-boutique-muted leading-relaxed">
              Meticulously painted portraits, hand-poured pure soy candles, and hand-embroidered textiles.
            </p>
          </Card>

          <Card className="p-6 text-center space-y-2.5 border-flamingo-100">
            <div className="mx-auto h-12 w-12 rounded-full bg-flamingo-100 flex items-center justify-center text-rose-accent">
              <Truck className="h-6 w-6" />
            </div>
            <h3 className="font-serif text-base font-semibold text-boutique-text">
              Pan-India Safe Transit
            </h3>
            <p className="text-xs text-boutique-muted leading-relaxed">
              Triple-layer cushioned protective packaging for fragile frames, flacons, and delicate artwork.
            </p>
          </Card>
        </div>
      </section>
    </div>
  );
};
