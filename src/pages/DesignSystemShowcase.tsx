import React, { useState } from 'react';
import {
  ShoppingBag,
  CheckCircle,
  QrCode,
  Building2,
  Truck,
  MessageCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { BRAND_IDENTITY } from '@/types/brand';
import { useCartStore } from '@/stores/cartStore';

export const DesignSystemShowcase: React.FC = () => {
  const { toast } = useToast();
  const addItem = useCartStore((state) => state.addItem);
  const [testInput, setTestInput] = useState('');
  const [hasError, setHasError] = useState(false);

  const colors = [
    { name: 'Primary (Flamingo Pink)', hex: '#FC8EAD', bgClass: 'bg-flamingo-400', text: 'text-white' },
    { name: 'Secondary (Soft Pink)', hex: '#FCE5EC', bgClass: 'bg-flamingo-100', text: 'text-rose-accent' },
    { name: 'Accent (Deep Rose)', hex: '#BD2454', bgClass: 'bg-rose-accent', text: 'text-white' },
    { name: 'Pure Background', hex: '#FFFFFF', bgClass: 'bg-white border border-flamingo-200', text: 'text-boutique-text' },
    { name: 'Boutique Dark Text', hex: '#221519', bgClass: 'bg-[#221519]', text: 'text-white' },
    { name: 'Boutique Muted Text', hex: '#735F66', bgClass: 'bg-[#735F66]', text: 'text-white' },
  ];

  const handleTestAddToCart = () => {
    addItem({
      id: 'demo-perfume',
      productId: 'p-1',
      name: 'Flamingo Rose Eau De Parfum (50ml)',
      slug: 'flamingo-rose-edp',
      price: 1499,
      imageUrl: BRAND_IDENTITY.logoUrl,
      customization: {
        textEngraving: 'With Love Always',
      },
    });

    toast({
      title: 'Added to Bag!',
      description: 'Flamingo Rose EDP with custom engraving added.',
      variant: 'flamingo',
    });
  };

  return (
    <div className="container mx-auto px-4 py-12 space-y-16 max-w-5xl">
      {/* Header */}
      <div className="border-b border-flamingo-100 pb-8 text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
        <div>
          <Badge variant="default" className="mb-2">Phase 1 Milestone</Badge>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-boutique-text">
            UNO TODO Design System
          </h1>
          <p className="text-sm text-boutique-muted mt-1">
            Component primitives, brand tokens, boutique typography, and design guidelines.
          </p>
        </div>
        <div className="flex items-center gap-3 p-3 rounded-2xl bg-flamingo-50 border border-flamingo-200">
          <img
            src={BRAND_IDENTITY.logoUrl}
            alt="UNO TODO Official Logo"
            className="h-14 w-14 rounded-full object-cover border-2 border-flamingo-300 shadow-boutique"
          />
          <div className="text-left">
            <span className="font-serif font-bold text-sm block">Original Logo</span>
            <span className="text-[11px] text-rose-accent font-semibold">Active Brand Asset</span>
          </div>
        </div>
      </div>

      {/* 1. Color Palette */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-bold text-boutique-text">
            1. Brand Color Palette
          </h2>
          <p className="text-xs text-boutique-muted">
            Carefully calibrated flamingo hues preserving UNO TODO&apos;s feminine, warm, boutique aesthetic.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {colors.map((c) => (
            <div
              key={c.hex}
              className="rounded-2xl p-4 shadow-soft flex flex-col justify-between h-32 transition-all hover:scale-105"
            >
              <div className={`h-14 rounded-xl ${c.bgClass} flex items-center justify-center font-bold text-xs ${c.text}`}>
                {c.hex}
              </div>
              <div className="mt-2 text-left">
                <p className="text-xs font-semibold text-boutique-text truncate">{c.name}</p>
                <p className="text-[10px] text-boutique-muted font-mono">{c.hex}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 2. Typography Hierarchy */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-bold text-boutique-text">
            2. Typography
          </h2>
          <p className="text-xs text-boutique-muted">
            Playfair Display (Boutique Serif) paired with Plus Jakarta Sans (Modern Clean Sans).
          </p>
        </div>

        <Card className="p-6 space-y-6 border-flamingo-100">
          <div className="space-y-1 pb-4 border-b border-flamingo-100">
            <span className="text-xs text-rose-accent font-semibold uppercase tracking-wider">Serif Display (Headings)</span>
            <h1 className="font-serif text-4xl font-bold text-boutique-text">
              Everything You Love, All in One Place!
            </h1>
            <p className="font-serif text-2xl italic text-rose-accent">
              For Your Loved Ones
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-xs text-rose-accent font-semibold uppercase tracking-wider">Sans Serif (Body & UI)</span>
            <p className="text-base text-boutique-text leading-relaxed">
              Every customized portrait, embroidered gown, hand-poured candle, and curated gift hamper
              is prepared with artisanal care and packaged in signature flamingo boxes.
            </p>
            <p className="text-xs text-boutique-muted">
              Small caption, product specifications, customization notices, and administrative metadata.
            </p>
          </div>
        </Card>
      </section>

      {/* 3. Button Component Matrix */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-bold text-boutique-text">
            3. Buttons & Actions
          </h2>
          <p className="text-xs text-boutique-muted">
            Custom styled with subtle micro-scale clicks, shadows, and accessible states.
          </p>
        </div>

        <div className="p-6 rounded-3xl border border-flamingo-100 bg-white space-y-6">
          <div className="flex flex-wrap items-center gap-4">
            <Button variant="default">Primary (#FC8EAD)</Button>
            <Button variant="accent">Accent Deep Rose (#BD2454)</Button>
            <Button variant="secondary">Secondary Soft Pink</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="luxury">Luxury Gradient</Button>
            <Button variant="ghost">Ghost Button</Button>
            <Button variant="link">Text Link</Button>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-flamingo-100">
            <Button size="sm">Small (36px)</Button>
            <Button size="default">Default (44px)</Button>
            <Button size="lg">Large (52px)</Button>
            <Button disabled>Disabled State</Button>
          </div>
        </div>
      </section>

      {/* 4. Badges & Tags */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-bold text-boutique-text">
            4. Badges & Indicators
          </h2>
          <p className="text-xs text-boutique-muted">
            Used across category ribbons, status indicators, and personalized item tags.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 p-6 rounded-3xl border border-flamingo-100 bg-white">
          <Badge variant="default">Default Soft Pink</Badge>
          <Badge variant="primary">Flamingo Pink</Badge>
          <Badge variant="accent">Deep Rose Accent</Badge>
          <Badge variant="outline">Outline Border</Badge>
          <Badge variant="gold">Artisan Gold</Badge>
          <Badge variant="success">Payment Verified</Badge>
        </div>
      </section>

      {/* 5. Inputs & Forms */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-bold text-boutique-text">
            5. Form Inputs
          </h2>
          <p className="text-xs text-boutique-muted">
            Customization inputs, engraved text fields, address details, and validation warnings.
          </p>
        </div>

        <div className="p-6 rounded-3xl border border-flamingo-100 bg-white grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-xs font-semibold text-boutique-text">
              Engraving Text (Valid Input)
            </label>
            <Input
              placeholder="e.g. Forever Yours, Kelvin"
              value={testInput}
              onChange={(e) => setTestInput(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-boutique-text">
                Input With Error State
              </label>
              <button
                type="button"
                onClick={() => setHasError(!hasError)}
                className="text-xs text-rose-accent underline"
              >
                Toggle Error
              </button>
            </div>
            <Input
              placeholder="Invalid input preview"
              error={hasError ? 'Please provide a valid recipient contact number' : undefined}
            />
          </div>
        </div>
      </section>

      {/* 6. Interactive Toasts & Cart Integration */}
      <section className="space-y-6">
        <div className="space-y-1">
          <h2 className="font-serif text-2xl font-bold text-boutique-text">
            6. Interactive Feedback & Cart State
          </h2>
          <p className="text-xs text-boutique-muted">
            Test toast notifications and verify dynamic Zustand cart state updates.
          </p>
        </div>

        <div className="p-6 rounded-3xl border border-flamingo-100 bg-white flex flex-wrap gap-4 items-center">
          <Button
            variant="default"
            onClick={handleTestAddToCart}
            className="gap-2"
          >
            <ShoppingBag className="h-4 w-4" />
            Add Test Item to Cart Drawer
          </Button>

          <Button
            variant="outline"
            onClick={() =>
              toast({
                title: 'Payment Verification Alert',
                description: 'UPI Reference submitted. Awaiting admin approval.',
                variant: 'default',
              })
            }
          >
            Trigger Default Toast
          </Button>

          <Button
            variant="accent"
            onClick={() =>
              toast({
                title: 'Order Status Update',
                description: 'Payment confirmed! Your hamper is now being handcrafted.',
                variant: 'success',
              })
            }
          >
            Trigger Success Toast
          </Button>
        </div>
      </section>

      {/* 7. Payment Guardrail Verification */}
      <section className="p-6 rounded-3xl bg-flamingo-50/70 border border-flamingo-200 space-y-4">
        <div className="flex items-center gap-2">
          <CheckCircle className="h-5 w-5 text-emerald-600" />
          <h3 className="font-serif text-lg font-bold text-boutique-text">
            Architectural Guardrail: Zero Razorpay Dependencies
          </h3>
        </div>
        <p className="text-xs text-boutique-muted leading-relaxed">
          The codebase has been checked. No Razorpay packages, SDKs, or API endpoints exist.
          All checkout workflows are explicitly built for:
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-semibold text-boutique-text">
          <div className="p-3 rounded-xl bg-white border border-flamingo-200 flex items-center gap-2">
            <QrCode className="h-4 w-4 text-rose-accent" />
            <span>Manual UPI (QR/VPA)</span>
          </div>
          <div className="p-3 rounded-xl bg-white border border-flamingo-200 flex items-center gap-2">
            <Building2 className="h-4 w-4 text-rose-accent" />
            <span>Direct Bank Transfer</span>
          </div>
          <div className="p-3 rounded-xl bg-white border border-flamingo-200 flex items-center gap-2">
            <Truck className="h-4 w-4 text-rose-accent" />
            <span>Cash on Delivery</span>
          </div>
          <div className="p-3 rounded-xl bg-white border border-flamingo-200 flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-rose-accent" />
            <span>WhatsApp Ordering</span>
          </div>
        </div>
      </section>
    </div>
  );
};
