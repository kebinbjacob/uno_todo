import { supabase, isSupabaseConfigured } from '@/lib/supabase';

const MAX_UPLOAD_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const PRODUCT_ASSETS_BUCKET = 'product-assets';

export interface UploadedPrivateAsset {
  objectPath: string;
  previewUrl: string;
  fileName: string;
  isPrivateSigned: boolean;
}

export type UploadedCustomizationAsset = UploadedPrivateAsset;

export interface UploadedAsset {
  objectPath: string;
  publicUrl: string;
  fileName: string;
}

export type UploadedProductAsset = UploadedAsset;

export function validateImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return 'Please upload a JPEG, PNG, or WebP image file.';
  }
  if (file.size <= 0) {
    return 'Image file must not be empty.';
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    return 'Image file size must be 5 MB or smaller.';
  }
  return null;
}

function getFileExtension(file: File): string {
  if (file.type === 'image/png') return 'png';
  if (file.type === 'image/webp') return 'webp';
  return 'jpg';
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

async function createPreviewUrl(file: File): Promise<string> {
  if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
    return URL.createObjectURL(file);
  }
  return readFileAsDataUrl(file);
}

export const storageService = {
  async uploadProductAsset(
    file: File,
    folder: 'products' | 'categories' | 'hampers' = 'products'
  ): Promise<UploadedAsset> {
    const validationError = validateImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    const ext = getFileExtension(file);
    const randomSuffix =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID().slice(0, 8)
        : Math.random().toString(36).slice(2, 10);
    const objectPath = `${folder}/${Date.now()}-${randomSuffix}.${ext}`;

    if (!isSupabaseConfigured()) {
      const dataUrl = await readFileAsDataUrl(file);
      return {
        objectPath,
        publicUrl: dataUrl,
        fileName: file.name,
      };
    }

    const { error: uploadError } = await supabase.storage
      .from(PRODUCT_ASSETS_BUCKET)
      .upload(objectPath, file, {
        cacheControl: '3600',
        upsert: false,
        contentType: file.type,
      });

    if (uploadError) {
      if (
        uploadError.message.toLowerCase().includes('row-level security') ||
        uploadError.message.toLowerCase().includes('policy') ||
        uploadError.message.toLowerCase().includes('unauthorized')
      ) {
        throw new Error(
          'Admin authentication is required to upload images to the product-assets bucket.'
        );
      }
      throw new Error(uploadError.message);
    }

    const { data: publicData } = supabase.storage
      .from(PRODUCT_ASSETS_BUCKET)
      .getPublicUrl(objectPath);

    return {
      objectPath,
      publicUrl: publicData.publicUrl,
      fileName: file.name,
    };
  },

  async deleteProductAssetIfOwned(publicUrl: string): Promise<void> {
    if (!isSupabaseConfigured()) return;
    const marker = `/storage/v1/object/public/${PRODUCT_ASSETS_BUCKET}/`;
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return;

    const rawPath = publicUrl.slice(idx + marker.length);
    let objectPath: string;
    try {
      objectPath = decodeURIComponent(rawPath);
    } catch {
      return;
    }
    if (!objectPath) return;

    await supabase.storage.from(PRODUCT_ASSETS_BUCKET).remove([objectPath]);
  },

  async uploadPrivateCustomizationImage(file: File): Promise<UploadedPrivateAsset> {
    const validationError = validateImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    if (!isSupabaseConfigured()) {
      const previewUrl = await createPreviewUrl(file);
      return {
        objectPath: `dev-private/customer-customizations/${Date.now()}-${file.name}`,
        previewUrl,
        fileName: file.name,
        isPrivateSigned: false,
      };
    }

    // Production path: request signed upload URL from Edge Function for private bucket
    const { data: uploadMeta, error: fnError } = await supabase.functions.invoke(
      'signed-upload-url',
      {
        body: {
          action: 'create_upload',
          bucket: 'customer-customizations',
          fileName: file.name,
          contentType: file.type,
        },
      }
    );

    if (fnError || !uploadMeta?.signedUploadUrl) {
      throw new Error(fnError?.message || 'Unable to authorize private image upload.');
    }

    const uploadResp = await fetch(uploadMeta.signedUploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type,
      },
      body: file,
    });

    if (!uploadResp.ok) {
      throw new Error('Failed to upload image to private storage.');
    }

    const previewUrl = await createPreviewUrl(file);
    return {
      objectPath: uploadMeta.objectPath,
      previewUrl,
      fileName: file.name,
      isPrivateSigned: true,
    };
  },

  async uploadPaymentProof(file: File, scopePrefix?: string): Promise<UploadedPrivateAsset> {
    const validationError = validateImageFile(file);
    if (validationError) {
      throw new Error(validationError);
    }

    const cleanScope = scopePrefix?.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);

    if (!isSupabaseConfigured()) {
      const previewUrl = await createPreviewUrl(file);
      const scopedPart = cleanScope ? `${cleanScope}/` : '';
      return {
        objectPath: `dev-private/payment-proofs/${scopedPart}${Date.now()}-${file.name}`,
        previewUrl,
        fileName: file.name,
        isPrivateSigned: false,
      };
    }

    const { data: uploadMeta, error: fnError } = await supabase.functions.invoke(
      'signed-upload-url',
      {
        body: {
          action: 'create_upload',
          bucket: 'payment-proofs',
          fileName: file.name,
          contentType: file.type,
          ...(cleanScope ? { scopePrefix: cleanScope } : {}),
        },
      }
    );

    if (fnError || !uploadMeta?.signedUploadUrl) {
      throw new Error(fnError?.message || 'Unable to authorize payment proof upload.');
    }

    const uploadResp = await fetch(uploadMeta.signedUploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type,
      },
      body: file,
    });

    if (!uploadResp.ok) {
      throw new Error('Failed to upload payment proof to private storage.');
    }

    const previewUrl = await createPreviewUrl(file);
    return {
      objectPath: uploadMeta.objectPath,
      previewUrl,
      fileName: file.name,
      isPrivateSigned: true,
    };
  },

  async getSignedViewUrl(
    objectPath: string,
    bucket: 'customer-customizations' | 'payment-proofs' = 'customer-customizations'
  ): Promise<string> {
    if (!isSupabaseConfigured() || objectPath.startsWith('dev-private/')) {
      return objectPath;
    }

    const { data, error } = await supabase.functions.invoke('signed-upload-url', {
      body: {
        action: 'create_view',
        bucket,
        objectPath,
      },
    });

    if (error || !data?.signedUrl) {
      throw new Error(error?.message || 'Unable to retrieve authorized signed URL.');
    }

    return data.signedUrl;
  },
};
