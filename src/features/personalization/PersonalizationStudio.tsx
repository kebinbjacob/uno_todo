import React, { useState } from 'react';
import { Upload, X, Lock, Sparkles, CheckCircle2, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { formatPrice } from '@/lib/utils';
import { storageService } from '@/services/storageService';
import type { CustomizationField } from '@/types/catalog';

interface PersonalizationStudioProps {
  fields: CustomizationField[];
  values: Record<string, string | boolean>;
  errors?: Record<string, string>;
  onChange: (fieldKey: string, value: string | boolean) => void;
  onPhotoUploaded?: (fieldKey: string, objectPath: string, previewUrl: string) => void;
}

export const PersonalizationStudio: React.FC<PersonalizationStudioProps> = ({
  fields,
  values,
  errors = {},
  onChange,
  onPhotoUploaded,
}) => {
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [previews, setPreviews] = useState<Record<string, { url: string; fileName: string }>>({});

  if (!fields || fields.length === 0) {
    return null;
  }

  const handleFileChange = async (
    field: CustomizationField,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingKey(field.field_key);
    setUploadErrors((prev) => ({ ...prev, [field.field_key]: '' }));

    try {
      const uploaded = await storageService.uploadPrivateCustomizationImage(file);
      setPreviews((prev) => ({
        ...prev,
        [field.field_key]: { url: uploaded.previewUrl, fileName: uploaded.fileName },
      }));
      onChange(field.field_key, uploaded.objectPath);
      if (onPhotoUploaded) {
        onPhotoUploaded(field.field_key, uploaded.objectPath, uploaded.previewUrl);
      }
    } catch (err) {
      setUploadErrors((prev) => ({
        ...prev,
        [field.field_key]: err instanceof Error ? err.message : 'Upload failed.',
      }));
    } finally {
      setUploadingKey(null);
    }
  };

  const clearPhoto = (fieldKey: string) => {
    setPreviews((prev) => {
      const next = { ...prev };
      delete next[fieldKey];
      return next;
    });
    onChange(fieldKey, '');
  };

  return (
    <div className="rounded-3xl border border-flamingo-200 bg-flamingo-50/40 p-5 space-y-4">
      <div className="flex items-center justify-between border-b border-flamingo-100 pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-rose-accent" />
          <h3 className="font-serif text-base font-bold text-boutique-text">
            Personalize This Creation
          </h3>
        </div>
        <Badge variant="outline" className="text-[10px]">
          Bespoke Studio
        </Badge>
      </div>

      <div className="space-y-4">
        {fields.map((field) => {
          const val = values[field.field_key];
          const fieldError = errors[field.field_key] || uploadErrors[field.field_key];

          return (
            <div key={field.id || field.field_key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`custom-${field.field_key}`}
                  className="text-xs font-semibold text-boutique-text flex items-center gap-1.5"
                >
                  <span>{field.field_label}</span>
                  {field.is_required && (
                    <span className="text-rose-accent font-bold">*</span>
                  )}
                </label>

                {field.price_delta > 0 && (
                  <Badge variant="default" className="text-[10px] py-0 px-2">
                    +{formatPrice(field.price_delta)}
                  </Badge>
                )}
              </div>

              {field.field_type === 'text' && (
                <div>
                  <Input
                    id={`custom-${field.field_key}`}
                    type="text"
                    value={typeof val === 'string' ? val : ''}
                    onChange={(e) => onChange(field.field_key, e.target.value)}
                    placeholder={field.placeholder || ''}
                    maxLength={field.max_length || 120}
                    error={fieldError}
                  />
                  {field.max_length && (
                    <p className="text-[10px] text-boutique-light text-right mt-1">
                      {(typeof val === 'string' ? val.length : 0)} / {field.max_length} chars
                    </p>
                  )}
                </div>
              )}

              {field.field_type === 'textarea' && (
                <div>
                  <textarea
                    id={`custom-${field.field_key}`}
                    rows={3}
                    value={typeof val === 'string' ? val : ''}
                    onChange={(e) => onChange(field.field_key, e.target.value)}
                    placeholder={field.placeholder || ''}
                    maxLength={field.max_length || 300}
                    className="w-full rounded-2xl border border-flamingo-200 bg-white px-4 py-2.5 text-sm text-boutique-text placeholder:text-boutique-light focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-400 transition-all"
                  />
                  {fieldError && (
                    <p className="text-xs font-medium text-red-600 mt-1">{fieldError}</p>
                  )}
                </div>
              )}

              {field.field_type === 'select' && (
                <div>
                  <select
                    id={`custom-${field.field_key}`}
                    value={typeof val === 'string' ? val : ''}
                    onChange={(e) => onChange(field.field_key, e.target.value)}
                    className="w-full h-11 rounded-2xl border border-flamingo-200 bg-white px-4 text-sm text-boutique-text focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-400"
                  >
                    <option value="">Select an option...</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                  {fieldError && (
                    <p className="text-xs font-medium text-red-600 mt-1">{fieldError}</p>
                  )}
                </div>
              )}

              {field.field_type === 'checkbox' && (
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-flamingo-200 cursor-pointer text-xs font-medium text-boutique-text">
                  <input
                    id={`custom-${field.field_key}`}
                    type="checkbox"
                    checked={Boolean(val)}
                    onChange={(e) => onChange(field.field_key, e.target.checked)}
                    className="h-4 w-4 rounded accent-rose-accent"
                  />
                  <span>{field.placeholder || field.field_label}</span>
                </label>
              )}

              {field.field_type === 'image_upload' && (
                <div className="space-y-2">
                  {previews[field.field_key] ? (
                    <div className="flex items-center gap-3 p-3 rounded-2xl bg-white border border-flamingo-200">
                      <img
                        src={previews[field.field_key].url}
                        alt="Uploaded personalization preview"
                        className="h-16 w-16 rounded-xl object-cover border border-flamingo-100 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-boutique-text truncate flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          {previews[field.field_key].fileName}
                        </p>
                        <p className="text-[10px] text-boutique-muted flex items-center gap-1 mt-0.5">
                          <Lock className="h-3 w-3 text-rose-accent" />
                          Private storage path secured
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => clearPhoto(field.field_key)}
                        className="p-1.5 rounded-xl text-boutique-muted hover:text-rose-accent hover:bg-flamingo-50"
                        aria-label="Remove uploaded image"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor={`custom-${field.field_key}`}
                      className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-flamingo-300 bg-white hover:bg-flamingo-50/50 cursor-pointer transition-colors text-center space-y-1.5"
                    >
                      {uploadingKey === field.field_key ? (
                        <>
                          <Loader2 className="h-6 w-6 text-rose-accent animate-spin" />
                          <span className="text-xs font-semibold text-rose-accent">
                            Securing your photo upload...
                          </span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-6 w-6 text-rose-accent" />
                          <span className="text-xs font-semibold text-boutique-text">
                            Click to upload JPEG, PNG, or WebP (max 5 MB)
                          </span>
                          <span className="text-[10px] text-boutique-muted flex items-center gap-1">
                            <Lock className="h-3 w-3" /> Private bucket with authorized signed URLs
                          </span>
                        </>
                      )}
                      <input
                        id={`custom-${field.field_key}`}
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => void handleFileChange(field, e)}
                      />
                    </label>
                  )}

                  {fieldError && (
                    <p className="text-xs font-medium text-red-600">{fieldError}</p>
                  )}
                </div>
              )}

              {field.helper_text && (
                <p className="text-[11px] text-boutique-muted">{field.helper_text}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
