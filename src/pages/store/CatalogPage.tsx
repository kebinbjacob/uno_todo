import React, { useMemo, useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
  ArrowUpDown,
  PackageSearch,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ProductCard } from '@/components/store/ProductCard';
import { useCategories, useProducts, useBanners } from '@/hooks/useCatalog';
import { usePageSeo } from '@/hooks/usePageSeo';
import { SeoHead } from '@/components/seo/SeoHead';
import { JsonLd } from '@/components/seo/JsonLd';
import type { CatalogSortOption } from '@/types/catalog';

export const CatalogPage: React.FC = () => {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialQuery = searchParams.get('q') || '';
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [customizableOnly, setCustomizableOnly] = useState(false);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [maxPrice, setMaxPrice] = useState<number | undefined>(undefined);
  const [sort, setSort] = useState<CatalogSortOption>('featured');

  useEffect(() => {
    setSearchInput(searchParams.get('q') || '');
  }, [searchParams]);

  const activeCategorySlug = slug || 'all';
  const { data: categories = [] } = useCategories(false);
  const { data: banners = [] } = useBanners(false);
  const {
    data: products = [],
    isLoading,
  } = useProducts({
    categorySlug: activeCategorySlug,
    search: searchInput,
    customizableOnly,
    inStockOnly,
    maxPrice,
    sort,
  });

  const activeCategory = useMemo(
    () => categories.find((c) => c.slug === activeCategorySlug),
    [categories, activeCategorySlug]
  );

  usePageSeo({
    title: activeCategory
      ? `${activeCategory.name} | UNO TODO`
      : 'Shop All Boutique Creations | UNO TODO',
    description:
      activeCategory?.description ||
      'Explore personalized fashion, custom portraits, artisanal fragrances, crafts, and curated hampers at UNO TODO.',
    canonicalPath: activeCategory ? `/category/${activeCategory.slug}` : '/shop',
  });

  const handleCategoryChange = (nextSlug: string) => {
    const queryStr = searchInput.trim() ? `?q=${encodeURIComponent(searchInput.trim())}` : '';
    if (nextSlug === 'all') {
      navigate(`/shop${queryStr}`);
    } else {
      navigate(`/category/${nextSlug}${queryStr}`);
    }
  };

  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    if (val.trim()) {
      setSearchParams({ q: val.trim() }, { replace: true });
    } else {
      setSearchParams({}, { replace: true });
    }
  };

  const resetFilters = () => {
    setSearchInput('');
    setCustomizableOnly(false);
    setInStockOnly(false);
    setMaxPrice(undefined);
    setSort('featured');
    setSearchParams({}, { replace: true });
    if (slug) {
      navigate('/shop');
    }
  };

  const topBanner = banners[0];

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 space-y-8">
      <SeoHead
        title={
          activeCategory
            ? `${activeCategory.name} | UNO TODO`
            : 'Shop All Boutique Creations | UNO TODO'
        }
        description={
          activeCategory?.description ||
          'Explore personalized fashion, custom portraits, artisanal fragrances, crafts, and curated hampers at UNO TODO.'
        }
        path={activeCategory ? `/category/${activeCategory.slug}` : '/shop'}
      />
      {activeCategory && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              {
                '@type': 'ListItem',
                position: 1,
                name: 'Home',
                item: 'https://unotodo.in/',
              },
              {
                '@type': 'ListItem',
                position: 2,
                name: activeCategory.name,
                item: `https://unotodo.in/category/${activeCategory.slug}`,
              },
            ],
          }}
        />
      )}
      {/* Active Promotional Banner */}
      {topBanner && (
        <div className="rounded-3xl gradient-flamingo p-6 sm:p-8 text-white shadow-boutique flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1.5">
            {topBanner.badge_text && (
              <Badge variant="outline" className="border-white/50 text-white text-[10px]">
                {topBanner.badge_text}
              </Badge>
            )}
            <h2 className="font-serif text-xl sm:text-2xl font-bold">{topBanner.title}</h2>
            {topBanner.subtitle && (
              <p className="text-xs sm:text-sm text-white/90">{topBanner.subtitle}</p>
            )}
          </div>
          {topBanner.cta_link && (
            <Link to={topBanner.cta_link}>
              <Button variant="secondary" size="sm" className="bg-white text-rose-accent hover:bg-flamingo-50 shrink-0">
                {topBanner.cta_label || 'Explore'}
              </Button>
            </Link>
          )}
        </div>
      )}

      {/* Header & Breadcrumb */}
      <div className="space-y-3 border-b border-flamingo-100 pb-6">
        <div className="flex items-center gap-2 text-xs text-boutique-muted">
          <Link to="/" className="hover:text-rose-accent">Home</Link>
          <span>/</span>
          <Link to="/shop" className="hover:text-rose-accent">Shop</Link>
          {activeCategory && (
            <>
              <span>/</span>
              <span className="font-semibold text-rose-accent">{activeCategory.name}</span>
            </>
          )}
        </div>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold text-boutique-text">
              {activeCategory ? activeCategory.name : 'All Boutique Creations'}
            </h1>
            <p className="text-xs sm:text-sm text-boutique-muted mt-1 max-w-2xl">
              {activeCategory
                ? activeCategory.description
                : 'Explore personalized fashion, custom portraits, artisanal fragrances, crafts, and curated hampers.'}
            </p>
          </div>
          <span className="text-xs font-semibold text-rose-accent bg-flamingo-50 px-3 py-1.5 rounded-full border border-flamingo-200 w-fit">
            {products.length} {products.length === 1 ? 'Creation' : 'Creations'} Found
          </span>
        </div>
      </div>

      {/* Category Pills Ribbon */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
        <button
          type="button"
          onClick={() => handleCategoryChange('all')}
          className={`px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all ${
            activeCategorySlug === 'all'
              ? 'bg-rose-accent text-white shadow-sm'
              : 'bg-flamingo-50 text-boutique-muted hover:bg-flamingo-100 hover:text-rose-accent'
          }`}
        >
          All Categories
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => handleCategoryChange(cat.slug)}
            className={`px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-all ${
              activeCategorySlug === cat.slug
                ? 'bg-rose-accent text-white shadow-sm'
                : 'bg-flamingo-50 text-boutique-muted hover:bg-flamingo-100 hover:text-rose-accent'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <Card className="p-4 border-flamingo-100 bg-white">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search Input */}
          <div className="md:col-span-4 relative">
            <input
              type="text"
              aria-label="Search products"
              placeholder="Search products, SKU, or style..."
              value={searchInput}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full h-10 pl-9 pr-8 rounded-2xl border border-flamingo-200 bg-flamingo-50/40 text-xs text-boutique-text placeholder:text-boutique-light focus:bg-white focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-300"
            />
            <Search className="absolute left-3 top-3 h-4 w-4 text-boutique-light" />
            {searchInput && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="absolute right-2.5 top-2.5 text-boutique-muted hover:text-rose-accent"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="md:col-span-5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-boutique-muted mr-1">
              <SlidersHorizontal className="h-3.5 w-3.5" /> Filters:
            </span>

            <button
              type="button"
              onClick={() => setCustomizableOnly(!customizableOnly)}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                customizableOnly
                  ? 'bg-flamingo-100 border-rose-accent text-rose-accent'
                  : 'bg-white border-flamingo-200 text-boutique-muted hover:border-flamingo-400'
              }`}
            >
              <Sparkles className="h-3 w-3" />
              Customizable
            </button>

            <button
              type="button"
              onClick={() => setInStockOnly(!inStockOnly)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                inStockOnly
                  ? 'bg-flamingo-100 border-rose-accent text-rose-accent'
                  : 'bg-white border-flamingo-200 text-boutique-muted hover:border-flamingo-400'
              }`}
            >
              In Stock
            </button>

            <select
              aria-label="Maximum price filter"
              value={maxPrice ?? ''}
              onChange={(e) => setMaxPrice(e.target.value ? Number(e.target.value) : undefined)}
              className="h-8 px-2.5 rounded-xl border border-flamingo-200 bg-white text-xs text-boutique-text focus:outline-none focus:ring-2 focus:ring-flamingo-300"
            >
              <option value="">Any Price</option>
              <option value="1000">Under ₹1,000</option>
              <option value="2000">Under ₹2,000</option>
              <option value="3000">Under ₹3,000</option>
            </select>
          </div>

          {/* Sort Select */}
          <div className="md:col-span-3 flex items-center justify-end gap-2">
            <ArrowUpDown className="h-3.5 w-3.5 text-boutique-muted shrink-0" />
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => setSort(e.target.value as CatalogSortOption)}
              className="w-full md:w-auto h-9 px-3 rounded-xl border border-flamingo-200 bg-white text-xs font-semibold text-boutique-text focus:outline-none focus:ring-2 focus:ring-flamingo-300"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Product Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-96 rounded-3xl bg-flamingo-50 animate-pulse border border-flamingo-100"
            />
          ))}
        </div>
      ) : products.length === 0 ? (
        <Card className="p-12 text-center space-y-4 border-flamingo-100">
          <div className="mx-auto h-16 w-16 rounded-full bg-flamingo-50 flex items-center justify-center text-rose-accent">
            <PackageSearch className="h-8 w-8" />
          </div>
          <div className="space-y-1">
            <h2 className="font-serif text-xl font-bold text-boutique-text">
              No matching creations found
            </h2>
            <p className="text-xs text-boutique-muted max-w-md mx-auto">
              Try clearing a filter or exploring another collection. Looking for something bespoke? Our WhatsApp concierge can craft it for you.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={resetFilters}>
            Reset All Filters
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
};
