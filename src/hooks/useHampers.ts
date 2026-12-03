import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { hamperService } from '@/services/hamperService';
import type { HamperAddon, HamperBox, SavedHamper } from '@/types/hamper';

export const hamperKeys = {
  all: ['hampers'] as const,
  boxes: (includeInactive = false) => ['hampers', 'boxes', includeInactive] as const,
  addons: (includeInactive = false) => ['hampers', 'addons', includeInactive] as const,
  fillers: (includeOutOfStock = false) => ['hampers', 'fillers', includeOutOfStock] as const,
  saved: ['hampers', 'saved'] as const,
};

export function useHamperBoxes(includeInactive = false) {
  return useQuery({
    queryKey: hamperKeys.boxes(includeInactive),
    queryFn: () => hamperService.getHamperBoxes(includeInactive),
  });
}

export function useHamperAddons(includeInactive = false) {
  return useQuery({
    queryKey: hamperKeys.addons(includeInactive),
    queryFn: () => hamperService.getHamperAddons(includeInactive),
  });
}

export function useHamperFillers(includeOutOfStock = false) {
  return useQuery({
    queryKey: hamperKeys.fillers(includeOutOfStock),
    queryFn: () => hamperService.getEligibleFillers(includeOutOfStock),
  });
}

export function useSavedHampers(enabled = true) {
  return useQuery({
    queryKey: hamperKeys.saved,
    queryFn: () => hamperService.getSavedHampers(),
    enabled,
  });
}

export function useSaveHamperBox() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<HamperBox, 'id'> & { id?: string }) =>
      hamperService.saveHamperBox(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hamperKeys.all });
    },
  });
}

export function useDeleteHamperBox() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hamperService.deleteHamperBox(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hamperKeys.all });
    },
  });
}

export function useSaveHamperAddon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Omit<HamperAddon, 'id'> & { id?: string }) =>
      hamperService.saveHamperAddon(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hamperKeys.all });
    },
  });
}

export function useDeleteHamperAddon() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hamperService.deleteHamperAddon(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hamperKeys.all });
    },
  });
}

export function useSaveCustomHamper() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (
      payload: Omit<
        SavedHamper,
        'id' | 'customer_id' | 'created_at' | 'updated_at'
      > & { id?: string }
    ) => hamperService.saveCustomHamper(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hamperKeys.saved });
    },
  });
}

export function useDeleteSavedHamper() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => hamperService.deleteSavedHamper(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: hamperKeys.saved });
    },
  });
}
