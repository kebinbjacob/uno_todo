import React, { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sliders, Plus, Pencil, Trash2, Sparkles } from 'lucide-react';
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
import { useCustomizationTemplates, catalogKeys } from '@/hooks/useCatalog';
import { adminService } from '@/services/adminService';
import { formatPrice } from '@/lib/utils';
import type { CustomizationTemplate, CustomizationFieldType } from '@/types/catalog';

const templateSchema = z.object({
  name: z.string().min(2, 'Template name is required'),
  field_key: z.string().min(2, 'Field key is required'),
  field_label: z.string().min(2, 'Customer-facing label is required'),
  field_type: z.enum(['text', 'textarea', 'select', 'color', 'image_upload', 'checkbox']),
  placeholder: z.string().optional(),
  helper_text: z.string().optional(),
  options_csv: z.string().optional(),
  max_length: z.coerce.number().int().min(0).optional(),
  price_delta: z.coerce.number().min(0),
  is_required: z.boolean(),
  is_active: z.boolean(),
});

type TemplateFormValues = z.infer<typeof templateSchema>;

export const AdminCustomizationPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: templates = [], isLoading } = useCustomizationTemplates();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<CustomizationTemplate | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema) as never,
    defaultValues: {
      name: '',
      field_key: '',
      field_label: '',
      field_type: 'text',
      placeholder: '',
      helper_text: '',
      options_csv: '',
      max_length: 40,
      price_delta: 0,
      is_required: false,
      is_active: true,
    },
  });

  const activeFieldType = watch('field_type') as CustomizationFieldType;

  const openCreate = () => {
    setEditingTemplate(null);
    reset({
      name: '',
      field_key: '',
      field_label: '',
      field_type: 'text',
      placeholder: '',
      helper_text: '',
      options_csv: '',
      max_length: 40,
      price_delta: 0,
      is_required: false,
      is_active: true,
    });
    setIsModalOpen(true);
  };

  const openEdit = (tmpl: CustomizationTemplate) => {
    setEditingTemplate(tmpl);
    reset({
      name: tmpl.name,
      field_key: tmpl.field_key,
      field_label: tmpl.field_label,
      field_type: tmpl.field_type,
      placeholder: tmpl.placeholder || '',
      helper_text: tmpl.helper_text || '',
      options_csv: tmpl.options?.join(', ') || '',
      max_length: tmpl.max_length || 0,
      price_delta: tmpl.price_delta,
      is_required: tmpl.is_required,
      is_active: tmpl.is_active,
    });
    setIsModalOpen(true);
  };

  const onSubmit = async (values: TemplateFormValues) => {
    setIsSaving(true);
    try {
      const options = values.options_csv
        ? values.options_csv
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

      await adminService.saveCustomizationTemplate({
        id: editingTemplate?.id,
        name: values.name,
        field_key: values.field_key,
        field_label: values.field_label,
        field_type: values.field_type,
        placeholder: values.placeholder,
        helper_text: values.helper_text,
        options,
        max_length: values.max_length && values.max_length > 0 ? values.max_length : undefined,
        price_delta: values.price_delta,
        is_required: values.is_required,
        is_active: values.is_active,
      });

      await queryClient.invalidateQueries({ queryKey: catalogKeys.templates });
      toast({
        title: editingTemplate ? 'Customization Template Updated' : 'Template Created',
        description: `${values.name} is ready to attach to products.`,
        variant: 'success',
      });
      setIsModalOpen(false);
    } catch (err) {
      toast({
        title: 'Save Failed',
        description: err instanceof Error ? err.message : 'Unable to save template.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (tmpl: CustomizationTemplate) => {
    try {
      await adminService.deleteCustomizationTemplate(tmpl.id);
      await queryClient.invalidateQueries({ queryKey: catalogKeys.templates });
      toast({ title: 'Template Removed', description: `${tmpl.name} deleted.` });
    } catch (err) {
      toast({
        title: 'Delete Failed',
        description: err instanceof Error ? err.message : 'Unable to delete template.',
        variant: 'destructive',
      });
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-boutique-text flex items-center gap-2">
            <Sliders className="h-6 w-6 text-rose-accent" />
            Product Customization Configurator
          </h2>
          <p className="text-xs text-boutique-muted mt-0.5">
            Define reusable personalization inputs (engraving, monograms, private photo uploads, and custom surcharges).
          </p>
        </div>

        <Button variant="luxury" size="sm" onClick={openCreate} className="gap-1.5">
          <Plus className="h-4 w-4" />
          New Customization Field
        </Button>
      </div>

      {isLoading ? (
        <div className="h-48 rounded-3xl bg-white border border-flamingo-100 animate-pulse" />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {templates.map((tmpl) => (
            <Card key={tmpl.id} className="p-5 border-flamingo-100 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-rose-accent" />
                    <h3 className="font-serif text-base font-bold text-boutique-text">
                      {tmpl.name}
                    </h3>
                  </div>
                  <p className="text-[11px] font-mono text-boutique-light mt-0.5">
                    key: {tmpl.field_key} • type: {tmpl.field_type}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(tmpl)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleDelete(tmpl)}
                    className="text-rose-accent hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              <div className="text-xs text-boutique-muted space-y-1">
                <p>
                  <strong>Customer Label:</strong> {tmpl.field_label}
                </p>
                {tmpl.helper_text && <p>{tmpl.helper_text}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-flamingo-100">
                <Badge variant={tmpl.price_delta > 0 ? 'primary' : 'outline'}>
                  {tmpl.price_delta > 0 ? `+${formatPrice(tmpl.price_delta)} surcharge` : 'Complimentary'}
                </Badge>
                {tmpl.is_required && <Badge variant="accent">Required</Badge>}
                <Badge variant={tmpl.is_active ? 'success' : 'secondary'}>
                  {tmpl.is_active ? 'Active' : 'Inactive'}
                </Badge>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? 'Edit Customization Field' : 'Create Customization Field'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Attach these personalization rules to any customizable product. Surcharges are validated server-side.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Template Name</label>
                <Input
                  {...register('name')}
                  placeholder="e.g. Gold Foil Engraving"
                  error={errors.name?.message}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Field Key (snake_case)</label>
                <Input
                  {...register('field_key')}
                  placeholder="gold_foil_text"
                  error={errors.field_key?.message}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Customer Label</label>
                <Input
                  {...register('field_label')}
                  placeholder="Enter text for gold foil"
                  error={errors.field_label?.message}
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Input Type</label>
                <select
                  {...register('field_type')}
                  className="w-full h-11 rounded-2xl border border-flamingo-200 bg-white px-3 text-sm"
                >
                  <option value="text">Single-line Text</option>
                  <option value="textarea">Multi-line Note</option>
                  <option value="select">Dropdown Select</option>
                  <option value="image_upload">Private Photo Upload</option>
                  <option value="checkbox">Checkbox Add-on</option>
                </select>
              </div>
            </div>

            {activeFieldType === 'select' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold">Dropdown Options (comma separated)</label>
                <Input
                  {...register('options_csv')}
                  placeholder="Script Serif, Modern Sans, Royal Calligraphy"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Extra Charge (₹)</label>
                <Input type="number" {...register('price_delta')} />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold">Max Characters (optional)</label>
                <Input type="number" {...register('max_length')} />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Helper Text</label>
              <Input
                {...register('helper_text')}
                placeholder="Shown beneath the input to guide the customer"
              />
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  {...register('is_required')}
                  className="h-4 w-4 accent-rose-accent"
                />
                <span>Required Field</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  {...register('is_active')}
                  className="h-4 w-4 accent-rose-accent"
                />
                <span>Active</span>
              </label>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="luxury" size="sm" disabled={isSaving}>
                {isSaving ? 'Saving...' : 'Save Template'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
