import { useQuery } from '@tanstack/react-query';
import { catalogService } from '@/services/catalogService';
import { adminService } from '@/services/adminService';
import type { CatalogFilters } from '@/types/catalog';

export const catalogKeys = {
  all: ['catalog'] as const,
  categories: (includeInactive = false) => ['catalog', 'categories', includeInactive] as const,
  products: (filters: CatalogFilters = {}, includeInactive = false) =>
    ['catalog', 'products', filters, includeInactive] as const,
  product: (slug: string) => ['catalog', 'product', slug] as const,
  banners: (includeInactive = false) => ['catalog', 'banners', includeInactive] as const,
  settings: ['catalog', 'settings'] as const,
  templates: ['admin', 'customization_templates'] as const,
  discounts: ['admin', 'discounts'] as const,
};

export function useCategories(includeInactive = false) {
  return useQuery({
    queryKey: catalogKeys.categories(includeInactive),
    queryFn: () => catalogService.getCategories(includeInactive),
  });
}

export function useProducts(filters: CatalogFilters = {}, includeInactive = false) {
  return useQuery({
    queryKey: catalogKeys.products(filters, includeInactive),
    queryFn: () => catalogService.getProducts(filters, includeInactive),
  });
}

export function useProductBySlug(slug: string) {
  return useQuery({
    queryKey: catalogKeys.product(slug),
    queryFn: () => catalogService.getProductBySlug(slug),
    enabled: Boolean(slug),
  });
}

export function useBanners(includeInactive = false) {
  return useQuery({
    queryKey: catalogKeys.banners(includeInactive),
    queryFn: () => catalogService.getBanners(includeInactive),
  });
}

export function useStoreSettings() {
  return useQuery({
    queryKey: catalogKeys.settings,
    queryFn: () => catalogService.getStoreSettings(),
  });
}

export function useCustomizationTemplates() {
  return useQuery({
    queryKey: catalogKeys.templates,
    queryFn: () => adminService.getCustomizationTemplates(),
  });
}

export function useDiscountCodes() {
  return useQuery({
    queryKey: catalogKeys.discounts,
    queryFn: () => adminService.getDiscounts(),
  });
}
