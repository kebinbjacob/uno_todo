import { supabase, isSupabaseConfigured } from '@/lib/supabase';
import { getDevStore, saveDevStore } from '@/lib/devDemoStore';
import { catalogService } from '@/services/catalogService';
import type { CatalogProduct } from '@/types/catalog';
import type { Json } from '@/types/database';
import type {
  CartHamperFillerItem,
  HamperAddon,
  HamperAddonType,
  HamperBox,
  SavedHamper,
} from '@/types/hamper';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function mapDbBox(row: {
  id: string;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  price: number;
  max_items: number;
  dimensions: string | null;
  badge: string | null;
  stock_quantity: number;
  display_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}): HamperBox {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || '',
    image_url: row.image_url,
    price: Number(row.price),
    max_items: Number(row.max_items),
    dimensions: row.dimensions,
    badge: row.badge,
    stock_quantity: Number(row.stock_quantity),
    display_order: Number(row.display_order),
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapDbAddon(row: {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  price: number;
  addon_type: HamperAddonType;
  is_active: boolean;
  display_order: number;
  created_at?: string;
  updated_at?: string;
}): HamperAddon {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    image_url: row.image_url,
    price: Number(row.price),
    addon_type: row.addon_type,
    is_active: Boolean(row.is_active),
    display_order: Number(row.display_order),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapDbSavedHamper(row: {
  id: string;
  customer_id: string;
  name: string;
  box_id: string;
  filler_items: Json;
  addon_ids: string[];
  greeting_note: string | null;
  estimated_total: number;
  created_at?: string;
  updated_at?: string;
}): SavedHamper {
  return {
    id: row.id,
    customer_id: row.customer_id,
    name: row.name,
    box_id: row.box_id,
    filler_items: Array.isArray(row.filler_items)
      ? (row.filler_items as unknown as CartHamperFillerItem[])
      : [],
    addon_ids: Array.isArray(row.addon_ids) ? row.addon_ids : [],
    greeting_note: row.greeting_note,
    estimated_total: Number(row.estimated_total),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export const hamperService = {
  async getHamperBoxes(includeInactive = false): Promise<HamperBox[]> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      return store.hamperBoxes
        .filter((box) => includeInactive || box.is_active)
        .sort((a, b) => a.display_order - b.display_order);
    }

    let query = supabase
      .from('hamper_boxes')
      .select('*')
      .order('display_order', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data || []).map(mapDbBox);
  },

  async getHamperAddons(includeInactive = false): Promise<HamperAddon[]> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      return store.hamperAddons
        .filter((addon) => includeInactive || addon.is_active)
        .sort((a, b) => a.display_order - b.display_order);
    }

    let query = supabase
      .from('hamper_addons')
      .select('*')
      .order('display_order', { ascending: true });

    if (!includeInactive) {
      query = query.eq('is_active', true);
    }

    const { data, error } = await query;
    if (error) throw new Error(error.message);

    return (data || []).map(mapDbAddon);
  },

  async getEligibleFillers(includeOutOfStock = false): Promise<CatalogProduct[]> {
    return catalogService.getProducts(
      {
        hamperEligibleOnly: true,
        inStockOnly: !includeOutOfStock,
        sort: 'featured',
      },
      false
    );
  },

  async saveHamperBox(
    payload: Omit<HamperBox, 'id'> & { id?: string }
  ): Promise<HamperBox> {
    const cleanSlug = slugify(payload.slug || payload.name);

    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      const now = new Date().toISOString();
      if (payload.id) {
        const existing = store.hamperBoxes.find((b) => b.id === payload.id);
        const updated: HamperBox = {
          ...payload,
          id: payload.id,
          slug: cleanSlug,
          created_at: existing?.created_at || now,
          updated_at: now,
        };
        store.hamperBoxes = store.hamperBoxes.map((b) =>
          b.id === payload.id ? updated : b
        );
        saveDevStore(store);
        return updated;
      }

      const created: HamperBox = {
        ...payload,
        id: `box-${Date.now()}`,
        slug: cleanSlug,
        created_at: now,
        updated_at: now,
      };
      store.hamperBoxes.push(created);
      saveDevStore(store);
      return created;
    }

    const dbPayload = {
      name: payload.name,
      slug: cleanSlug,
      description: payload.description || '',
      image_url: payload.image_url ?? null,
      price: payload.price,
      max_items: payload.max_items,
      dimensions: payload.dimensions ?? null,
      badge: payload.badge ?? null,
      stock_quantity: payload.stock_quantity,
      display_order: payload.display_order,
      is_active: payload.is_active,
      updated_at: new Date().toISOString(),
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from('hamper_boxes')
        .update(dbPayload)
        .eq('id', payload.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return mapDbBox(data);
    }

    const { data, error } = await supabase
      .from('hamper_boxes')
      .insert(dbPayload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapDbBox(data);
  },

  async deleteHamperBox(id: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      const referenced = store.savedHampers.some((h) => h.box_id === id);
      if (referenced) {
        throw new Error(
          'Cannot delete hamper box while saved hampers reference it. Deactivate the box instead.'
        );
      }
      store.hamperBoxes = store.hamperBoxes.filter((b) => b.id !== id);
      saveDevStore(store);
      return;
    }

    const { error } = await supabase.from('hamper_boxes').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async saveHamperAddon(
    payload: Omit<HamperAddon, 'id'> & { id?: string }
  ): Promise<HamperAddon> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      const now = new Date().toISOString();
      if (payload.id) {
        const existing = store.hamperAddons.find((a) => a.id === payload.id);
        const updated: HamperAddon = {
          ...payload,
          id: payload.id,
          created_at: existing?.created_at || now,
          updated_at: now,
        };
        store.hamperAddons = store.hamperAddons.map((a) =>
          a.id === payload.id ? updated : a
        );
        saveDevStore(store);
        return updated;
      }

      const created: HamperAddon = {
        ...payload,
        id: `addon-${Date.now()}`,
        created_at: now,
        updated_at: now,
      };
      store.hamperAddons.push(created);
      saveDevStore(store);
      return created;
    }

    const dbPayload = {
      name: payload.name,
      description: payload.description || '',
      image_url: payload.image_url ?? null,
      price: payload.price,
      addon_type: payload.addon_type,
      display_order: payload.display_order,
      is_active: payload.is_active,
      updated_at: new Date().toISOString(),
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from('hamper_addons')
        .update(dbPayload)
        .eq('id', payload.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return mapDbAddon(data);
    }

    const { data, error } = await supabase
      .from('hamper_addons')
      .insert(dbPayload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapDbAddon(data);
  },

  async deleteHamperAddon(id: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      store.hamperAddons = store.hamperAddons.filter((a) => a.id !== id);
      saveDevStore(store);
      return;
    }

    const { error } = await supabase.from('hamper_addons').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },

  async getSavedHampers(): Promise<SavedHamper[]> {
    if (!isSupabaseConfigured()) {
      return getDevStore().savedHampers;
    }

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return [];
    }

    const { data, error } = await supabase
      .from('saved_hampers')
      .select('*')
      .eq('customer_id', userData.user.id)
      .order('updated_at', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []).map(mapDbSavedHamper);
  },

  async saveCustomHamper(
    payload: Omit<SavedHamper, 'id' | 'customer_id' | 'created_at' | 'updated_at'> & {
      id?: string;
    }
  ): Promise<SavedHamper> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      const now = new Date().toISOString();
      if (payload.id) {
        const existing = store.savedHampers.find((h) => h.id === payload.id);
        const updated: SavedHamper = {
          ...payload,
          id: payload.id,
          customer_id: existing?.customer_id || 'demo-customer',
          created_at: existing?.created_at || now,
          updated_at: now,
        };
        store.savedHampers = store.savedHampers.map((h) =>
          h.id === payload.id ? updated : h
        );
        saveDevStore(store);
        return updated;
      }

      const created: SavedHamper = {
        ...payload,
        id: `saved-hamper-${Date.now()}`,
        customer_id: 'demo-customer',
        created_at: now,
        updated_at: now,
      };
      store.savedHampers.unshift(created);
      saveDevStore(store);
      return created;
    }

    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      throw new Error('Please sign in to save your custom hamper.');
    }

    const dbPayload = {
      customer_id: userData.user.id,
      name: payload.name || 'My Custom Hamper',
      box_id: payload.box_id,
      filler_items: payload.filler_items as unknown as Json,
      addon_ids: payload.addon_ids,
      greeting_note: payload.greeting_note ?? null,
      estimated_total: payload.estimated_total,
      updated_at: new Date().toISOString(),
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from('saved_hampers')
        .update(dbPayload)
        .eq('id', payload.id)
        .eq('customer_id', userData.user.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return mapDbSavedHamper(data);
    }

    const { data, error } = await supabase
      .from('saved_hampers')
      .insert(dbPayload)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapDbSavedHamper(data);
  },

  async deleteSavedHamper(id: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      const store = getDevStore();
      store.savedHampers = store.savedHampers.filter((h) => h.id !== id);
      saveDevStore(store);
      return;
    }

    const { error } = await supabase.from('saved_hampers').delete().eq('id', id);
    if (error) throw new Error(error.message);
  },
};
