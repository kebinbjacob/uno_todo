import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { getDevStore } from '@/lib/devDemoStore';
import type {
  CatalogCategory,
  CatalogFilters,
  CatalogProduct,
  CustomizationField,
  ProductVariant,
  PromotionalBanner,
  StoreSettings,
} from '@/types/catalog';

function mapDbProduct(row: Record<string, unknown>, categories: CatalogCategory[]): CatalogProduct {
  const matchedCat = categories.find((c) => c.id === row.category_id);
  return {
    id: String(row.id),
    category_id: String(row.category_id),
    category_name: matchedCat?.name,
    category_slug: matchedCat?.slug,
    name: String(row.name),
    slug: String(row.slug),
    description: String(row.description),
    base_price: Number(row.base_price),
    compare_at_price: row.compare_at_price ? Number(row.compare_at_price) : null,
    sku: String(row.sku || ''),
    stock_quantity: Number(row.stock_quantity || 0),
    low_stock_threshold: Number(row.low_stock_threshold ?? 5),
    images: Array.isArray(row.images) ? (row.images as string[]) : [],
    variants: Array.isArray(row.variants) ? (row.variants as ProductVariant[]) : [],
    badge: row.badge ? String(row.badge) : null,
    features: Array.isArray(row.features) ? (row.features as string[]) : [],
    is_active: Boolean(row.is_active),
    is_featured: Boolean(row.is_featured),
    is_customizable: Boolean(row.is_customizable),
    customization_fields: Array.isArray(row.customization_fields)
      ? (row.customization_fields as CustomizationField[])
      : [],
    is_hamper_eligible: Boolean(row.is_hamper_eligible),
    created_at: String(row.created_at || new Date().toISOString()),
  };
}

export const catalogService = {
  async getCategories(includeInactive = false): Promise<CatalogCategory[]> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      return store.categories
        .filter((c) => includeInactive || c.is_active)
        .sort((a, b) => a.display_order - b.display_order);
    }

    let query = supabase
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      description: row.description || '',
      icon_name: row.icon_name || 'Gift',
      image_url: row.image_url,
      display_order: row.display_order,
      is_featured: row.is_featured,
      is_active: row.is_active,
    }));
  },

  async getProducts(filters: CatalogFilters = {}, includeInactive = false): Promise<CatalogProduct[]> {
    const categories = await this.getCategories(true);
    let list: CatalogProduct[] = [];

    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      list = store.products
        .filter((p) => includeInactive || p.is_active)
        .map((p) => {
          const cat = categories.find((c) => c.id === p.category_id);
          return {
            ...p,
            category_name: cat?.name || p.category_name,
            category_slug: cat?.slug || p.category_slug,
          };
        });
    } else {
      let query = supabase.from('products').select('*');
      if (!includeInactive) {
        query = query.eq('is_active', true);
      }
      const { data, error } = await query;
      if (error) throw new Error(error.message);
      list = (data || []).map((row) => mapDbProduct(row as unknown as Record<string, unknown>, categories));
    }

    // Apply client/query filters cleanly
    if (filters.categorySlug && filters.categorySlug !== 'all') {
      list = list.filter((p) => p.category_slug === filters.categorySlug);
    }

    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.category_name && p.category_name.toLowerCase().includes(q)) ||
          p.sku.toLowerCase().includes(q)
      );
    }

    if (filters.customizableOnly) {
      list = list.filter((p) => p.is_customizable);
    }

    if (filters.inStockOnly) {
      list = list.filter((p) => p.stock_quantity > 0);
    }

    if (filters.hamperEligibleOnly) {
      list = list.filter((p) => p.is_hamper_eligible);
    }

    if (typeof filters.maxPrice === 'number' && filters.maxPrice > 0) {
      list = list.filter((p) => p.base_price <= filters.maxPrice!);
    }

    switch (filters.sort) {
      case 'price_asc':
        list.sort((a, b) => a.base_price - b.base_price);
        break;
      case 'price_desc':
        list.sort((a, b) => b.base_price - a.base_price);
        break;
      case 'newest':
        list.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        break;
      case 'featured':
      default:
        list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured));
        break;
    }

    return list;
  },

  async getProductBySlug(slug: string): Promise<CatalogProduct | null> {
    const all = await this.getProducts({}, false);
    return all.find((p) => p.slug === slug) || null;
  },

  async getBanners(includeInactive = false): Promise<PromotionalBanner[]> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      return store.banners
        .filter((b) => includeInactive || b.is_active)
        .sort((a, b) => a.display_order - b.display_order);
    }

    let query = supabase
      .from('promotional_banners')
      .select('*')
      .order('display_order', { ascending: true });
    if (!includeInactive) {
      query = query.eq('is_active', true);
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data || []).map((row) => ({
      id: row.id,
      title: row.title,
      subtitle: row.subtitle || '',
      cta_label: row.cta_label || 'Explore',
      cta_link: row.cta_link || '/shop',
      badge_text: row.badge_text || undefined,
      theme: row.theme,
      display_order: row.display_order,
      is_active: row.is_active,
    }));
  },

  async getStoreSettings(): Promise<StoreSettings> {
    if (!isSupabaseConfigured()) {
      return getDevStore().settings;
    }

    const { data, error } = await supabase
      .from('store_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return getDevStore().settings;
    }

    return {
      id: data.id,
      store_name: data.store_name,
      tagline: data.tagline,
      support_email: data.support_email,
      whatsapp_number: data.whatsapp_number,
      free_shipping_threshold: Number(data.free_shipping_threshold),
      standard_delivery_charge: Number(data.standard_delivery_charge),
      payment_methods: data.payment_methods as unknown as StoreSettings['payment_methods'],
    };
  },
};
