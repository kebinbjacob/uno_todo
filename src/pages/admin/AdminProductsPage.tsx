import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Search,
  AlertTriangle,
  Sparkles,
  Upload,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Star,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/use-toast';
import {
  useProducts,
  useCategories,
  useCustomizationTemplates,
  catalogKeys,
} from '@/hooks/useCatalog';
import { adminService } from '@/services/adminService';
import { storageService } from '@/services/storageService';
import { formatPrice } from '@/lib/utils';
import { BRAND_IDENTITY } from '@/types/brand';
import type { CatalogProduct, CustomizationField, ProductVariant } from '@/types/catalog';

const productSchema = z.object({
  name: z.string().min(2, 'Product name is required'),
  slug: z.string().min(2, 'Slug is required'),
  category_id: z.string().min(1, 'Category is required'),
  sku: z.string().min(1, 'SKU is required'),
  base_price: z.coerce.number().min(0, 'Price must be 0 or higher'),
  compare_at_price: z.coerce.number().min(0).optional(),
  stock_quantity: z.coerce.number().int().min(0),
  low_stock_threshold: z.coerce.number().int().min(0),
  description: z.string().min(10, 'Description should be at least 10 characters'),
  images_csv: z.string().optional(),
  variants_csv: z.string().optional(),
  features_csv: z.string().optional(),
  badge: z.string().optional(),
  is_active: z.boolean(),
  is_featured: z.boolean(),
  is_customizable: z.boolean(),
  is_hamper_eligible: z.boolean(),
});

type ProductFormValues = z.infer<typeof productSchema>;

export function parseImagesCsv(csv?: string): string[] {
  if (!csv) return [];

  const segments = csv.split(',');
  const result: string[] = [];
  let current = '';

  const startsNewUrl = (trimmedSegment: string, isBase64DataUri: boolean): boolean => {
    if (/^(?:https?:\/\/|data:)/i.test(trimmedSegment)) {
      return true;
    }
    if (!isBase64DataUri && /^(?:\/(?!9j\/)|\.\.?\/)/i.test(trimmedSegment)) {
      return true;
    }
    if (
      isBase64DataUri &&
      /^(?:\/(?!9j\/)|\.\.?\/)[^\s]*\.[a-zA-Z0-9]{2,5}(?:[?#].*)?$/i.test(trimmedSegment)
    ) {
      return true;
    }
    return false;
  };

  for (let i = 0; i < segments.length; i += 1) {
    const seg = segments[i];
    const currentTrimmed = current.trim();
    const segTrimmed = seg.trim();

    if (!currentTrimmed) {
      current = seg;
      continue;
    }

    const isDataUri = /^data:/i.test(currentTrimmed);
    if (!isDataUri) {
      result.push(currentTrimmed);
      current = seg;
      continue;
    }

    // Inside a data: URI — the first comma separates metadata from payload
    const firstCommaIdx = currentTrimmed.indexOf(',');
    if (firstCommaIdx === -1) {
      current = `${current},${seg}`;
      continue;
    }

    const header = currentTrimmed.slice(0, firstCommaIdx);
    const isBase64DataUri = /;base64$/i.test(header);

    if (segTrimmed === '' && (isBase64DataUri || i === segments.length - 1)) {
      result.push(currentTrimmed);
      current = '';
      continue;
    }

    if (startsNewUrl(segTrimmed, isBase64DataUri)) {
      result.push(currentTrimmed);
      current = seg;
    } else {
      current = `${current},${seg}`;
    }
  }

  const finalTrimmed = current.trim();
  if (finalTrimmed) {
    result.push(finalTrimmed);
  }

  return result;
}

export const AdminProductsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const { data: products = [], isLoading } = useProducts({}, true);
  const { data: categories = [] } = useCategories(true);
  const { data: templates = [] } = useCustomizationTemplates();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CatalogProduct | null>(null);
  const [selectedTemplateKeys, setSelectedTemplateKeys] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImages, setIsUploadingImages] = useState(false);
  const [productImages, setProductImages] = useState<string[]>([]);
  const productImagesRef = useRef<string[]>([]);
  const initialImagesRef = useRef<string[]>([]);
  const sessionUploadedUrlsRef = useRef<string[]>([]);
  const modalSessionIdRef = useRef(0);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      modalSessionIdRef.current += 1;
    };
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema) as never,
    defaultValues: {
      name: '',
      slug: '',
      category_id: categories[0]?.id || '',
      sku: '',
      base_price: 999,
      compare_at_price: 0,
      stock_quantity: 10,
      low_stock_threshold: 5,
      description: '',
      images_csv: '',
      variants_csv: '',
      features_csv: '',
      badge: '',
      is_active: true,
      is_featured: false,
      is_customizable: false,
      is_hamper_eligible: true,
    },
  });

  const currentCategoryId = watch('category_id');

  useEffect(() => {
    if (isModalOpen && !editingProduct && !currentCategoryId && categories.length > 0) {
      setValue('category_id', categories[0].id);
    }
  }, [isModalOpen, editingProduct, currentCategoryId, categories, setValue]);

  const filteredProducts = products.filter((p) => {
    if (categoryFilter !== 'all' && p.category_id !== categoryFilter) return false;
    if (lowStockOnly && p.stock_quantity > p.low_stock_threshold) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.category_name && p.category_name.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const lowStockCount = products.filter(
    (p) => p.stock_quantity <= p.low_stock_threshold
  ).length;

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
  };

  const syncImages = (next: string[]) => {
    productImagesRef.current = next;
    setProductImages(next);
    setValue('images_csv', next.join(', '), { shouldDirty: true });
  };

  const cleanupOrphanedUploads = async (urlsToDelete: string[]) => {
    if (urlsToDelete.length === 0) return;
    await Promise.allSettled(
      urlsToDelete.map((u) => storageService.deleteProductAssetIfOwned(u))
    );
  };

  const openCreateModal = () => {
    modalSessionIdRef.current += 1;
    setIsUploadingImages(false);
    setEditingProduct(null);
    setSelectedTemplateKeys([]);
    productImagesRef.current = [];
    initialImagesRef.current = [];
    sessionUploadedUrlsRef.current = [];
    setProductImages([]);
    reset({
      name: '',
      slug: '',
      category_id: categories[0]?.id || '',
      sku: `UNO-${Math.floor(1000 + Math.random() * 9000)}`,
      base_price: 999,
      compare_at_price: 0,
      stock_quantity: 15,
      low_stock_threshold: 5,
      description: '',
      images_csv: '',
      variants_csv: '',
      features_csv: '',
      badge: '',
      is_active: true,
      is_featured: false,
      is_customizable: false,
      is_hamper_eligible: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (product: CatalogProduct) => {
    modalSessionIdRef.current += 1;
    setIsUploadingImages(false);
    setEditingProduct(product);
    setSelectedTemplateKeys(
      product.customization_fields.map((f) => f.field_key)
    );
    const existingImages = product.images || [];
    productImagesRef.current = existingImages;
    initialImagesRef.current = existingImages;
    sessionUploadedUrlsRef.current = [];
    setProductImages(existingImages);
    reset({
      name: product.name,
      slug: product.slug,
      category_id: product.category_id,
      sku: product.sku,
      base_price: product.base_price,
      compare_at_price: product.compare_at_price || 0,
      stock_quantity: product.stock_quantity,
      low_stock_threshold: product.low_stock_threshold,
      description: product.description,
      images_csv: existingImages.join(', '),
      variants_csv: product.variants
        .map((v) => (v.price_delta ? `${v.label}:${v.price_delta}` : v.label))
        .join(', '),
      features_csv: product.features.join(', '),
      badge: product.badge || '',
      is_active: product.is_active,
      is_featured: product.is_featured,
      is_customizable: product.is_customizable,
      is_hamper_eligible: product.is_hamper_eligible,
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    modalSessionIdRef.current += 1;
    setIsUploadingImages(false);
    const unsaved = sessionUploadedUrlsRef.current.filter(
      (u) => !initialImagesRef.current.includes(u)
    );
    if (unsaved.length > 0) {
      void cleanupOrphanedUploads(unsaved);
    }
    sessionUploadedUrlsRef.current = [];
    setIsModalOpen(false);
  };

  const handleProductImagesUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const uploadSessionId = modalSessionIdRef.current;
    setIsUploadingImages(true);
    const uploadedUrls: string[] = [];
    const failedMessages: string[] = [];

    try {
      for (const file of files) {
        if (uploadSessionId !== modalSessionIdRef.current || !isMountedRef.current) {
          break;
        }
        try {
          const uploaded = await storageService.uploadProductAsset(file, 'products');
          if (uploadSessionId !== modalSessionIdRef.current || !isMountedRef.current) {
            void storageService.deleteProductAssetIfOwned(uploaded.publicUrl).catch(() => {});
            break;
          }
          uploadedUrls.push(uploaded.publicUrl);
        } catch (err) {
          if (uploadSessionId !== modalSessionIdRef.current || !isMountedRef.current) {
            break;
          }
          failedMessages.push(
            err instanceof Error ? err.message : `Failed to upload ${file.name}`
          );
        }
      }

      if (uploadSessionId !== modalSessionIdRef.current || !isMountedRef.current) {
        if (uploadedUrls.length > 0) {
          void cleanupOrphanedUploads(uploadedUrls);
        }
        return;
      }

      if (uploadedUrls.length > 0) {
        const next = [...productImagesRef.current, ...uploadedUrls];
        sessionUploadedUrlsRef.current = [
          ...sessionUploadedUrlsRef.current,
          ...uploadedUrls,
        ];
        syncImages(next);
      }

      if (failedMessages.length > 0) {
        toast({
          title: 'Image Upload Failed',
          description: failedMessages[0],
          variant: 'destructive',
        });
      }
    } finally {
      if (isMountedRef.current && uploadSessionId === modalSessionIdRef.current) {
        setIsUploadingImages(false);
      }
      e.target.value = '';
    }
  };

  const handleRemoveImage = (index: number) => {
    syncImages(productImages.filter((_, i) => i !== index));
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= productImages.length) return;
    const next = [...productImages];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    syncImages(next);
  };

  const handleSetPrimaryImage = (index: number) => {
    if (index <= 0 || index >= productImages.length) return;
    const next = [...productImages];
    const [selected] = next.splice(index, 1);
    next.unshift(selected);
    syncImages(next);
  };

  const handleNameAutoSlug = (val: string) => {
    setValue('name', val);
    if (!editingProduct) {
      setValue(
        'slug',
        val
          .toLowerCase()
          .trim()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '')
      );
    }
  };

  const toggleTemplateKey = (key: string) => {
    setSelectedTemplateKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const onSubmit = async (values: ProductFormValues) => {
    setIsSaving(true);
    try {
      const images =
        productImagesRef.current.length > 0
          ? productImagesRef.current
          : parseImagesCsv(values.images_csv);

      const variants: ProductVariant[] = values.variants_csv
        ? values.variants_csv
            .split(',')
            .map((entry) => entry.trim())
            .filter(Boolean)
            .map((entry, idx) => {
              const [labelPart, deltaPart] = entry.split(':');
              return {
                id: `var-${idx}-${labelPart.toLowerCase().replace(/[^a-z0-9]/g, '')}`,
                label: labelPart.trim(),
                price_delta: deltaPart ? Number(deltaPart.trim()) || 0 : 0,
              };
            })
        : [];

      const features = values.features_csv
        ? values.features_csv
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const attachedFields: CustomizationField[] = templates
        .filter((t) => selectedTemplateKeys.includes(t.field_key))
        .map((t) => ({
          id: t.id,
          field_key: t.field_key,
          field_label: t.field_label,
          field_type: t.field_type,
          placeholder: t.placeholder,
          helper_text: t.helper_text,
          options: t.options,
          max_length: t.max_length,
          price_delta: t.price_delta,
          is_required: t.is_required,
        }));

      await adminService.saveProduct({
        id: editingProduct?.id,
        category_id: values.category_id,
        name: values.name,
        slug: values.slug,
        sku: values.sku,
        base_price: values.base_price,
        compare_at_price:
          values.compare_at_price && values.compare_at_price > 0
            ? values.compare_at_price
            : null,
        stock_quantity: values.stock_quantity,
        low_stock_threshold: values.low_stock_threshold,
        description: values.description,
        images,
        variants,
        features,
        badge: values.badge?.trim() || null,
        is_active: values.is_active,
        is_featured: values.is_featured,
        is_customizable: values.is_customizable || attachedFields.length > 0,
        customization_fields: attachedFields,
        is_hamper_eligible: values.is_hamper_eligible,
      });

      const removedOrphaned = Array.from(
        new Set([...initialImagesRef.current, ...sessionUploadedUrlsRef.current])
      ).filter((u) => !images.includes(u));

      if (removedOrphaned.length > 0) {
        void cleanupOrphanedUploads(removedOrphaned);
      }

      sessionUploadedUrlsRef.current = [];
      initialImagesRef.current = images;

      await invalidateAll();
      toast({
        title: editingProduct ? 'Product Updated' : 'Product Created',
        description: `${values.name} saved to catalog.`,
        variant: 'success',
      });
      setIsModalOpen(false);
    } catch (err) {
      toast({
        title: 'Save Failed',
        description: err instanceof Error ? err.message : 'Unable to save product.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleStockStep = async (product: CatalogProduct, delta: number) => {
    try {
      await adminService.adjustStock(product.id, product.stock_quantity + delta);
      await invalidateAll();
    } catch (err) {
      toast({
        title: 'Inventory Update Failed',
        description: err instanceof Error ? err.message : 'Error updating stock.',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (product: CatalogProduct) => {
    try {
      await adminService.deleteProduct(product.id);
      await invalidateAll();
      toast({ title: 'Product Deleted', description: `${product.name} removed.` });
    } catch (err) {
      toast({
        title: 'Delete Failed',
        description: err instanceof Error ? err.message : 'Unable to delete product.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-boutique-text flex items-center gap-2">
            <Package className="h-6 w-6 text-rose-accent" />
            Products & Inventory Control
          </h2>
          <p className="text-xs text-boutique-muted mt-0.5">
            Manage products, variants, stock levels, hamper eligibility, and personalization fields.
          </p>
        </div>

        <Button variant="luxury" size="sm" onClick={openCreateModal} className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add New Product
        </Button>
      </div>

      {/* Filters Bar */}
      <Card className="p-4 border-flamingo-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative w-full sm:w-64">
            <input
              type="text"
              placeholder="Search name or SKU..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-9 pl-9 pr-3 rounded-xl border border-flamingo-200 bg-flamingo-50/40 text-xs focus:bg-white focus:outline-none focus:ring-2 focus:ring-flamingo-300"
            />
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-boutique-light" />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 rounded-xl border border-flamingo-200 bg-white text-xs"
          >
            <option value="all">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setLowStockOnly(!lowStockOnly)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              lowStockOnly
                ? 'bg-amber-50 border-amber-400 text-amber-800'
                : 'bg-white border-flamingo-200 text-boutique-muted'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
            Low Stock Alerts ({lowStockCount})
          </button>
        </div>

        <span className="text-xs font-semibold text-boutique-muted">
          Showing {filteredProducts.length} of {products.length} products
        </span>
      </Card>

      {/* Products Table */}
      {isLoading ? (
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
                  <th className="py-3.5 px-4">Inventory</th>
                  <th className="py-3.5 px-4">Flags</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-flamingo-100/70">
                {filteredProducts.map((p) => {
                  const isLow = p.stock_quantity <= p.low_stock_threshold;
                  return (
                    <tr key={p.id} className="hover:bg-flamingo-50/30">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.images[0] || BRAND_IDENTITY.logoUrl}
                            alt={p.name}
                            className="h-11 w-11 rounded-xl object-cover border border-flamingo-100 shrink-0"
                          />
                          <div>
                            <div className="font-semibold text-boutique-text line-clamp-1">
                              {p.name}
                            </div>
                            <div className="text-[10px] font-mono text-boutique-light">
                              {p.sku}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-boutique-muted">
                        {p.category_name || 'Unassigned'}
                      </td>
                      <td className="py-3 px-4 font-bold text-rose-accent">
                        {formatPrice(p.base_price)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleStockStep(p, -1)}
                            className="px-2 py-0.5 rounded-lg border border-flamingo-200 hover:bg-flamingo-50 font-bold"
                          >
                            -1
                          </button>
                          <span
                            className={`px-2 py-0.5 rounded-lg font-bold ${
                              p.stock_quantity === 0
                                ? 'bg-rose-100 text-rose-accent'
                                : isLow
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {p.stock_quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleStockStep(p, 1)}
                            className="px-2 py-0.5 rounded-lg border border-flamingo-200 hover:bg-flamingo-50 font-bold"
                          >
                            +1
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleStockStep(p, 5)}
                            className="px-2 py-0.5 rounded-lg border border-flamingo-200 hover:bg-flamingo-50 text-[10px] font-semibold"
                          >
                            +5
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          <Badge
                            variant={p.is_active ? 'success' : 'outline'}
                            className="text-[10px] py-0"
                          >
                            {p.is_active ? 'Live' : 'Draft'}
                          </Badge>
                          {p.is_customizable && (
                            <Badge variant="primary" className="text-[10px] py-0">
                              <Sparkles className="h-2.5 w-2.5 mr-0.5" /> Custom
                            </Badge>
                          )}
                          {p.is_hamper_eligible && (
                            <Badge variant="gold" className="text-[10px] py-0">
                              Hamper
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(p)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleDelete(p)}
                            className="text-rose-accent hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Product Create / Edit Modal */}
      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => {
          if (!open) handleCloseModal();
          else setIsModalOpen(true);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? 'Edit Boutique Product' : 'Add New Boutique Product'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Configure pricing, inventory, variants, and attached personalization fields.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Product Name</label>
                <Input
                  value={watch('name')}
                  onChange={(e) => handleNameAutoSlug(e.target.value)}
                  error={errors.name?.message}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">URL Slug</label>
                <Input {...register('slug')} error={errors.slug?.message} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Category</label>
                <select
                  {...register('category_id')}
                  className="w-full h-11 rounded-2xl border border-flamingo-200 bg-white px-3 text-sm"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">SKU Code</label>
                <Input {...register('sku')} error={errors.sku?.message} />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Base Price (₹)</label>
                <Input type="number" {...register('base_price')} error={errors.base_price?.message} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Compare At (₹)</label>
                <Input type="number" {...register('compare_at_price')} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Stock Qty</label>
                <Input type="number" {...register('stock_quantity')} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Low Alert At</label>
                <Input type="number" {...register('low_stock_threshold')} />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Description</label>
              <textarea
                rows={3}
                {...register('description')}
                className="w-full rounded-2xl border border-flamingo-200 bg-white px-4 py-2.5 text-sm focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-400"
              />
              {errors.description && (
                <p className="text-xs text-red-600">{errors.description.message}</p>
              )}
            </div>

            {/* Product Multi-Image Upload + Reorderable Thumbnails + URL Fallback */}
            <div className="space-y-3 rounded-2xl border border-flamingo-100 bg-flamingo-50/40 p-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-boutique-text">
                  Product Images
                </label>
                <span className="text-[10px] text-boutique-muted">
                  JPEG, PNG, or WebP (max 5 MB each) • First image is Primary
                </span>
              </div>

              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-flamingo-300 bg-white px-4 py-4 text-center cursor-pointer hover:bg-flamingo-50/50 transition-colors">
                {isUploadingImages ? (
                  <span className="flex items-center gap-2 text-xs font-semibold text-rose-accent">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading product images...
                  </span>
                ) : (
                  <span className="flex items-center gap-2 text-xs font-semibold text-boutique-text">
                    <Upload className="h-4 w-4 text-rose-accent" />
                    Upload Product Images (multi-select supported)
                  </span>
                )}
                <input
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Upload Product Images"
                  disabled={isUploadingImages || isSaving}
                  onChange={(e) => void handleProductImagesUpload(e)}
                  className="sr-only"
                />
              </label>

              {productImages.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {productImages.map((imgUrl, idx) => (
                    <div
                      key={`${idx}-${imgUrl.slice(0, 32)}`}
                      className="rounded-2xl border border-flamingo-200 bg-white p-2 space-y-2"
                    >
                      <div className="relative aspect-square rounded-xl overflow-hidden bg-flamingo-50">
                        <img
                          src={imgUrl}
                          alt={`Product preview ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        {idx === 0 && (
                          <Badge
                            variant="primary"
                            className="absolute top-1.5 left-1.5 text-[10px] py-0 px-1.5"
                          >
                            Primary
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-0.5">
                          {idx > 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleSetPrimaryImage(idx)}
                              title="Set Primary"
                              aria-label={`Set image ${idx + 1} as primary`}
                              className="h-7 px-1.5 text-[10px]"
                            >
                              <Star className="h-3 w-3 text-rose-accent" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={idx === 0}
                            onClick={() => handleMoveImage(idx, -1)}
                            title="Move Left"
                            aria-label={`Move image ${idx + 1} left`}
                            className="h-7 px-1.5"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={idx === productImages.length - 1}
                            onClick={() => handleMoveImage(idx, 1)}
                            title="Move Right"
                            aria-label={`Move image ${idx + 1} right`}
                            className="h-7 px-1.5"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRemoveImage(idx)}
                          title="Remove Image"
                          aria-label={`Remove image ${idx + 1}`}
                          className="h-7 px-1.5 text-rose-accent hover:bg-rose-50"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold">
                    Image URLs (comma separated fallback)
                  </label>
                  <Input
                    {...register('images_csv', {
                      onChange: (e) => {
                        const parsed = parseImagesCsv(e.target.value);
                        productImagesRef.current = parsed;
                        setProductImages(parsed);
                      },
                    })}
                    placeholder="https://..., https://..."
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">Badge Label (optional)</label>
                  <Input {...register('badge')} placeholder="Artisan Made, New Arrival..." />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">
                  Variants (Label:PriceDelta, comma separated)
                </label>
                <Input
                  {...register('variants_csv')}
                  placeholder="Small:0, Medium:0, Large:150"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Key Features (comma separated)</label>
                <Input
                  {...register('features_csv')}
                  placeholder="Organic Cotton, Gift Box Included"
                />
              </div>
            </div>

            {/* Attach Customization Fields */}
            <div className="p-4 rounded-2xl bg-flamingo-50/60 border border-flamingo-200 space-y-2">
              <label className="text-xs font-bold text-rose-accent block">
                Attach Personalization Fields
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {templates.map((t) => {
                  const checked = selectedTemplateKeys.includes(t.field_key);
                  return (
                    <label
                      key={t.id}
                      className="flex items-center justify-between p-2.5 rounded-xl bg-white border border-flamingo-100 text-xs cursor-pointer"
                    >
                      <span className="flex items-center gap-2 font-medium">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleTemplateKey(t.field_key)}
                          className="h-4 w-4 accent-rose-accent"
                        />
                        {t.name}
                      </span>
                      <span className="text-[10px] font-semibold text-rose-accent">
                        {t.price_delta > 0 ? `+₹${t.price_delta}` : 'Free'}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input type="checkbox" {...register('is_active')} className="h-4 w-4 accent-rose-accent" />
                <span>Active on Storefront</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input type="checkbox" {...register('is_featured')} className="h-4 w-4 accent-rose-accent" />
                <span>Featured Product</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input type="checkbox" {...register('is_customizable')} className="h-4 w-4 accent-rose-accent" />
                <span>Customizable</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input type="checkbox" {...register('is_hamper_eligible')} className="h-4 w-4 accent-rose-accent" />
                <span>Hamper Eligible</span>
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCloseModal}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="luxury"
                size="sm"
                disabled={isSaving || isUploadingImages}
              >
                {isUploadingImages
                  ? 'Uploading Images...'
                  : isSaving
                  ? 'Saving...'
                  : editingProduct
                  ? 'Update Product'
                  : 'Create Product'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
