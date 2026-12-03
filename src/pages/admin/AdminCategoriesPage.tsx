import React, { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Pencil, Trash2, Layers, Eye, EyeOff, Upload, Loader2, X } from 'lucide-react';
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
import { useCategories, useProducts, catalogKeys } from '@/hooks/useCatalog';
import { adminService } from '@/services/adminService';
import { storageService } from '@/services/storageService';
import type { CatalogCategory } from '@/types/catalog';

const categorySchema = z.object({
  name: z.string().min(2, 'Category name is required'),
  slug: z.string().min(2, 'Slug is required'),
  description: z.string().min(4, 'Short description is required'),
  icon_name: z.string().default('Gift'),
  image_url: z.string().optional().nullable(),
  display_order: z.coerce.number().int().min(0),
  is_featured: z.boolean(),
  is_active: z.boolean(),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

export const AdminCategoriesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: categories = [], isLoading } = useCategories(true);
  const { data: products = [] } = useProducts({}, true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CatalogCategory | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const initialImageRef = useRef<string | null>(null);
  const sessionUploadedRef = useRef<string | null>(null);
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
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema) as never,
    defaultValues: {
      name: '',
      slug: '',
      description: '',
      icon_name: 'Gift',
      image_url: '',
      display_order: categories.length + 1,
      is_featured: false,
      is_active: true,
    },
  });

  const currentImageUrl = (watch('image_url') || '').trim();

  const openCreateModal = () => {
    modalSessionIdRef.current += 1;
    setIsUploadingImage(false);
    setEditingCategory(null);
    initialImageRef.current = null;
    sessionUploadedRef.current = null;
    reset({
      name: '',
      slug: '',
      description: '',
      icon_name: 'Gift',
      image_url: '',
      display_order: categories.length + 1,
      is_featured: false,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEditModal = (cat: CatalogCategory) => {
    modalSessionIdRef.current += 1;
    setIsUploadingImage(false);
    setEditingCategory(cat);
    const existingImage = cat.image_url || '';
    initialImageRef.current = existingImage || null;
    sessionUploadedRef.current = null;
    reset({
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      icon_name: cat.icon_name || 'Gift',
      image_url: existingImage,
      display_order: cat.display_order,
      is_featured: cat.is_featured,
      is_active: cat.is_active,
    });
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    modalSessionIdRef.current += 1;
    setIsUploadingImage(false);
    const unsavedUpload = sessionUploadedRef.current;
    if (unsavedUpload && unsavedUpload !== initialImageRef.current) {
      void storageService.deleteProductAssetIfOwned(unsavedUpload).catch(() => {});
    }
    sessionUploadedRef.current = null;
    setIsModalOpen(false);
  };

  const handleCategoryImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadSessionId = modalSessionIdRef.current;
    setIsUploadingImage(true);
    try {
      const uploaded = await storageService.uploadProductAsset(file, 'categories');
      if (uploadSessionId !== modalSessionIdRef.current || !isMountedRef.current) {
        void storageService.deleteProductAssetIfOwned(uploaded.publicUrl).catch(() => {});
        return;
      }
      const previousSessionUpload = sessionUploadedRef.current;
      if (
        previousSessionUpload &&
        previousSessionUpload !== initialImageRef.current &&
        previousSessionUpload !== uploaded.publicUrl
      ) {
        void storageService.deleteProductAssetIfOwned(previousSessionUpload).catch(() => {});
      }
      sessionUploadedRef.current = uploaded.publicUrl;
      setValue('image_url', uploaded.publicUrl, { shouldDirty: true });
    } catch (err) {
      if (uploadSessionId !== modalSessionIdRef.current || !isMountedRef.current) {
        return;
      }
      toast({
        title: 'Image Upload Failed',
        description:
          err instanceof Error ? err.message : 'Unable to upload category image.',
        variant: 'destructive',
      });
    } finally {
      if (isMountedRef.current && uploadSessionId === modalSessionIdRef.current) {
        setIsUploadingImage(false);
      }
      e.target.value = '';
    }
  };

  const handleRemoveCategoryImage = () => {
    setValue('image_url', '', { shouldDirty: true });
  };

  const handleNameAutoSlug = (val: string) => {
    setValue('name', val);
    if (!editingCategory) {
      const auto = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setValue('slug', auto);
    }
  };

  const invalidateAll = async () => {
    await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
  };

  const onSubmit = async (values: CategoryFormValues) => {
    setIsSaving(true);
    try {
      const normalizedImageUrl = values.image_url?.trim() || null;
      await adminService.saveCategory({
        ...values,
        image_url: normalizedImageUrl,
        id: editingCategory?.id,
      });

      const candidates = Array.from(
        new Set([initialImageRef.current, sessionUploadedRef.current])
      ).filter((u): u is string => Boolean(u && u !== normalizedImageUrl));

      if (candidates.length > 0) {
        void Promise.allSettled(
          candidates.map((u) => storageService.deleteProductAssetIfOwned(u))
        );
      }

      sessionUploadedRef.current = null;
      initialImageRef.current = normalizedImageUrl;

      await invalidateAll();
      toast({
        title: editingCategory ? 'Category Updated' : 'Category Created',
        description: `${values.name} is now synchronized across the storefront.`,
        variant: 'success',
      });
      setIsModalOpen(false);
    } catch (err) {
      toast({
        title: 'Failed to save category',
        description: err instanceof Error ? err.message : 'Unknown error',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleActive = async (cat: CatalogCategory) => {
    try {
      await adminService.saveCategory({ ...cat, is_active: !cat.is_active });
      await invalidateAll();
      toast({
        title: cat.is_active ? 'Category Hidden' : 'Category Activated',
        description: `${cat.name} visibility updated.`,
      });
    } catch (err) {
      toast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update status',
        variant: 'destructive',
      });
    }
  };

  const handleDelete = async (cat: CatalogCategory) => {
    try {
      await adminService.deleteCategory(cat.id);
      await invalidateAll();
      toast({
        title: 'Category Deleted',
        description: `${cat.name} was removed.`,
      });
    } catch (err) {
      toast({
        title: 'Cannot Delete Category',
        description: err instanceof Error ? err.message : 'Unable to delete category',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-boutique-text flex items-center gap-2">
            <Layers className="h-6 w-6 text-rose-accent" />
            Dynamic Category Management
          </h2>
          <p className="text-xs text-boutique-muted mt-0.5">
            Create, organize, and toggle visibility for all UNO TODO storefront collections.
          </p>
        </div>

        <Button variant="luxury" size="sm" onClick={openCreateModal} className="gap-1.5">
          <Plus className="h-4 w-4" />
          Add New Category
        </Button>
      </div>

      {isLoading ? (
        <div className="h-64 rounded-3xl bg-white border border-flamingo-100 animate-pulse" />
      ) : (
        <Card className="border-flamingo-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-flamingo-50/70 border-b border-flamingo-100 text-[11px] uppercase tracking-wider text-rose-accent">
                <tr>
                  <th className="py-3.5 px-4">Order</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4">Products</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-flamingo-100/70">
                {categories.map((cat) => {
                  const productCount = products.filter(
                    (p) => p.category_id === cat.id
                  ).length;

                  return (
                    <tr key={cat.id} className="hover:bg-flamingo-50/30 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-boutique-muted">
                        #{cat.display_order}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {cat.image_url ? (
                            <img
                              src={cat.image_url}
                              alt={cat.name}
                              className="h-10 w-10 rounded-xl object-cover border border-flamingo-100 shrink-0"
                            />
                          ) : (
                            <div className="h-10 w-10 rounded-xl bg-flamingo-50 border border-flamingo-100 flex items-center justify-center text-rose-accent shrink-0">
                              <Layers className="h-4 w-4" />
                            </div>
                          )}
                          <div>
                            <div className="font-semibold text-boutique-text">{cat.name}</div>
                            <div className="text-[11px] text-boutique-muted line-clamp-1 max-w-xs">
                              {cat.description}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-boutique-muted">
                        /category/{cat.slug}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-boutique-text">
                        {productCount}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <Badge
                            variant={cat.is_active ? 'success' : 'outline'}
                            className="text-[10px] py-0"
                          >
                            {cat.is_active ? 'Active' : 'Hidden'}
                          </Badge>
                          {cat.is_featured && (
                            <Badge variant="primary" className="text-[10px] py-0">
                              Featured
                            </Badge>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void toggleActive(cat)}
                            title={cat.is_active ? 'Hide Category' : 'Activate Category'}
                          >
                            {cat.is_active ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditModal(cat)}
                            title="Edit Category"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => void handleDelete(cat)}
                            className="text-rose-accent hover:bg-rose-50"
                            title="Delete Category"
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

      {/* Create / Edit Category Modal */}
      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => {
          if (!open) handleCloseModal();
          else setIsModalOpen(true);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? 'Edit Category' : 'Create New Category'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Active categories automatically appear in storefront navigation and filters.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Category Name</label>
                <Input
                  value={watch('name')}
                  onChange={(e) => handleNameAutoSlug(e.target.value)}
                  placeholder="e.g. Floral Resin Art"
                  error={errors.name?.message}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">URL Slug</label>
                <Input
                  {...register('slug')}
                  placeholder="floral-resin-art"
                  error={errors.slug?.message}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Description</label>
              <textarea
                rows={3}
                {...register('description')}
                placeholder="Describe this boutique collection..."
                className="w-full rounded-2xl border border-flamingo-200 bg-white px-4 py-2.5 text-sm text-boutique-text focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-400"
              />
              {errors.description && (
                <p className="text-xs text-red-600">{errors.description.message}</p>
              )}
            </div>

            {/* Category Image Upload + Optional URL Fallback */}
            <div className="space-y-2 rounded-2xl border border-flamingo-100 bg-flamingo-50/40 p-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-boutique-text">
                  Category Image
                </label>
                <span className="text-[10px] text-boutique-muted">
                  JPEG, PNG, or WebP (max 5 MB)
                </span>
              </div>

              {currentImageUrl && (
                <div className="flex items-center gap-3 rounded-2xl border border-flamingo-200 bg-white p-2.5">
                  <img
                    src={currentImageUrl}
                    alt={watch('name') || 'Category preview'}
                    className="h-14 w-14 rounded-xl object-cover border border-flamingo-100 shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-boutique-text">
                      Category Thumbnail Preview
                    </p>
                    <p className="text-[10px] text-boutique-muted truncate">
                      {currentImageUrl}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleRemoveCategoryImage}
                    aria-label="Remove category image"
                    className="text-rose-accent hover:bg-rose-50 gap-1"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </Button>
                </div>
              )}

              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-flamingo-300 bg-white px-4 py-3.5 text-center cursor-pointer hover:bg-flamingo-50/50 transition-colors">
                {isUploadingImage ? (
                  <span className="flex items-center gap-2 text-xs font-semibold text-rose-accent">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Uploading category image...
                  </span>
                ) : (
                  <span className="flex items-center gap-2 text-xs font-semibold text-boutique-text">
                    <Upload className="h-4 w-4 text-rose-accent" />
                    Upload Category Image
                  </span>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  aria-label="Upload Category Image"
                  disabled={isUploadingImage || isSaving}
                  onChange={(e) => void handleCategoryImageUpload(e)}
                  className="sr-only"
                />
              </label>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-boutique-muted">
                  Or paste image URL (optional)
                </label>
                <Input
                  {...register('image_url')}
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Display Order</label>
                <Input type="number" {...register('display_order')} />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Icon Key</label>
                <Input {...register('icon_name')} placeholder="Gift, Palette, Shirt..." />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  {...register('is_active')}
                  className="h-4 w-4 accent-rose-accent"
                />
                <span>Active on Storefront</span>
              </label>

              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  {...register('is_featured')}
                  className="h-4 w-4 accent-rose-accent"
                />
                <span>Featured Collection</span>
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
                disabled={isSaving || isUploadingImage}
              >
                {isUploadingImage
                  ? 'Uploading...'
                  : isSaving
                  ? 'Saving...'
                  : editingCategory
                  ? 'Save Changes'
                  : 'Create Category'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
