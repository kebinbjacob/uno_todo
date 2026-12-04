import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, Heart, ShieldCheck, Truck } from 'lucide-react';
import { SeoHead } from '@/components/seo/SeoHead';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { BRAND_IDENTITY } from '@/types/brand';

export const AboutPage: React.FC = () => {
  return (
    <div className="container mx-auto px-4 py-12 sm:py-16 space-y-16 max-w-5xl">
      <SeoHead
        title="About UNO TODO | Handcrafted Gifts & Custom Studio in India"
        description="Learn about UNO TODO—our story, custom portrait and embroidery studio, small-batch fragrances, and wax-sealed gift hampers crafted in India."
        path="/about"
      />

      <section className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-flamingo-50 border border-flamingo-200/80 text-rose-accent text-xs font-semibold">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Estd {BRAND_IDENTITY.estd} • Crafted in India</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-5xl font-bold text-boutique-text">
          Gifts That Feel Made for Them
        </h1>
        <p className="text-boutique-muted max-w-2xl mx-auto text-sm sm:text-base leading-relaxed">
          UNO TODO is a boutique gifting studio in India dedicated to thoughtful, personalized
          creations—from hand-drawn custom portraits and embroidered apparel to small-batch
          attars, perfumes, soy candles, and wax-sealed hampers.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 space-y-3 border-flamingo-100">
          <Heart className="h-6 w-6 text-rose-accent" />
          <h2 className="font-serif text-xl font-semibold text-boutique-text">
            Made to Order
          </h2>
          <p className="text-sm text-boutique-muted leading-relaxed">
            Every custom portrait, monogrammed piece, and curated hamper is tailored to your
            specifications and previewed with you before dispatch.
          </p>
        </Card>

        <Card className="p-6 space-y-3 border-flamingo-100">
          <ShieldCheck className="h-6 w-6 text-rose-accent" />
          <h2 className="font-serif text-xl font-semibold text-boutique-text">
            Artisanal Quality
          </h2>
          <p className="text-sm text-boutique-muted leading-relaxed">
            We use clean-burning soy wax, skin-safe fragrance oils, and archival-grade materials
            so every gift looks and feels special.
          </p>
        </Card>

        <Card className="p-6 space-y-3 border-flamingo-100">
          <Truck className="h-6 w-6 text-rose-accent" />
          <h2 className="font-serif text-xl font-semibold text-boutique-text">
            Pan-India Delivery
          </h2>
          <p className="text-sm text-boutique-muted leading-relaxed">
            Carefully cushioned and wax-sealed packaging shipped across India with live order
            tracking from studio to doorstep.
          </p>
        </Card>
      </section>

      <section className="text-center space-y-4 pt-4">
        <Link to="/shop">
          <Button size="lg">Explore Our Creations</Button>
        </Link>
      </section>
    </div>
  );
};
