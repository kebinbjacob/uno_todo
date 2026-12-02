import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BRAND_IDENTITY } from '@/types/brand';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-4 py-16 space-y-6">
      <div className="relative">
        <img
          src={BRAND_IDENTITY.logoUrl}
          alt="UNO TODO"
          className="h-24 w-24 rounded-full object-cover border-4 border-flamingo-200 shadow-boutique opacity-90"
        />
        <span className="absolute -bottom-2 -right-2 bg-rose-accent text-white p-1 rounded-full">
          <Heart className="h-4 w-4" />
        </span>
      </div>

      <div className="space-y-2 max-w-md">
        <h1 className="font-serif text-5xl font-bold text-rose-accent">404</h1>
        <h2 className="font-serif text-2xl font-semibold text-boutique-text">
          Page Not Found
        </h2>
        <p className="text-xs sm:text-sm text-boutique-muted">
          The boutique page or collection you are looking for might have been moved or is currently being handcrafted.
        </p>
      </div>

      <div className="pt-2">
        <Link to="/">
          <Button variant="luxury" size="lg" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Back to UNO TODO Home
          </Button>
        </Link>
      </div>
    </div>
  );
};
