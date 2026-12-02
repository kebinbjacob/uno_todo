import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Heart, Sparkles, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useCartStore } from '@/stores/cartStore';
import { useToast } from '@/components/ui/use-toast';
import { formatPrice } from '@/lib/utils';
import { BRAND_IDENTITY } from '@/types/brand';
import type { CatalogProduct } from '@/types/catalog';

interface ProductCardProps {
  product: CatalogProduct;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigate = useNavigate();
  const { addItem } = useCartStore();
  const { toast } = useToast();
  const [isFavorited, setIsFavorited] = useState(false);

  const primaryImage = product.images[0] || BRAND_IDENTITY.logoUrl;
  const isOutOfStock = product.stock_quantity <= 0;
  const isLowStock =
    !isOutOfStock && product.stock_quantity <= product.low_stock_threshold;

  const handleAction = () => {
    if (isOutOfStock) return;

    if (product.is_customizable || product.variants.length > 1) {
      navigate(`/product/${product.slug}`);
      return;
    }

    const defaultVariant = product.variants[0];
    const unitPrice = product.base_price + (defaultVariant?.price_delta || 0);

    addItem({
      id: `${product.id}-${defaultVariant?.id || 'std'}`,
      productId: product.id,
      name: product.name,
      slug: product.slug,
      price: unitPrice,
      imageUrl: primaryImage,
      variantId: defaultVariant?.id,
      selectedVariant: defaultVariant?.label,
    });

    toast({
      title: 'Added to Shopping Bag',
      description: `${product.name} has been added.`,
      variant: 'flamingo',
    });
  };

  return (
    <Card
      boutiqueHover
      className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-flamingo-100/80 bg-white shadow-soft transition-all duration-300"
    >
      {/* Product Image Link */}
      <Link
        to={`/product/${product.slug}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-flamingo-50/50 block"
      >
        <img
          src={primaryImage}
          alt={product.name}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          loading="lazy"
        />

        {/* Top Left Badge */}
        <div className="absolute left-3 top-3 flex flex-col gap-1.5">
          {product.badge && (
            <Badge
              variant="primary"
              className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-0.5 shadow-sm w-fit"
            >
              {product.badge}
            </Badge>
          )}
          {isOutOfStock && (
            <Badge
              variant="outline"
              className="bg-white/95 text-rose-accent border-rose-300 text-[10px] font-bold uppercase w-fit"
            >
              Out of Stock
            </Badge>
          )}
          {isLowStock && (
            <Badge
              variant="gold"
              className="text-[10px] font-bold w-fit"
            >
              Only {product.stock_quantity} left
            </Badge>
          )}
        </div>

        {/* Customization Pill */}
        {product.is_customizable && (
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/95 backdrop-blur-md text-[11px] font-semibold text-rose-accent shadow-sm border border-flamingo-200">
              <Sparkles className="h-3 w-3" />
              Personalization Available
            </span>
          </div>
        )}
      </Link>

      {/* Wishlist Button */}
      <button
        type="button"
        onClick={() => setIsFavorited(!isFavorited)}
        className="absolute right-3 top-3 h-8 w-8 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-boutique-muted hover:text-rose-accent transition-colors shadow-sm z-10"
        aria-label="Save to Wishlist"
      >
        <Heart className={`h-4 w-4 ${isFavorited ? 'fill-rose-accent text-rose-accent' : ''}`} />
      </button>

      {/* Content Body */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="space-y-1.5">
          {product.category_name && (
            <Link
              to={`/category/${product.category_slug || 'all'}`}
              className="text-[10px] font-bold uppercase tracking-widest text-rose-accent hover:underline block"
            >
              {product.category_name}
            </Link>
          )}

          <Link to={`/product/${product.slug}`}>
            <h3 className="font-serif text-base font-bold text-boutique-text line-clamp-1 group-hover:text-rose-accent transition-colors">
              {product.name}
            </h3>
          </Link>

          <p className="text-xs text-boutique-muted line-clamp-2 leading-relaxed">
            {product.description}
          </p>
        </div>

        <div className="pt-2 border-t border-flamingo-100/70 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-lg font-bold text-boutique-text">
                {formatPrice(product.base_price)}
              </span>
              {product.compare_at_price && product.compare_at_price > product.base_price && (
                <span className="text-xs text-boutique-light line-through">
                  {formatPrice(product.compare_at_price)}
                </span>
              )}
            </div>

            <span className="text-[10px] font-medium text-boutique-muted">
              {isOutOfStock ? 'Restocking' : `${product.stock_quantity} in stock`}
            </span>
          </div>

          <Button
            variant={product.is_customizable || product.variants.length > 1 ? 'secondary' : 'default'}
            size="sm"
            disabled={isOutOfStock}
            onClick={handleAction}
            className="w-full gap-2 text-xs font-semibold shadow-sm"
          >
            {isOutOfStock ? (
              'Currently Unavailable'
            ) : product.is_customizable || product.variants.length > 1 ? (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                {product.is_customizable ? 'Personalize & Order' : 'Select Options'}
                <ArrowRight className="h-3.5 w-3.5" />
              </>
            ) : (
              <>
                <ShoppingBag className="h-3.5 w-3.5" />
                Add to Bag
              </>
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
};
