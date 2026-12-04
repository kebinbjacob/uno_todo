import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ShoppingBag,
  ArrowLeft,
  Check,
  ShieldCheck,
  Truck,
  MessageCircle,
  Plus,
  Minus,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ProductCard } from '@/components/store/ProductCard';
import { PersonalizationStudio } from '@/features/personalization/PersonalizationStudio';
import { useProductBySlug, useProducts } from '@/hooks/useCatalog';
import { usePageSeo } from '@/hooks/usePageSeo';
import { SeoHead } from '@/components/seo/SeoHead';
import { JsonLd } from '@/components/seo/JsonLd';
import { useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { useToast } from '@/components/ui/use-toast';
import { calculateProductUnitPrice } from '@/lib/pricing';
import { formatPrice } from '@/lib/utils';
import { BRAND_IDENTITY } from '@/types/brand';

export const ProductDetailPage: React.FC = () => {
  const { slug = '' } = useParams<{ slug: string }>();
  const { data: product, isLoading } = useProductBySlug(slug);
  const { data: relatedAll = [] } = useProducts(
    { categorySlug: product?.category_slug },
    false
  );

  usePageSeo({
    title: product ? `${product.name} | UNO TODO` : 'Product Details | UNO TODO',
    description:
      product?.description ||
      'Handcrafted personalized gifts, custom portraits, and boutique creations from UNO TODO.',
    canonicalPath: product ? `/product/${product.slug}` : undefined,
  });

  const addItem = useCartStore((s) => s.addItem);
  const setIsCartOpen = useUIStore((s) => s.setIsCartOpen);
  const { toast } = useToast();

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [selectedVariantId, setSelectedVariantId] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [customValues, setCustomValues] = useState<Record<string, string | boolean>>({});
  const [customErrors, setCustomErrors] = useState<Record<string, string>>({});
  const [uploadedPhotoPreview, setUploadedPhotoPreview] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (product) {
      setSelectedImageIdx(0);
      setSelectedVariantId(product.variants[0]?.id);
      setQuantity(1);
      setCustomValues({});
      setCustomErrors({});
      setUploadedPhotoPreview(undefined);
    }
  }, [product?.id]);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div className="aspect-square rounded-3xl bg-flamingo-50 animate-pulse" />
          <div className="space-y-4">
            <div className="h-8 w-2/3 rounded-xl bg-flamingo-50 animate-pulse" />
            <div className="h-24 rounded-xl bg-flamingo-50 animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold text-boutique-text">
          Creation Not Found
        </h1>
        <p className="text-xs sm:text-sm text-boutique-muted">
          This product may have been archived or moved to another boutique collection.
        </p>
        <Link to="/shop">
          <Button variant="default" className="gap-2">
            <ArrowLeft className="h-4 w-4" />
            Return to Catalog
          </Button>
        </Link>
      </div>
    );
  }

  const images = product.images.length > 0 ? product.images : [BRAND_IDENTITY.logoUrl];
  const activeImage = images[selectedImageIdx] || images[0];
  const selectedVariant = product.variants.find((v) => v.id === selectedVariantId);
  const isOutOfStock = product.stock_quantity <= 0;

  const priceBreakdown = calculateProductUnitPrice(
    product,
    selectedVariantId,
    customValues
  );

  const handleFieldChange = (key: string, val: string | boolean) => {
    setCustomValues((prev) => ({ ...prev, [key]: val }));
    setCustomErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleAddToBag = () => {
    if (isOutOfStock) return;

    // Validate required customization fields
    const nextErrors: Record<string, string> = {};
    for (const field of product.customization_fields) {
      if (field.is_required) {
        const val = customValues[field.field_key];
        const filled = typeof val === 'string' ? val.trim().length > 0 : Boolean(val);
        if (!filled) {
          nextErrors[field.field_key] = `${field.field_label} is required for this item.`;
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setCustomErrors(nextErrors);
      toast({
        title: 'Personalization Required',
        description: 'Please complete the required personalization fields before adding to bag.',
        variant: 'destructive',
      });
      return;
    }

    const summaryParts: string[] = [];
    for (const field of product.customization_fields) {
      const val = customValues[field.field_key];
      if (typeof val === 'string' && val.trim() && field.field_type !== 'image_upload') {
        summaryParts.push(`${field.field_label}: ${val.trim()}`);
      } else if (val === true) {
        summaryParts.push(field.field_label);
      }
    }

    const photoField = product.customization_fields.find(
      (f) => f.field_type === 'image_upload'
    );
    const uploadedPhotoPath =
      photoField && typeof customValues[photoField.field_key] === 'string'
        ? String(customValues[photoField.field_key])
        : undefined;

    const uniqueCartKey = `${product.id}-${selectedVariantId || 'std'}-${
      summaryParts.length > 0 || uploadedPhotoPath ? Date.now() : 'base'
    }`;

    addItem(
      {
        id: uniqueCartKey,
        productId: product.id,
        name: product.name,
        slug: product.slug,
        price: priceBreakdown.unitTotal,
        imageUrl: activeImage,
        variantId: selectedVariant?.id,
        selectedVariant: selectedVariant?.label,
        customization:
          summaryParts.length > 0 || uploadedPhotoPath
            ? {
                textEngraving: summaryParts.join(' | ') || undefined,
                uploadedPhotoPath,
                uploadedPhotoUrl: uploadedPhotoPreview,
                fields: customValues,
                customizationCharge: priceBreakdown.customizationCharge,
              }
            : undefined,
      },
      quantity
    );

    toast({
      title: 'Added to Shopping Bag',
      description: `${quantity} × ${product.name} added to your bag.`,
      variant: 'flamingo',
    });
    setIsCartOpen(true);
  };

  const relatedProducts = relatedAll.filter((p) => p.id !== product.id).slice(0, 4);

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 space-y-16">
      <SeoHead
        title={`${product.name} | UNO TODO`}
        description={product.short_description || product.description || `Shop ${product.name} handcrafted at UNO TODO.`}
        path={`/product/${product.slug}`}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.name,
          description: product.short_description || product.description || product.name,
          image: images,
          brand: {
            '@type': 'Brand',
            name: 'UNO TODO',
          },
          offers: {
            '@type': 'Offer',
            priceCurrency: 'INR',
            price: priceBreakdown.unitTotal,
            availability: isOutOfStock
              ? 'https://schema.org/OutOfStock'
              : 'https://schema.org/InStock',
            url: `https://unotodo.in/product/${product.slug}`,
          },
        }}
      />
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-xs text-boutique-muted">
        <Link to="/" className="hover:text-rose-accent">Home</Link>
        <span>/</span>
        <Link
          to={`/category/${product.category_slug || 'all'}`}
          className="hover:text-rose-accent"
        >
          {product.category_name || 'Shop'}
        </Link>
        <span>/</span>
        <span className="font-semibold text-boutique-text truncate">{product.name}</span>
      </nav>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="aspect-[4/5] rounded-3xl overflow-hidden border border-flamingo-100 bg-flamingo-50/40 shadow-boutique relative">
            <img
              src={activeImage}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            {product.badge && (
              <Badge variant="primary" className="absolute top-4 left-4">
                {product.badge}
              </Badge>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-3 overflow-x-auto pb-1">
              {images.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setSelectedImageIdx(idx)}
                  className={`h-20 w-20 rounded-2xl overflow-hidden border-2 shrink-0 transition-all ${
                    selectedImageIdx === idx
                      ? 'border-rose-accent shadow-sm'
                      : 'border-flamingo-100 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={imgUrl}
                    alt={`${product.name} preview ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right Details & Personalization */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2 border-b border-flamingo-100 pb-5">
            <div className="flex flex-wrap items-center gap-2">
              {product.category_name && (
                <Badge variant="default">{product.category_name}</Badge>
              )}
              {product.sku && (
                <span className="text-[11px] font-mono text-boutique-light">
                  SKU: {product.sku}
                </span>
              )}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-boutique-text">
              {product.name}
            </h1>

            <div className="flex items-baseline gap-3 pt-1">
              <span className="font-serif text-3xl font-bold text-rose-accent">
                {formatPrice(priceBreakdown.unitTotal)}
              </span>
              {product.compare_at_price && product.compare_at_price > priceBreakdown.basePrice && (
                <span className="text-base text-boutique-light line-through">
                  {formatPrice(product.compare_at_price)}
                </span>
              )}
              {priceBreakdown.customizationCharge > 0 && (
                <span className="text-xs font-semibold text-rose-accent bg-flamingo-50 px-2.5 py-0.5 rounded-full">
                  Includes +{formatPrice(priceBreakdown.customizationCharge)} customization
                </span>
              )}
            </div>

            <p className="text-sm text-boutique-muted leading-relaxed pt-2">
              {product.description}
            </p>
          </div>

          {/* Stock Indicator */}
          <div className="flex items-center gap-2 text-xs font-semibold">
            {isOutOfStock ? (
              <Badge variant="outline" className="border-rose-300 text-rose-accent">
                Out of Stock — Check Back Soon
              </Badge>
            ) : product.stock_quantity <= product.low_stock_threshold ? (
              <Badge variant="gold">
                Low Stock: Only {product.stock_quantity} remaining
              </Badge>
            ) : (
              <Badge variant="success">
                In Stock ({product.stock_quantity} available)
              </Badge>
            )}
          </div>

          {/* Variant Selector */}
          {product.variants.length > 0 && (
            <div className="space-y-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-boutique-text block">
                Select Option / Size
              </span>
              <div className="flex flex-wrap gap-2.5">
                {product.variants.map((variant) => {
                  const isActive = variant.id === selectedVariantId;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`px-4 py-2 rounded-2xl border text-xs font-semibold transition-all ${
                        isActive
                          ? 'border-rose-accent bg-flamingo-100 text-rose-accent shadow-sm'
                          : 'border-flamingo-200 bg-white text-boutique-text hover:border-flamingo-400'
                      }`}
                    >
                      {variant.label}
                      {variant.price_delta !== 0 && (
                        <span className="ml-1.5 opacity-80">
                          ({variant.price_delta > 0 ? '+' : ''}
                          {formatPrice(variant.price_delta)})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Dynamic Personalization Studio */}
          {product.is_customizable && product.customization_fields.length > 0 && (
            <PersonalizationStudio
              fields={product.customization_fields}
              values={customValues}
              errors={customErrors}
              onChange={handleFieldChange}
              onPhotoUploaded={(_key, _path, preview) =>
                setUploadedPhotoPreview(preview)
              }
            />
          )}

          {/* Quantity & Add to Bag */}
          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <div className="flex items-center justify-between sm:justify-center rounded-2xl border border-flamingo-200 bg-flamingo-50/50 px-3 h-12">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="p-2 text-boutique-muted hover:text-rose-accent"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="px-4 text-sm font-bold text-boutique-text">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() =>
                  setQuantity((q) =>
                    Math.min(Math.max(1, product.stock_quantity), q + 1)
                  )
                }
                className="p-2 text-boutique-muted hover:text-rose-accent"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <Button
              variant="luxury"
              size="lg"
              disabled={isOutOfStock}
              onClick={handleAddToBag}
              className="flex-1 gap-2 text-sm font-semibold h-12"
            >
              {product.is_customizable ? (
                <Sparkles className="h-4 w-4" />
              ) : (
                <ShoppingBag className="h-4 w-4" />
              )}
              {isOutOfStock
                ? 'Out of Stock'
                : `Add to Bag — ${formatPrice(priceBreakdown.unitTotal * quantity)}`}
            </Button>
          </div>

          {/* Product Highlights */}
          {product.features.length > 0 && (
            <Card className="p-5 border-flamingo-100 space-y-2.5">
              <h3 className="font-serif text-sm font-bold text-boutique-text">
                Artisan Specifications
              </h3>
              <ul className="space-y-2">
                {product.features.map((feat) => (
                  <li
                    key={feat}
                    className="flex items-center gap-2 text-xs text-boutique-muted"
                  >
                    <Check className="h-3.5 w-3.5 text-rose-accent shrink-0" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* Guarantees & Concierge Link */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-flamingo-50/50 border border-flamingo-100 text-boutique-muted">
              <ShieldCheck className="h-4 w-4 text-rose-accent shrink-0" />
              <span>Manual UPI, Bank Transfer & COD Supported</span>
            </div>
            <div className="flex items-center gap-2.5 p-3 rounded-2xl bg-flamingo-50/50 border border-flamingo-100 text-boutique-muted">
              <Truck className="h-4 w-4 text-rose-accent shrink-0" />
              <span>Free Shipping on Orders Above ₹999</span>
            </div>
          </div>

          <a
            href={`https://wa.me/918111912582?text=${encodeURIComponent(
              `Hello UNO TODO, I have a question about "${product.name}" (SKU: ${product.sku}).`
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <MessageCircle className="h-4 w-4" />
            Ask our boutique stylist about this piece on WhatsApp
          </a>
        </div>
      </div>

      {/* Related Creations */}
      {relatedProducts.length > 0 && (
        <section className="space-y-6 pt-8 border-t border-flamingo-100">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-boutique-text">
              More in {product.category_name}
            </h2>
            <Link
              to={`/category/${product.category_slug}`}
              className="text-xs font-semibold text-rose-accent hover:underline"
            >
              View All &rarr;
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
