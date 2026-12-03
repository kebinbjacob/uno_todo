import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Check,
  Eye,
  EyeOff,
  Gift,
  Loader2,
  Package,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import { catalogKeys, useProducts } from '@/hooks/useCatalog';
import {
  hamperKeys,
  useDeleteHamperAddon,
  useDeleteHamperBox,
  useHamperAddons,
  useHamperBoxes,
  useSaveHamperAddon,
  useSaveHamperBox,
} from '@/hooks/useHampers';
import { adminService } from '@/services/adminService';
import { storageService } from '@/services/storageService';
import { formatPrice } from '@/lib/utils';
import { BRAND_IDENTITY } from '@/types/brand';
import type { CatalogProduct } from '@/types/catalog';
import type { HamperAddon, HamperAddonType, HamperBox } from '@/types/hamper';

type AdminHamperTab = 'boxes' | 'addons' | 'eligible';

const boxSchema = z.object({
  name: z.string().min(2, 'Box name is required'),
  slug: z.string().min(2, 'Slug is required'),
  description: z.string().min(5, 'Description is required'),
  image_url: z.string().optional().nullable(),
  price: z.coerce.number().min(0, 'Price must be 0 or higher'),
  max_items: z.coerce.number().int().min(1, 'Capacity must be at least 1').max(20, 'Maximum capacity is 20'),
  dimensions: z.string().optional(),
  badge: z.string().optional(),
  stock_quantity: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  display_order: z.coerce.number().int().min(0),
  is_active: z.boolean(),
});

type BoxFormValues = z.infer<typeof boxSchema>;

const addonSchema = z.object({
  name: z.string().min(2, 'Add-on name is required'),
  description: z.string().optional(),
  image_url: z.string().optional().nullable(),
  price: z.coerce.number().min(0, 'Price must be 0 or higher'),
  addon_type: z.enum(['ribbon', 'card', 'wrap', 'filler_decor']),
  display_order: z.coerce.number().int().min(0),
  is_active: z.boolean(),
});

type AddonFormValues = z.infer<typeof addonSchema>;

const ADDON_TYPE_OPTIONS: Array<{ value: HamperAddonType; label: string }> = [
  { value: 'ribbon', label: 'Ribbon & Seal' },
  { value: 'card', label: 'Greeting Card' },
  { value: 'wrap', label: 'Silk & Tissue Wrap' },
  { value: 'filler_decor', label: 'Botanical / Filler Decor' },
];

export const AdminHampersPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [activeTab, setActiveTab] = useState<AdminHamperTab>('boxes');

  const { data: boxes = [], isLoading: isLoadingBoxes } = useHamperBoxes(true);
  const { data: addons = [], isLoading: isLoadingAddons } = useHamperAddons(true);
  const { data: products = [], isLoading: isLoadingProducts } = useProducts({}, true);

  const saveBoxMutation = useSaveHamperBox();
  const deleteBoxMutation = useDeleteHamperBox();
  const saveAddonMutation = useSaveHamperAddon();
  const deleteAddonMutation = useDeleteHamperAddon();

  // --- Box Modal State + M1 Race-Guard Refs ---
  const [isBoxModalOpen, setIsBoxModalOpen] = useState(false);
  const [editingBox, setEditingBox] = useState<HamperBox | null>(null);
  const [isSavingBox, setIsSavingBox] = useState(false);
  const [isUploadingBoxImage, setIsUploadingBoxImage] = useState(false);
  const boxInitialImageRef = useRef<string | null>(null);
  const boxSessionUploadedRef = useRef<string | null>(null);
  const boxModalSessionIdRef = useRef(0);

  // --- Add-on Modal State + M1 Race-Guard Refs ---
  const [isAddonModalOpen, setIsAddonModalOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState<HamperAddon | null>(null);
  const [isSavingAddon, setIsSavingAddon] = useState(false);
  const [isUploadingAddonImage, setIsUploadingAddonImage] = useState(false);
  const addonInitialImageRef = useRef<string | null>(null);
  const addonSessionUploadedRef = useRef<string | null>(null);
  const addonModalSessionIdRef = useRef(0);

  // --- Eligible Products State ---
  const [eligibleSearch, setEligibleSearch] = useState('');
  const [togglingProductId, setTogglingProductId] = useState<string | null>(null);

  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      boxModalSessionIdRef.current += 1;
      addonModalSessionIdRef.current += 1;
    };
  }, []);

  // --- Box Form ---
  const boxForm = useForm<BoxFormValues>({
    resolver: zodResolver(boxSchema) as never,
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      image_url: '',
      price: 399,
      max_items: 4,
      dimensions: '',
      badge: '',
      stock_quantity: 20,
      display_order: boxes.length + 1,
      is_active: true,
    },
  });

  const currentBoxImageUrl = (boxForm.watch('image_url') || '').trim();

  const openCreateBoxModal = () => {
    boxModalSessionIdRef.current += 1;
    setIsUploadingBoxImage(false);
    setEditingBox(null);
    boxInitialImageRef.current = null;
    boxSessionUploadedRef.current = null;
    boxForm.reset({
      name: '',
      slug: '',
      description: '',
      image_url: '',
      price: 399,
      max_items: 4,
      dimensions: '',
      badge: '',
      stock_quantity: 20,
      display_order: boxes.length + 1,
      is_active: true,
    });
    setIsBoxModalOpen(true);
  };

  const openEditBoxModal = (box: HamperBox) => {
    boxModalSessionIdRef.current += 1;
    setIsUploadingBoxImage(false);
    setEditingBox(box);
    const existingImage = box.image_url || '';
    boxInitialImageRef.current = existingImage || null;
    boxSessionUploadedRef.current = null;
    boxForm.reset({
      name: box.name,
      slug: box.slug,
      description: box.description,
      image_url: existingImage,
      price: box.price,
      max_items: box.max_items,
      dimensions: box.dimensions || '',
      badge: box.badge || '',
      stock_quantity: box.stock_quantity,
      display_order: box.display_order,
      is_active: box.is_active,
    });
    setIsBoxModalOpen(true);
  };

  const handleCloseBoxModal = () => {
    boxModalSessionIdRef.current += 1;
    setIsUploadingBoxImage(false);
    const unsavedUpload = boxSessionUploadedRef.current;
    if (unsavedUpload && unsavedUpload !== boxInitialImageRef.current) {
      void storageService.deleteProductAssetIfOwned(unsavedUpload).catch(() => {});
    }
    boxSessionUploadedRef.current = null;
    setIsBoxModalOpen(false);
  };

  const handleBoxImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadSessionId = boxModalSessionIdRef.current;
    setIsUploadingBoxImage(true);
    try {
      const uploaded = await storageService.uploadProductAsset(file, 'hampers');
      if (uploadSessionId !== boxModalSessionIdRef.current || !isMountedRef.current) {
        void storageService.deleteProductAssetIfOwned(uploaded.publicUrl).catch(() => {});
        return;
      }
      const previousSessionUpload = boxSessionUploadedRef.current;
      if (
        previousSessionUpload &&
        previousSessionUpload !== boxInitialImageRef.current &&
        previousSessionUpload !== uploaded.publicUrl
      ) {
        void storageService.deleteProductAssetIfOwned(previousSessionUpload).catch(() => {});
      }
      boxSessionUploadedRef.current = uploaded.publicUrl;
      boxForm.setValue('image_url', uploaded.publicUrl, { shouldDirty: true });
    } catch (err) {
      if (uploadSessionId !== boxModalSessionIdRef.current || !isMountedRef.current) {
        return;
      }
      toast({
        title: 'Box Image Upload Failed',
        description:
          err instanceof Error ? err.message : 'Unable to upload hamper box image.',
        variant: 'destructive',
      });
    } finally {
      if (isMountedRef.current && uploadSessionId === boxModalSessionIdRef.current) {
        setIsUploadingBoxImage(false);
      }
      e.target.value = '';
    }
  };

  const handleBoxNameAutoSlug = (val: string) => {
    boxForm.setValue('name', val);
    if (!editingBox) {
      const auto = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      boxForm.setValue('slug', auto);
    }
  };

  const onSubmitBox = async (values: BoxFormValues) => {
    setIsSavingBox(true);
    try {
      const normalizedImageUrl = values.image_url?.trim() || null;
      await saveBoxMutation.mutateAsync({
        id: editingBox?.id,
        name: values.name,
        slug: values.slug,
        description: values.description,
        image_url: normalizedImageUrl,
        price: values.price,
        max_items: values.max_items,
        dimensions: values.dimensions?.trim() || null,
        badge: values.badge?.trim() || null,
        stock_quantity: values.stock_quantity,
        display_order: values.display_order,
        is_active: values.is_active,
      });

      const candidates = Array.from(
        new Set([boxInitialImageRef.current, boxSessionUploadedRef.current])
      ).filter((u): u is string => Boolean(u && u !== normalizedImageUrl));

      if (candidates.length > 0) {
        void Promise.allSettled(
          candidates.map((u) => storageService.deleteProductAssetIfOwned(u))
        );
      }

      boxSessionUploadedRef.current = null;
      boxInitialImageRef.current = normalizedImageUrl;

      toast({
        title: editingBox ? 'Hamper Box Updated' : 'Hamper Box Created',
        description: `${values.name} is saved and synced to the Hamper Studio.`,
        variant: 'success',
      });
      setIsBoxModalOpen(false);
    } catch (err) {
      toast({
        title: 'Failed to save hamper box',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setIsSavingBox(false);
    }
  };

  const toggleBoxActive = async (box: HamperBox) => {
    try {
      await saveBoxMutation.mutateAsync({ ...box, is_active: !box.is_active });
      toast({
        title: box.is_active ? 'Box Hidden' : 'Box Activated',
        description: `${box.name} visibility updated.`,
      });
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update box status',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteBox = async (box: HamperBox) => {
    try {
      await deleteBoxMutation.mutateAsync(box.id);
      if (box.image_url) {
        void storageService.deleteProductAssetIfOwned(box.image_url).catch(() => {});
      }
      toast({
        title: 'Hamper Box Deleted',
        description: `${box.name} was removed.`,
      });
    } catch (err) {
      toast({
        title: 'Cannot Delete Box',
        description: err instanceof Error ? err.message : 'Unable to delete hamper box',
        variant: 'destructive',
      });
    }
  };

  // --- Add-on Form ---
  const addonForm = useForm<AddonFormValues>({
    resolver: zodResolver(addonSchema) as never,
    defaultValues: {
      name: '',
      description: '',
      image_url: '',
      price: 49,
      addon_type: 'ribbon',
      display_order: addons.length + 1,
      is_active: true,
    },
  });

  const currentAddonImageUrl = (addonForm.watch('image_url') || '').trim();

  const openCreateAddonModal = () => {
    addonModalSessionIdRef.current += 1;
    setIsUploadingAddonImage(false);
    setEditingAddon(null);
    addonInitialImageRef.current = null;
    addonSessionUploadedRef.current = null;
    addonForm.reset({
      name: '',
      description: '',
      image_url: '',
      price: 49,
      addon_type: 'ribbon',
      display_order: addons.length + 1,
      is_active: true,
    });
    setIsAddonModalOpen(true);
  };

  const openEditAddonModal = (addon: HamperAddon) => {
    addonModalSessionIdRef.current += 1;
    setIsUploadingAddonImage(false);
    setEditingAddon(addon);
    const existingImage = addon.image_url || '';
    addonInitialImageRef.current = existingImage || null;
    addonSessionUploadedRef.current = null;
    addonForm.reset({
      name: addon.name,
      description: addon.description,
      image_url: existingImage,
      price: addon.price,
      addon_type: addon.addon_type,
      display_order: addon.display_order,
      is_active: addon.is_active,
    });
    setIsAddonModalOpen(true);
  };

  const handleCloseAddonModal = () => {
    addonModalSessionIdRef.current += 1;
    setIsUploadingAddonImage(false);
    const unsavedUpload = addonSessionUploadedRef.current;
    if (unsavedUpload && unsavedUpload !== addonInitialImageRef.current) {
      void storageService.deleteProductAssetIfOwned(unsavedUpload).catch(() => {});
    }
    addonSessionUploadedRef.current = null;
    setIsAddonModalOpen(false);
  };

  const handleAddonImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadSessionId = addonModalSessionIdRef.current;
    setIsUploadingAddonImage(true);
    try {
      const uploaded = await storageService.uploadProductAsset(file, 'hampers');
      if (uploadSessionId !== addonModalSessionIdRef.current || !isMountedRef.current) {
        void storageService.deleteProductAssetIfOwned(uploaded.publicUrl).catch(() => {});
        return;
      }
      const previousSessionUpload = addonSessionUploadedRef.current;
      if (
        previousSessionUpload &&
        previousSessionUpload !== addonInitialImageRef.current &&
        previousSessionUpload !== uploaded.publicUrl
      ) {
        void storageService.deleteProductAssetIfOwned(previousSessionUpload).catch(() => {});
      }
      addonSessionUploadedRef.current = uploaded.publicUrl;
      addonForm.setValue('image_url', uploaded.publicUrl, { shouldDirty: true });
    } catch (err) {
      if (uploadSessionId !== addonModalSessionIdRef.current || !isMountedRef.current) {
        return;
      }
      toast({
        title: 'Add-on Image Upload Failed',
        description:
          err instanceof Error ? err.message : 'Unable to upload add-on image.',
        variant: 'destructive',
      });
    } finally {
      if (isMountedRef.current && uploadSessionId === addonModalSessionIdRef.current) {
        setIsUploadingAddonImage(false);
      }
      e.target.value = '';
    }
  };

  const onSubmitAddon = async (values: AddonFormValues) => {
    setIsSavingAddon(true);
    try {
      const normalizedImageUrl = values.image_url?.trim() || null;
      await saveAddonMutation.mutateAsync({
        id: editingAddon?.id,
        name: values.name,
        description: values.description?.trim() || '',
        image_url: normalizedImageUrl,
        price: values.price,
        addon_type: values.addon_type,
        display_order: values.display_order,
        is_active: values.is_active,
      });

      const candidates = Array.from(
        new Set([addonInitialImageRef.current, addonSessionUploadedRef.current])
      ).filter((u): u is string => Boolean(u && u !== normalizedImageUrl));

      if (candidates.length > 0) {
        void Promise.allSettled(
          candidates.map((u) => storageService.deleteProductAssetIfOwned(u))
        );
      }

      addonSessionUploadedRef.current = null;
      addonInitialImageRef.current = normalizedImageUrl;

      toast({
        title: editingAddon ? 'Add-on Updated' : 'Add-on Created',
        description: `${values.name} is saved for bespoke hampers.`,
        variant: 'success',
      });
      setIsAddonModalOpen(false);
    } catch (err) {
      toast({
        title: 'Failed to save add-on',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setIsSavingAddon(false);
    }
  };

  const toggleAddonActive = async (addon: HamperAddon) => {
    try {
      await saveAddonMutation.mutateAsync({ ...addon, is_active: !addon.is_active });
      toast({
        title: addon.is_active ? 'Add-on Hidden' : 'Add-on Activated',
        description: `${addon.name} visibility updated.`,
      });
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update add-on status',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteAddon = async (addon: HamperAddon) => {
    try {
      await deleteAddonMutation.mutateAsync(addon.id);
      if (addon.image_url) {
        void storageService.deleteProductAssetIfOwned(addon.image_url).catch(() => {});
      }
      toast({
        title: 'Add-on Deleted',
        description: `${addon.name} was removed.`,
      });
    } catch (err) {
      toast({
        title: 'Cannot Delete Add-on',
        description: err instanceof Error ? err.message : 'Unable to delete add-on',
        variant: 'destructive',
      });
    }
  };

  // --- Eligible Products Handlers ---
  const filteredProducts = useMemo(() => {
    const q = eligibleSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        (p.category_name || '').toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    );
  }, [products, eligibleSearch]);

  const eligibleCount = useMemo(
    () => products.filter((p) => p.is_hamper_eligible).length,
    [products]
  );

  const handleToggleEligible = async (product: CatalogProduct) => {
    setTogglingProductId(product.id);
    try {
      const nextEligible = !product.is_hamper_eligible;
      await adminService.saveProduct({
        ...product,
        is_hamper_eligible: nextEligible,
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: catalogKeys.all }),
        queryClient.invalidateQueries({ queryKey: hamperKeys.all }),
      ]);
      toast({
        title: nextEligible
          ? 'Added to Hamper Fillers'
          : 'Removed from Hamper Fillers',
        description: `${product.name} is ${
          nextEligible ? 'now available' : 'no longer shown'
        } in the Bespoke Hamper Studio.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Failed to update eligibility',
        description: err instanceof Error ? err.message : 'Unable to update product',
        variant: 'destructive',
      });
    } finally {
      setTogglingProductId(null);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-boutique-text flex items-center gap-2">
            <Gift className="h-6 w-6 text-rose-accent" />
            Hamper Boxes, Add-ons &amp; Fillers
          </h2>
          <p className="text-xs text-boutique-muted mt-0.5">
            Configure luxury hamper boxes, wrapping add-ons, and hamper-eligible catalog gifts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {activeTab === 'boxes' && (
            <Button variant="luxury" size="sm" onClick={openCreateBoxModal} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add Hamper Box
            </Button>
          )}
          {activeTab === 'addons' && (
            <Button variant="luxury" size="sm" onClick={openCreateAddonModal} className="gap-1.5">
              <Plus className="h-4 w-4" />
              Add Add-on
            </Button>
          )}
          {activeTab === 'eligible' && (
            <Link to="/admin/products">
              <Button variant="outline" size="sm" className="gap-1.5">
                <Package className="h-4 w-4" />
                Manage Products
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Accessible Pill Tabs */}
      <div
        role="tablist"
        aria-label="Hamper Management Sections"
        className="flex flex-wrap gap-2 border-b border-flamingo-100 pb-3"
      >
        {[
          { id: 'boxes' as AdminHamperTab, label: `Hamper Boxes (${boxes.length})`, icon: Gift },
          { id: 'addons' as AdminHamperTab, label: `Add-ons & Wraps (${addons.length})`, icon: Sparkles },
          {
            id: 'eligible' as AdminHamperTab,
            label: `Hamper-Eligible Products (${eligibleCount}/${products.length})`,
            icon: Package,
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-semibold transition-all ${
                isSelected
                  ? 'bg-rose-accent text-white shadow-sm'
                  : 'bg-white border border-flamingo-200 text-boutique-muted hover:text-rose-accent'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: HAMPER BOXES */}
      {activeTab === 'boxes' && (
        <div role="tabpanel" aria-label="Hamper Boxes">
          {isLoadingBoxes ? (
            <div className="h-64 rounded-3xl bg-white border border-flamingo-100 animate-pulse" />
          ) : (
            <Card className="border-flamingo-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-flamingo-50/70 border-b border-flamingo-100 text-[11px] uppercase tracking-wider text-rose-accent">
                    <tr>
                      <th className="py-3.5 px-4">Order</th>
                      <th className="py-3.5 px-4">Box</th>
                      <th className="py-3.5 px-4">Capacity</th>
                      <th className="py-3.5 px-4">Price</th>
                      <th className="py-3.5 px-4">Stock</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-flamingo-100/70">
                    {boxes.map((box) => (
                      <tr key={box.id} className="hover:bg-flamingo-50/30 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-boutique-muted">
                          #{box.display_order}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {box.image_url ? (
                              <img
                                src={box.image_url}
                                alt={box.name}
                                className="h-11 w-11 rounded-xl object-cover border border-flamingo-100 shrink-0"
                              />
                            ) : (
                              <div className="h-11 w-11 rounded-xl bg-flamingo-50 border border-flamingo-100 flex items-center justify-center text-rose-accent shrink-0">
                                <Gift className="h-4 w-4" />
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="font-semibold text-boutique-text">{box.name}</span>
                                {box.badge && (
                                  <Badge variant="primary" className="text-[9px] py-0 px-1.5">
                                    {box.badge}
                                  </Badge>
                                )}
                              </div>
                              <div className="text-[11px] text-boutique-muted line-clamp-1 max-w-xs">
                                {box.dimensions ? `${box.dimensions} • ` : ''}
                                {box.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-semibold text-boutique-text">
                          Max {box.max_items} items
                        </td>
                        <td className="py-3.5 px-4 font-bold text-rose-accent">
                          {formatPrice(box.price)}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={box.stock_quantity > 0 ? 'success' : 'outline'}
                            className="text-[10px] py-0"
                          >
                            {box.stock_quantity} in stock
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={box.is_active ? 'success' : 'outline'}
                            className="text-[10px] py-0"
                          >
                            {box.is_active ? 'Active' : 'Hidden'}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void toggleBoxActive(box)}
                              title={box.is_active ? 'Hide Box' : 'Activate Box'}
                            >
                              {box.is_active ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditBoxModal(box)}
                              title="Edit Box"
                              aria-label={`Edit ${box.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void handleDeleteBox(box)}
                              className="text-rose-accent hover:bg-rose-50"
                              title="Delete Box"
                              aria-label={`Delete ${box.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 2: ADD-ONS & WRAPS */}
      {activeTab === 'addons' && (
        <div role="tabpanel" aria-label="Add-ons and Wraps">
          {isLoadingAddons ? (
            <div className="h-64 rounded-3xl bg-white border border-flamingo-100 animate-pulse" />
          ) : (
            <Card className="border-flamingo-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-flamingo-50/70 border-b border-flamingo-100 text-[11px] uppercase tracking-wider text-rose-accent">
                    <tr>
                      <th className="py-3.5 px-4">Order</th>
                      <th className="py-3.5 px-4">Add-on</th>
                      <th className="py-3.5 px-4">Type</th>
                      <th className="py-3.5 px-4">Price</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-flamingo-100/70">
                    {addons.map((addon) => (
                      <tr key={addon.id} className="hover:bg-flamingo-50/30 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-boutique-muted">
                          #{addon.display_order}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            {addon.image_url ? (
                              <img
                                src={addon.image_url}
                                alt={addon.name}
                                className="h-10 w-10 rounded-xl object-cover border border-flamingo-100 shrink-0"
                              />
                            ) : (
                              <div className="h-10 w-10 rounded-xl bg-flamingo-50 border border-flamingo-100 flex items-center justify-center text-rose-accent shrink-0">
                                <Sparkles className="h-4 w-4" />
                              </div>
                            )}
                            <div>
                              <div className="font-semibold text-boutique-text">{addon.name}</div>
                              <div className="text-[11px] text-boutique-muted line-clamp-1 max-w-xs">
                                {addon.description}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge variant="outline" className="text-[10px] py-0">
                            {addon.addon_type}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 font-bold text-rose-accent">
                          {addon.price === 0 ? 'Complimentary' : formatPrice(addon.price)}
                        </td>
                        <td className="py-3.5 px-4">
                          <Badge
                            variant={addon.is_active ? 'success' : 'outline'}
                            className="text-[10px] py-0"
                          >
                            {addon.is_active ? 'Active' : 'Hidden'}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void toggleAddonActive(addon)}
                              title={addon.is_active ? 'Hide Add-on' : 'Activate Add-on'}
                            >
                              {addon.is_active ? (
                                <EyeOff className="h-3.5 w-3.5" />
                              ) : (
                                <Eye className="h-3.5 w-3.5" />
                              )}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openEditAddonModal(addon)}
                              title="Edit Add-on"
                              aria-label={`Edit ${addon.name}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => void handleDeleteAddon(addon)}
                              className="text-rose-accent hover:bg-rose-50"
                              title="Delete Add-on"
                              aria-label={`Delete ${addon.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* TAB 3: HAMPER-ELIGIBLE PRODUCTS */}
      {activeTab === 'eligible' && (
        <div role="tabpanel" aria-label="Hamper-Eligible Products" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 text-boutique-light absolute left-3.5 top-1/2 -translate-y-1/2" />
              <Input
                value={eligibleSearch}
                onChange={(e) => setEligibleSearch(e.target.value)}
                placeholder="Search products by name, SKU, or category..."
                aria-label="Search hamper-eligible products"
                className="pl-10"
              />
            </div>
            <p className="text-xs text-boutique-muted">
              <strong className="text-rose-accent">{eligibleCount}</strong> of {products.length} products enabled for custom hampers
            </p>
          </div>

          {isLoadingProducts ? (
            <div className="h-64 rounded-3xl bg-white border border-flamingo-100 animate-pulse" />
          ) : (
            <Card className="border-flamingo-100 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-flamingo-50/70 border-b border-flamingo-100 text-[11px] uppercase tracking-wider text-rose-accent">
                    <tr>
                      <th className="py-3.5 px-4">Product</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4">Price</th>
                      <th className="py-3.5 px-4">Stock</th>
                      <th className="py-3.5 px-4 text-right">Hamper Eligibility</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-flamingo-100/70">
                    {filteredProducts.map((product) => {
                      const thumb = product.images[0] || BRAND_IDENTITY.logoUrl;
                      const isUpdating = togglingProductId === product.id;
                      return (
                        <tr key={product.id} className="hover:bg-flamingo-50/30 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={thumb}
                                alt={product.name}
                                className="h-10 w-10 rounded-xl object-cover border border-flamingo-100 shrink-0"
                              />
                              <div>
                                <div className="font-semibold text-boutique-text">
                                  {product.name}
                                </div>
                                <div className="text-[10px] font-mono text-boutique-muted">
                                  {product.sku}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-boutique-muted">
                            {product.category_name || '—'}
                          </td>
                          <td className="py-3.5 px-4 font-bold text-rose-accent">
                            {formatPrice(product.base_price)}
                          </td>
                          <td className="py-3.5 px-4">
                            <Badge
                              variant={product.stock_quantity > 0 ? 'success' : 'outline'}
                              className="text-[10px] py-0"
                            >
                              {product.stock_quantity} left
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <Button
                              type="button"
                              variant={product.is_hamper_eligible ? 'default' : 'outline'}
                              size="sm"
                              disabled={isUpdating}
                              onClick={() => void handleToggleEligible(product)}
                              aria-label={`Toggle hamper eligibility for ${product.name}`}
                              className="h-8 gap-1.5 text-[11px]"
                            >
                              {isUpdating ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : product.is_hamper_eligible ? (
                                <Check className="h-3.5 w-3.5" />
                              ) : null}
                              {product.is_hamper_eligible ? 'Eligible' : 'Excluded'}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>
      )}

      {/* CREATE / EDIT BOX MODAL */}
      <Dialog
        open={isBoxModalOpen}
        onOpenChange={(open) => {
          if (!open) handleCloseBoxModal();
          else setIsBoxModalOpen(true);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingBox ? 'Edit Hamper Box' : 'Create New Hamper Box'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure box capacity, dimensions, pricing, stock, and boutique presentation image.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={boxForm.handleSubmit(onSubmitBox)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Box Name</label>
                <Input
                  value={boxForm.watch('name')}
                  onChange={(e) => handleBoxNameAutoSlug(e.target.value)}
                  placeholder="e.g. Royal Flamingo Chest"
                  error={boxForm.formState.errors.name?.message}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">URL Slug</label>
                <Input
                  {...boxForm.register('slug')}
                  placeholder="royal-flamingo-chest"
                  error={boxForm.formState.errors.slug?.message}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Description</label>
              <textarea
                rows={3}
                {...boxForm.register('description')}
                placeholder="Describe box finish, lining, and clasp details..."
                className="w-full rounded-2xl border border-flamingo-200 bg-white px-4 py-2.5 text-sm text-boutique-text focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-400"
              />
              {boxForm.formState.errors.description && (
                <p className="text-xs text-red-600">
                  {boxForm.formState.errors.description.message}
                </p>
              )}
            </div>

            {/* Box Image Upload + URL Fallback */}
            <div className="space-y-2 rounded-2xl border border-flamingo-100 bg-flamingo-50/40 p-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-boutique-text">
                  Hamper Box Image
                </label>
                <span className="text-[10px] text-boutique-muted">
                  JPEG, PNG, or WebP (max 5 MB)
                </span>
              </div>

              {currentBoxImageUrl && (
                <div className="flex items-center gap-3 rounded-2xl border border-flamingo-200 bg-white p-2.5">
                  <img
                    src={currentBoxImageUrl}
                    alt={boxForm.watch('name') || 'Box preview'}
                    className="h-14 w-14 rounded-xl object-cover border border-flamingo-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-boutique-text">
                      Box Thumbnail Preview
                    </p>
                    <p className="text-[10px] text-boutique-muted truncate">
                      {currentBoxImageUrl}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => boxForm.setValue('image_url', '', { shouldDirty: true })}
                    aria-label="Remove box image"
                    className="text-rose-accent hover:bg-rose-50 gap-1"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              )}

              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-flamingo-300 bg-white px-4 py-3.5 text-center cursor-pointer hover:bg-flamingo-50/50 transition-colors">
                {isUploadingBoxImage ? (
                  <span className="flex items-center gap-2 text-xs font-semibold text-rose-accent">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading hamper box image...
                  </span>
                ) : (
                  <span className="flex items-center gap-2 text-xs font-semibold text-boutique-text">
                    <Upload className="h-4 w-4 text-rose-accent" />
                    Upload Box Image
                  </span>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Upload Box Image"
                  disabled={isUploadingBoxImage || isSavingBox}
                  onChange={(e) => void handleBoxImageUpload(e)}
                  className="sr-only"
                />
              </label>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-boutique-muted">
                  Or paste image URL (optional)
                </label>
                <Input {...boxForm.register('image_url')} placeholder="https://..." />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Box Price (₹)</label>
                <Input
                  type="number"
                  {...boxForm.register('price')}
                  error={boxForm.formState.errors.price?.message}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Max Capacity</label>
                <Input
                  type="number"
                  {...boxForm.register('max_items')}
                  error={boxForm.formState.errors.max_items?.message}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Stock Qty</label>
                <Input
                  type="number"
                  {...boxForm.register('stock_quantity')}
                  error={boxForm.formState.errors.stock_quantity?.message}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Dimensions</label>
                <Input {...boxForm.register('dimensions')} placeholder="30 × 24 × 12 cm" />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Badge</label>
                <Input {...boxForm.register('badge')} placeholder="Luxury Edition" />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Display Order</label>
                <Input type="number" {...boxForm.register('display_order')} />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
              <input
                type="checkbox"
                {...boxForm.register('is_active')}
                className="h-4 w-4 accent-rose-accent"
              />
              <span>Active in Hamper Studio</span>
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={handleCloseBoxModal}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="luxury"
                size="sm"
                disabled={isSavingBox || isUploadingBoxImage}
              >
                {isUploadingBoxImage
                  ? 'Uploading...'
                  : isSavingBox
                  ? 'Saving...'
                  : editingBox
                  ? 'Save Box Changes'
                  : 'Create Box'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* CREATE / EDIT ADD-ON MODAL */}
      <Dialog
        open={isAddonModalOpen}
        onOpenChange={(open) => {
          if (!open) handleCloseAddonModal();
          else setIsAddonModalOpen(true);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingAddon ? 'Edit Hamper Add-on' : 'Create New Hamper Add-on'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Manage satin ribbons, greeting cards, wraps, and botanical accents.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={addonForm.handleSubmit(onSubmitAddon)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Add-on Name</label>
                <Input
                  {...addonForm.register('name')}
                  placeholder="e.g. Gold Foil Velvet Ribbon"
                  error={addonForm.formState.errors.name?.message}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Add-on Type</label>
                <select
                  {...addonForm.register('addon_type')}
                  className="flex h-11 w-full rounded-2xl border border-flamingo-200 bg-white px-4 py-2 text-sm text-boutique-text focus-visible:border-flamingo-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flamingo-400"
                >
                  {ADDON_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Description</label>
              <textarea
                rows={2}
                {...addonForm.register('description')}
                placeholder="Describe this wrapping detail..."
                className="w-full rounded-2xl border border-flamingo-200 bg-white px-4 py-2.5 text-sm text-boutique-text focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-400"
              />
            </div>

            {/* Add-on Image Upload + URL Fallback */}
            <div className="space-y-2 rounded-2xl border border-flamingo-100 bg-flamingo-50/40 p-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-boutique-text">
                  Add-on Image (Optional)
                </label>
                <span className="text-[10px] text-boutique-muted">
                  JPEG, PNG, or WebP (max 5 MB)
                </span>
              </div>

              {currentAddonImageUrl && (
                <div className="flex items-center gap-3 rounded-2xl border border-flamingo-200 bg-white p-2.5">
                  <img
                    src={currentAddonImageUrl}
                    alt={addonForm.watch('name') || 'Add-on preview'}
                    className="h-14 w-14 rounded-xl object-cover border border-flamingo-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-boutique-text">
                      Add-on Thumbnail Preview
                    </p>
                    <p className="text-[10px] text-boutique-muted truncate">
                      {currentAddonImageUrl}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => addonForm.setValue('image_url', '', { shouldDirty: true })}
                    aria-label="Remove add-on image"
                    className="text-rose-accent hover:bg-rose-50 gap-1"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              )}

              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-flamingo-300 bg-white px-4 py-3.5 text-center cursor-pointer hover:bg-flamingo-50/50 transition-colors">
                {isUploadingAddonImage ? (
                  <span className="flex items-center gap-2 text-xs font-semibold text-rose-accent">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading add-on image...
                  </span>
                ) : (
                  <span className="flex items-center gap-2 text-xs font-semibold text-boutique-text">
                    <Upload className="h-4 w-4 text-rose-accent" />
                    Upload Add-on Image
                  </span>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Upload Add-on Image"
                  disabled={isUploadingAddonImage || isSavingAddon}
                  onChange={(e) => void handleAddonImageUpload(e)}
                  className="sr-only"
                />
              </label>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-boutique-muted">
                  Or paste image URL (optional)
                </label>
                <Input {...addonForm.register('image_url')} placeholder="https://..." />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Price (₹)</label>
                <Input
                  type="number"
                  {...addonForm.register('price')}
                  error={addonForm.formState.errors.price?.message}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Display Order</label>
                <Input type="number" {...addonForm.register('display_order')} />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
              <input
                type="checkbox"
                {...addonForm.register('is_active')}
                className="h-4 w-4 accent-rose-accent"
              />
              <span>Active in Hamper Studio</span>
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" size="sm" onClick={handleCloseAddonModal}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="luxury"
                size="sm"
                disabled={isSavingAddon || isUploadingAddonImage}
              >
                {isUploadingAddonImage
                  ? 'Uploading...'
                  : isSavingAddon
                  ? 'Saving...'
                  : editingAddon
                  ? 'Save Add-on Changes'
                  : 'Create Add-on'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
