import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { getDevStore, saveDevStore } from '@/lib/devDemoStore';
import type {
  CatalogCategory,
  CatalogProduct,
  CustomizationTemplate,
  DiscountCode,
  PromotionalBanner,
  StoreSettings,
} from '@/types/catalog';
import type { Json } from '@/types/database';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const adminService = {
  // --- Categories CRUD ---
  async saveCategory(
    payload: Omit<CatalogCategory, 'id'> & { id?: string }
  ): Promise<CatalogCategory> {
    const cleanSlug = slugify(payload.slug || payload.name);

    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      if (payload.id) {
        const updated: CatalogCategory = { ...payload, id: payload.id, slug: cleanSlug };
        store.categories = store.categories.map((c) =>
          c.id === payload.id ? updated : c
        );
        saveDevStore(store);
        return updated;
      }
      const created: CatalogCategory = {
        ...payload,
        id: `cat-${Date.now()}`,
        slug: cleanSlug,
      };
      store.categories.push(created);
      saveDevStore(store);
      return created;
    }

    if (payload.id) {
      const { data, error } = await supabase
        .from('categories')
        .update({
          name: payload.name,
          slug: cleanSlug,
          description: payload.description,
          icon_name: payload.icon_name,
          image_url: payload.image_url ?? null,
          display_order: payload.display_order,
          is_featured: payload.is_featured,
          is_active: payload.is_active,
          updated_at: new Date().toISOString(),
        })
        .eq('id', payload.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return {
        id: data.id,
        name: data.name,
        slug: data.slug,
        description: data.description || '',
        icon_name: data.icon_name || 'Gift',
        image_url: data.image_url,
        display_order: data.display_order,
        is_featured: data.is_featured,
        is_active: data.is_active,
      };
    }

    const { data, error } = await supabase
      .from('categories')
      .insert({
        name: payload.name,
        slug: cleanSlug,
        description: payload.description,
        icon_name: payload.icon_name,
        image_url: payload.image_url ?? null,
        display_order: payload.display_order,
        is_featured: payload.is_featured,
        is_active: payload.is_active,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: data.id,
      name: data.name,
      slug: data.slug,
      description: data.description || '',
      icon_name: data.icon_name || 'Gift',
      image_url: data.image_url,
      display_order: data.display_order,
      is_featured: data.is_featured,
      is_active: data.is_active,
    };
  },

  async deleteCategory(id: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      const linkedProducts = store.products.some((p) => p.category_id === id);
      if (linkedProducts) {
        throw new Error('Cannot delete category while products are assigned to it. Reassign products or deactivate the category.');
      }
      store.categories = store.categories.filter((c) => c.id !== id);
      saveDevStore(store);
      return;
    }

    const { error } = await supabase.from('categories').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- Products & Inventory CRUD ---
  async saveProduct(
    payload: Omit<CatalogProduct, 'id' | 'created_at'> & { id?: string }
  ): Promise<CatalogProduct> {
    const cleanSlug = slugify(payload.slug || payload.name);

    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      const matchedCat = store.categories.find((c) => c.id === payload.category_id);

      if (payload.id) {
        const existing = store.products.find((p) => p.id === payload.id);
        const updated: CatalogProduct = {
          ...payload,
          id: payload.id,
          slug: cleanSlug,
          category_name: matchedCat?.name,
          category_slug: matchedCat?.slug,
          created_at: existing?.created_at || new Date().toISOString(),
        };
        store.products = store.products.map((p) =>
          p.id === payload.id ? updated : p
        );
        saveDevStore(store);
        return updated;
      }

      const created: CatalogProduct = {
        ...payload,
        id: `prod-${Date.now()}`,
        slug: cleanSlug,
        category_name: matchedCat?.name,
        category_slug: matchedCat?.slug,
        created_at: new Date().toISOString(),
      };
      store.products.unshift(created);
      saveDevStore(store);
      return created;
    }

    const dbPayload = {
      category_id: payload.category_id,
      name: payload.name,
      slug: cleanSlug,
      description: payload.description,
      base_price: payload.base_price,
      compare_at_price: payload.compare_at_price ?? null,
      sku: payload.sku || null,
      stock_quantity: payload.stock_quantity,
      low_stock_threshold: payload.low_stock_threshold,
      images: payload.images,
      variants: payload.variants as unknown as Json,
      badge: payload.badge ?? null,
      features: payload.features,
      is_active: payload.is_active,
      is_featured: payload.is_featured,
      is_customizable: payload.is_customizable,
      customization_fields: payload.customization_fields as unknown as Json,
      is_hamper_eligible: payload.is_hamper_eligible,
      updated_at: new Date().toISOString(),
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from('products')
        .update(dbPayload)
        .eq('id', payload.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { ...payload, id: data.id, slug: data.slug, created_at: data.created_at };
    }

    const { data, error } = await supabase
      .from('products')
      .insert(dbPayload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { ...payload, id: data.id, slug: data.slug, created_at: data.created_at };
  },

  async adjustStock(productId: string, newQuantity: number): Promise<void> {
    const safeQty = Math.max(0, Math.floor(newQuantity));
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      store.products = store.products.map((p) =>
        p.id === productId ? { ...p, stock_quantity: safeQty } : p
      );
      saveDevStore(store);
      return;
    }

    const { error } = await supabase
      .from('products')
      .update({ stock_quantity: safeQty, updated_at: new Date().toISOString() })
      .eq('id', productId);
    if (error) throw new Error(error.message);
  },

  async deleteProduct(productId: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      store.products = store.products.filter((p) => p.id !== productId);
      saveDevStore(store);
      return;
    }

    const { error } = await supabase.from('products').delete().eq('id', productId);
    if (error) throw new Error(error.message);
  },

  // --- Customization Templates ---
  async getCustomizationTemplates(): Promise<CustomizationTemplate[]> {
    if (!isSupabaseConfigured()) {
      return getDevStore().customizationTemplates;
    }

    const { data, error } = await supabase
      .from('customization_templates')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    return (data || []).map((row) => ({
      id: row.id,
      name: row.name,
      field_key: row.field_key,
      field_label: row.field_label,
      field_type: row.field_type,
      placeholder: row.placeholder || undefined,
      helper_text: row.helper_text || undefined,
      options: Array.isArray(row.options) ? (row.options as string[]) : undefined,
      max_length: row.max_length || undefined,
      price_delta: Number(row.price_delta),
      is_required: row.is_required,
      is_active: row.is_active,
      created_at: row.created_at,
    }));
  },

  async saveCustomizationTemplate(
    payload: Omit<CustomizationTemplate, 'id'> & { id?: string }
  ): Promise<CustomizationTemplate> {
    const cleanKey = payload.field_key
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9_]+/g, '_');

    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      if (payload.id) {
        const updated: CustomizationTemplate = { ...payload, id: payload.id, field_key: cleanKey };
        store.customizationTemplates = store.customizationTemplates.map((t) =>
          t.id === payload.id ? updated : t
        );
        saveDevStore(store);
        return updated;
      }
      const created: CustomizationTemplate = {
        ...payload,
        id: `tmpl-${Date.now()}`,
        field_key: cleanKey,
      };
      store.customizationTemplates.push(created);
      saveDevStore(store);
      return created;
    }

    const dbPayload = {
      name: payload.name,
      field_key: cleanKey,
      field_label: payload.field_label,
      field_type: payload.field_type,
      placeholder: payload.placeholder || null,
      helper_text: payload.helper_text || null,
      options: (payload.options || []) as unknown as Json,
      max_length: payload.max_length ?? null,
      price_delta: payload.price_delta,
      is_required: payload.is_required,
      is_active: payload.is_active,
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from('customization_templates')
        .update(dbPayload)
        .eq('id', payload.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { ...payload, id: data.id, field_key: data.field_key };
    }

    const { data, error } = await supabase
      .from('customization_templates')
      .insert(dbPayload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { ...payload, id: data.id, field_key: data.field_key };
  },

  async deleteCustomizationTemplate(id: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      store.customizationTemplates = store.customizationTemplates.filter((t) => t.id !== id);
      saveDevStore(store);
      return;
    }
    const { error } = await supabase.from('customization_templates').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- Promotional Banners ---
  async saveBanner(
    payload: Omit<PromotionalBanner, 'id'> & { id?: string }
  ): Promise<PromotionalBanner> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      if (payload.id) {
        const updated = { ...payload, id: payload.id };
        store.banners = store.banners.map((b) => (b.id === payload.id ? updated : b));
        saveDevStore(store);
        return updated;
      }
      const created = { ...payload, id: `banner-${Date.now()}` };
      store.banners.push(created);
      saveDevStore(store);
      return created;
    }

    const { id, ...bannerData } = payload;

    if (id) {
      const { data, error } = await supabase
        .from('promotional_banners')
        .update(bannerData)
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { ...bannerData, id: data.id };
    }

    const { data, error } = await supabase
      .from('promotional_banners')
      .insert(bannerData)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { ...bannerData, id: data.id };
  },

  async deleteBanner(id: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      store.banners = store.banners.filter((b) => b.id !== id);
      saveDevStore(store);
      return;
    }
    const { error } = await supabase.from('promotional_banners').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- Discount Codes ---
  async getDiscounts(): Promise<DiscountCode[]> {
    if (!isSupabaseConfigured()) {
      return getDevStore().discounts;
    }
    const { data, error } = await supabase
      .from('discount_codes')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);

    return (data || []).map((row) => ({
      id: row.id,
      code: row.code,
      description: row.description || '',
      discount_type: row.discount_type,
      discount_value: Number(row.discount_value),
      min_order_amount: Number(row.min_order_amount),
      max_discount_amount: row.max_discount_amount ? Number(row.max_discount_amount) : null,
      is_active: row.is_active,
      expires_at: row.expires_at,
    }));
  },

  async saveDiscount(
    payload: Omit<DiscountCode, 'id'> & { id?: string }
  ): Promise<DiscountCode> {
    const cleanCode = payload.code.trim().toUpperCase();
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      if (payload.id) {
        const updated = { ...payload, id: payload.id, code: cleanCode };
        store.discounts = store.discounts.map((d) => (d.id === payload.id ? updated : d));
        saveDevStore(store);
        return updated;
      }
      const created = { ...payload, id: `disc-${Date.now()}`, code: cleanCode };
      store.discounts.push(created);
      saveDevStore(store);
      return created;
    }

    const { id, ...discountData } = payload;

    if (id) {
      const { data, error } = await supabase
        .from('discount_codes')
        .update({ ...discountData, code: cleanCode })
        .eq('id', id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { ...discountData, id: data.id, code: data.code };
    }

    const { data, error } = await supabase
      .from('discount_codes')
      .insert({ ...discountData, code: cleanCode })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return { ...discountData, id: data.id, code: data.code };
  },

  async deleteDiscount(id: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      store.discounts = store.discounts.filter((d) => d.id !== id);
      saveDevStore(store);
      return;
    }
    const { error } = await supabase.from('discount_codes').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  // --- Store & Manual Payment Settings ---
  async updateStoreSettings(settings: StoreSettings): Promise<StoreSettings> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      store.settings = settings;
      saveDevStore(store);
      return settings;
    }

    const { data, error } = await supabase
      .from('store_settings')
      .update({
        store_name: settings.store_name,
        tagline: settings.tagline,
        support_email: settings.support_email,
        whatsapp_number: settings.whatsapp_number,
        free_shipping_threshold: settings.free_shipping_threshold,
        standard_delivery_charge: settings.standard_delivery_charge,
        payment_methods: settings.payment_methods as unknown as Json,
        updated_at: new Date().toISOString(),
      })
      .eq('id', settings.id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return {
      ...settings,
      id: data.id,
    };
  },
};
