import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const {
  mockIsSupabaseConfigured,
  mockFunctionsInvoke,
  mockStorageUpload,
  mockStorageGetPublicUrl,
  mockStorageRemove,
} = vi.hoisted(() => ({
  mockIsSupabaseConfigured: vi.fn(() => false),
  mockFunctionsInvoke: vi.fn(),
  mockStorageUpload: vi.fn(),
  mockStorageGetPublicUrl: vi.fn(),
  mockStorageRemove: vi.fn(),
}));

vi.mock('@/lib/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/supabase')>();
  return {
    ...actual,
    isSupabaseConfigured: () => mockIsSupabaseConfigured(),
    supabase: {
      ...actual.supabase,
      functions: {
        invoke: mockFunctionsInvoke,
      },
      storage: {
        from: () => ({
          upload: mockStorageUpload,
          getPublicUrl: mockStorageGetPublicUrl,
          remove: mockStorageRemove,
        }),
      },
    },
  };
});

import { resetDevStore } from '@/lib/devDemoStore';
import { storageService, validateImageFile } from '@/services/storageService';
import { adminService } from '@/services/adminService';
import { catalogService } from '@/services/catalogService';
import { AdminCategoriesPage } from '@/pages/admin/AdminCategoriesPage';
import { AdminProductsPage, parseImagesCsv } from '@/pages/admin/AdminProductsPage';
import { Toaster } from '@/components/ui/toaster';

function renderWithProviders(ui: React.ReactElement) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter>
        {ui}
        <Toaster />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('R1 / F3: storageService Extensions (Public Assets & Private Payment Proofs)', () => {
  const originalFetch = globalThis.fetch;
  const originalCreateObjectURL = URL.createObjectURL;

  beforeEach(() => {
    vi.clearAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(false);
    URL.createObjectURL = vi.fn(() => 'blob:mock-preview-url');
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    URL.createObjectURL = originalCreateObjectURL;
  });

  it('supports products, categories, and hampers folders in offline mode and rejects invalid files', async () => {
    const folders: Array<'products' | 'categories' | 'hampers'> = [
      'products',
      'categories',
      'hampers',
    ];

    for (const folder of folders) {
      const file = new File(['img-bytes'], `${folder}.png`, { type: 'image/png' });
      const res = await storageService.uploadProductAsset(file, folder);
      expect(res.objectPath.startsWith(`${folder}/`)).toBe(true);
      expect(res.publicUrl.startsWith('data:image/png;base64,')).toBe(true);
      expect(res.fileName).toBe(`${folder}.png`);
    }

    const badFile = new File(['doc'], 'manual.pdf', { type: 'application/pdf' });
    await expect(storageService.uploadProductAsset(badFile, 'hampers')).rejects.toThrow(
      /JPEG, PNG, or WebP/i
    );

    const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'big.jpg', {
      type: 'image/jpeg',
    });
    await expect(storageService.uploadProductAsset(oversized, 'products')).rejects.toThrow(
      /5 MB or smaller/i
    );
  });

  it('uploads hamper assets to product-assets bucket in Supabase mode', async () => {
    mockIsSupabaseConfigured.mockReturnValue(true);
    mockStorageUpload.mockResolvedValue({ error: null });
    mockStorageGetPublicUrl.mockImplementation((path: string) => ({
      data: {
        publicUrl: `https://proj.supabase.co/storage/v1/object/public/product-assets/${path}`,
      },
    }));

    const file = new File(['hamper-img'], 'hamper-box.webp', { type: 'image/webp' });
    const uploaded = await storageService.uploadProductAsset(file, 'hampers');

    expect(mockStorageUpload).toHaveBeenCalledTimes(1);
    const [uploadedPath, , uploadOptions] = mockStorageUpload.mock.calls[0];
    expect(String(uploadedPath).startsWith('hampers/')).toBe(true);
    expect(uploadOptions).toMatchObject({ contentType: 'image/webp' });
    expect(uploaded.publicUrl).toContain('/storage/v1/object/public/product-assets/hampers/');
  });

  it('uploads payment proof in offline mode with sanitized scopePrefix and rejects invalid files', async () => {
    const file = new File(['proof'], 'upi-receipt.jpg', { type: 'image/jpeg' });
    const res = await storageService.uploadPaymentProof(file, 'order 101/..');

    expect(res.isPrivateSigned).toBe(false);
    expect(res.objectPath.startsWith('dev-private/payment-proofs/order101/')).toBe(true);
    expect(res.previewUrl).toBe('blob:mock-preview-url');
    expect(res.fileName).toBe('upi-receipt.jpg');

    const badFile = new File(['bad'], 'receipt.txt', { type: 'text/plain' });
    await expect(storageService.uploadPaymentProof(badFile)).rejects.toThrow(
      /JPEG, PNG, or WebP/i
    );
  });

  it('uploads payment proof via signed-upload-url Edge Function in Supabase mode', async () => {
    mockIsSupabaseConfigured.mockReturnValue(true);
    mockFunctionsInvoke.mockResolvedValue({
      data: {
        objectPath: 'guest/ord-123/uuid.png',
        signedUploadUrl: 'https://storage.supabase.co/signed-put-url',
      },
      error: null,
    });
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const file = new File(['proof-png'], 'utr.png', { type: 'image/png' });
    const res = await storageService.uploadPaymentProof(file, 'ord-123');

    expect(mockFunctionsInvoke).toHaveBeenCalledWith('signed-upload-url', {
      body: {
        action: 'create_upload',
        bucket: 'payment-proofs',
        fileName: 'utr.png',
        contentType: 'image/png',
        scopePrefix: 'ord-123',
      },
    });
    expect(fetchMock).toHaveBeenCalledWith('https://storage.supabase.co/signed-put-url', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/png' },
      body: file,
    });
    expect(res).toEqual({
      objectPath: 'guest/ord-123/uuid.png',
      previewUrl: 'blob:mock-preview-url',
      fileName: 'utr.png',
      isPrivateSigned: true,
    });
  });

  it('resolves getSignedViewUrl offline and forwards bucket parameter in Supabase mode', async () => {
    const offlinePath = await storageService.getSignedViewUrl(
      'dev-private/payment-proofs/receipt.jpg',
      'payment-proofs'
    );
    expect(offlinePath).toBe('dev-private/payment-proofs/receipt.jpg');

    mockIsSupabaseConfigured.mockReturnValue(true);
    mockFunctionsInvoke.mockResolvedValue({
      data: { signedUrl: 'https://storage.supabase.co/signed-view-15m' },
      error: null,
    });

    const defaultBucketUrl = await storageService.getSignedViewUrl('user-1/photo.jpg');
    expect(defaultBucketUrl).toBe('https://storage.supabase.co/signed-view-15m');
    expect(mockFunctionsInvoke).toHaveBeenNthCalledWith(1, 'signed-upload-url', {
      body: {
        action: 'create_view',
        bucket: 'customer-customizations',
        objectPath: 'user-1/photo.jpg',
      },
    });

    const proofUrl = await storageService.getSignedViewUrl(
      'guest/proof.png',
      'payment-proofs'
    );
    expect(proofUrl).toBe('https://storage.supabase.co/signed-view-15m');
    expect(mockFunctionsInvoke).toHaveBeenNthCalledWith(2, 'signed-upload-url', {
      body: {
        action: 'create_view',
        bucket: 'payment-proofs',
        objectPath: 'guest/proof.png',
      },
    });
  });

  it('rejects 0-byte image files in validateImageFile and upload helpers', async () => {
    const emptyPng = new File([], 'empty.png', { type: 'image/png' });
    expect(validateImageFile(emptyPng)).toMatch(/must not be empty/i);
    await expect(storageService.uploadProductAsset(emptyPng, 'products')).rejects.toThrow(
      /must not be empty/i
    );
    await expect(storageService.uploadPaymentProof(emptyPng, 'ord-empty')).rejects.toThrow(
      /must not be empty/i
    );
  });

  it('safely ignores malformed percent-encoding in deleteProductAssetIfOwned without throwing URIError', async () => {
    mockIsSupabaseConfigured.mockReturnValue(true);
    mockStorageRemove.mockResolvedValue({ error: null });

    await expect(
      storageService.deleteProductAssetIfOwned(
        'https://proj.supabase.co/storage/v1/object/public/product-assets/products/100%bad.png'
      )
    ).resolves.toBeUndefined();
    expect(mockStorageRemove).not.toHaveBeenCalled();

    await storageService.deleteProductAssetIfOwned(
      'https://proj.supabase.co/storage/v1/object/public/product-assets/products/my%20file.png'
    );
    expect(mockStorageRemove).toHaveBeenCalledWith(['products/my file.png']);
  });
});

describe('R1 / F2: AdminCategoriesPage Image Upload Wiring & Edit Persistence', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(false);
    resetDevStore();
  });

  it('uploads category image, displays preview, saves image_url, and shows table thumbnail', async () => {
    const uploadSpy = vi.spyOn(storageService, 'uploadProductAsset');
    const saveSpy = vi.spyOn(adminService, 'saveCategory');

    renderWithProviders(<AdminCategoriesPage />);

    const addBtn = await screen.findByRole('button', { name: /Add New Category/i });
    fireEvent.click(addBtn);

    const nameInput = screen.getByPlaceholderText('e.g. Floral Resin Art');
    fireEvent.change(nameInput, { target: { value: 'Botanical Candles' } });

    const descInput = screen.getByPlaceholderText('Describe this boutique collection...');
    fireEvent.change(descInput, { target: { value: 'Hand-poured soy wax botanical candles.' } });

    const fileInput = screen.getByLabelText('Upload Category Image');
    const imageFile = new File(['cat-bytes'], 'candle-cat.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [imageFile] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(imageFile, 'categories');
    });

    const previewImg = await screen.findByAltText('Botanical Candles');
    expect(previewImg).toHaveAttribute('src', expect.stringContaining('data:image/png;base64,'));

    const submitBtn = screen.getByRole('button', { name: /Create Category/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalled();
    });

    const categories = await catalogService.getCategories(true);
    const created = categories.find((c) => c.slug === 'botanical-candles');
    expect(created).toBeDefined();
    expect(created?.image_url).toMatch(/^data:image\/png;base64,/);

    // Table thumbnail rendered after modal closes
    await waitFor(() => {
      const tableImgs = screen.getAllByAltText('Botanical Candles');
      expect(tableImgs.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('preserves existing image_url when editing a category without re-uploading (regression test)', async () => {
    const seeded = await adminService.saveCategory({
      name: 'Velvet Gift Boxes',
      slug: 'velvet-gift-boxes',
      description: 'Luxury velvet presentation boxes',
      icon_name: 'Gift',
      image_url: 'https://example.com/cat-existing.jpg',
      display_order: 20,
      is_featured: false,
      is_active: true,
    });

    renderWithProviders(<AdminCategoriesPage />);

    await screen.findByText('Velvet Gift Boxes');
    const editButtons = screen.getAllByTitle('Edit Category');
    const targetEditBtn = editButtons[editButtons.length - 1];
    fireEvent.click(targetEditBtn);

    const dialog = await screen.findByRole('dialog');
    const preview = within(dialog).getByAltText('Velvet Gift Boxes');
    expect(preview).toHaveAttribute('src', 'https://example.com/cat-existing.jpg');

    const descInput = screen.getByPlaceholderText('Describe this boutique collection...');
    fireEvent.change(descInput, { target: { value: 'Updated velvet keepsake boxes' } });

    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(async () => {
      const updatedList = await catalogService.getCategories(true);
      const updated = updatedList.find((c) => c.id === seeded.id);
      expect(updated?.description).toBe('Updated velvet keepsake boxes');
      expect(updated?.image_url).toBe('https://example.com/cat-existing.jpg');
    });
  });

  it('clears image_url when clicking Remove on an edited category and saving', async () => {
    const seeded = await adminService.saveCategory({
      name: 'Silk Ribbons',
      slug: 'silk-ribbons',
      description: 'Hand-dyed silk ribbons',
      icon_name: 'Gift',
      image_url: 'https://example.com/silk.jpg',
      display_order: 21,
      is_featured: false,
      is_active: true,
    });

    renderWithProviders(<AdminCategoriesPage />);
    await screen.findByText('Silk Ribbons');

    const editButtons = screen.getAllByTitle('Edit Category');
    fireEvent.click(editButtons[editButtons.length - 1]);

    const removeBtn = await screen.findByRole('button', { name: /Remove category image/i });
    fireEvent.click(removeBtn);

    fireEvent.click(screen.getByRole('button', { name: /Save Changes/i }));

    await waitFor(async () => {
      const updatedList = await catalogService.getCategories(true);
      const updated = updatedList.find((c) => c.id === seeded.id);
      expect(updated?.image_url).toBeNull();
    });
  });

  it('deletes orphaned upload and avoids mutating state when modal is cancelled mid-upload', async () => {
    let resolveUpload!: (val: { objectPath: string; publicUrl: string; fileName: string }) => void;
    const pendingUpload = new Promise<{ objectPath: string; publicUrl: string; fileName: string }>(
      (resolve) => {
        resolveUpload = resolve;
      }
    );

    const uploadSpy = vi
      .spyOn(storageService, 'uploadProductAsset')
      .mockReturnValue(pendingUpload);
    const deleteSpy = vi
      .spyOn(storageService, 'deleteProductAssetIfOwned')
      .mockResolvedValue(undefined);

    renderWithProviders(<AdminCategoriesPage />);
    const addBtn = await screen.findByRole('button', { name: /Add New Category/i });
    fireEvent.click(addBtn);

    const fileInput = screen.getByLabelText('Upload Category Image');
    const file = new File(['slow-cat'], 'slow-cat.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    const lateUrl =
      'https://proj.supabase.co/storage/v1/object/public/product-assets/categories/late-cat.png';
    resolveUpload({
      objectPath: 'categories/late-cat.png',
      publicUrl: lateUrl,
      fileName: 'slow-cat.png',
    });

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(lateUrl);
    });

    // Reopening modal starts clean without stale URL or stuck uploading state
    fireEvent.click(screen.getByRole('button', { name: /Add New Category/i }));
    const reopenedDialog = await screen.findByRole('dialog');
    expect(within(reopenedDialog).getByRole('button', { name: /Create Category/i })).toBeEnabled();
    expect(within(reopenedDialog).getByPlaceholderText('https://...')).toHaveValue('');
  });
});

describe('R1 / F1: AdminProductsPage Multi-Image Upload Wiring', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(false);
    resetDevStore();
  });

  it('uploads multiple product images, preserves intact data URLs without comma splitting, and persists', async () => {
    const uploadSpy = vi.spyOn(storageService, 'uploadProductAsset');
    const saveSpy = vi.spyOn(adminService, 'saveProduct');

    renderWithProviders(<AdminProductsPage />);

    await screen.findByText(/Artisan Embroidered Linen Tunic/i);
    const addBtn = screen.getByRole('button', { name: /Add New Product/i });
    fireEvent.click(addBtn);

    const dialog = await screen.findByRole('dialog');
    const textboxes = dialog.querySelectorAll('input:not([type="file"]):not([type="checkbox"]):not([type="number"])');
    // First text input in modal is Product Name
    fireEvent.change(textboxes[0], { target: { value: 'Flamingo Keepsake Frame' } });

    const textarea = dialog.querySelector('textarea')!;
    fireEvent.change(textarea, {
      target: { value: 'Handcrafted flamingo keepsake frame with pressed botanicals.' },
    });

    const fileInput = screen.getByLabelText('Upload Product Images');
    const file1 = new File(['img-one'], 'frame-1.jpg', { type: 'image/jpeg' });
    const file2 = new File(['img-two'], 'frame-2.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file1, file2] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(2);
      expect(uploadSpy).toHaveBeenNthCalledWith(1, file1, 'products');
      expect(uploadSpy).toHaveBeenNthCalledWith(2, file2, 'products');
    });

    expect(await screen.findByAltText('Product preview 1')).toBeInTheDocument();
    expect(await screen.findByAltText('Product preview 2')).toBeInTheDocument();
    expect(screen.getByText('Primary')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Create Product/i }));

    await waitFor(() => {
      expect(saveSpy).toHaveBeenCalledTimes(1);
    });

    const savedPayload = saveSpy.mock.calls[0][0];
    expect(savedPayload.images).toHaveLength(2);
    expect(savedPayload.images[0]).toMatch(/^data:image\/jpeg;base64,/);
    expect(savedPayload.images[1]).toMatch(/^data:image\/png;base64,/);

    const persisted = await catalogService.getProductBySlug('flamingo-keepsake-frame');
    expect(persisted?.images).toHaveLength(2);
  });

  it('shows destructive toast and adds no broken thumbnail when uploading an invalid file', async () => {
    renderWithProviders(<AdminProductsPage />);

    await screen.findByText(/Artisan Embroidered Linen Tunic/i);
    const addBtn = screen.getByRole('button', { name: /Add New Product/i });
    fireEvent.click(addBtn);

    const fileInput = screen.getByLabelText('Upload Product Images');
    const badFile = new File(['pdf'], 'invoice.pdf', { type: 'application/pdf' });
    fireEvent.change(fileInput, { target: { files: [badFile] } });

    expect(await screen.findByText(/Image Upload Failed/i)).toBeInTheDocument();
    expect(screen.queryByAltText('Product preview 1')).not.toBeInTheDocument();
  });

  it('supports set-primary, reorder, and remove on uploaded product images', async () => {
    renderWithProviders(<AdminProductsPage />);

    await screen.findByText(/Artisan Embroidered Linen Tunic/i);
    const addBtn = screen.getByRole('button', { name: /Add New Product/i });
    fireEvent.click(addBtn);

    const dialog = await screen.findByRole('dialog');
    const textboxes = dialog.querySelectorAll('input:not([type="file"]):not([type="checkbox"]):not([type="number"])');
    fireEvent.change(textboxes[0], { target: { value: 'Reordered Silk Scarf' } });

    const textarea = dialog.querySelector('textarea')!;
    fireEvent.change(textarea, {
      target: { value: 'Hand-painted boutique silk scarf in signature flamingo tones.' },
    });

    const csvInput = screen.getByPlaceholderText('https://..., https://...');
    fireEvent.change(csvInput, {
      target: { value: 'https://example.com/1.jpg, https://example.com/2.jpg, https://example.com/3.jpg' },
    });

    await screen.findByAltText('Product preview 3');

    // Move image 3 into primary slot (index 0)
    fireEvent.click(screen.getByRole('button', { name: 'Set image 3 as primary' }));
    // Remove image 2 (which is now 'https://example.com/1.jpg')
    fireEvent.click(screen.getByRole('button', { name: 'Remove image 2' }));

    fireEvent.click(screen.getByRole('button', { name: /Create Product/i }));

    await waitFor(async () => {
      const saved = await catalogService.getProductBySlug('reordered-silk-scarf');
      expect(saved?.images).toEqual([
        'https://example.com/3.jpg',
        'https://example.com/2.jpg',
      ]);
    });
  });

  it('persists comma-separated HTTPS URLs entered in URL fallback input without file upload', async () => {
    renderWithProviders(<AdminProductsPage />);

    await screen.findByText(/Artisan Embroidered Linen Tunic/i);
    const addBtn = screen.getByRole('button', { name: /Add New Product/i });
    fireEvent.click(addBtn);

    const dialog = await screen.findByRole('dialog');
    const textboxes = dialog.querySelectorAll('input:not([type="file"]):not([type="checkbox"]):not([type="number"])');
    fireEvent.change(textboxes[0], { target: { value: 'Fallback URL Necklace' } });

    const textarea = dialog.querySelector('textarea')!;
    fireEvent.change(textarea, {
      target: { value: 'Delicate rose gold plated keepsake necklace.' },
    });

    const csvInput = screen.getByPlaceholderText('https://..., https://...');
    fireEvent.change(csvInput, {
      target: { value: 'https://cdn.example.com/a.webp, https://cdn.example.com/b.webp' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Product/i }));

    await waitFor(async () => {
      const saved = await catalogService.getProductBySlug('fallback-url-necklace');
      expect(saved?.images).toEqual([
        'https://cdn.example.com/a.webp',
        'https://cdn.example.com/b.webp',
      ]);
    });
  });

  it('parseImagesCsv handles base64url, whitespace, RFC 2397 params, and SVG commas without placeholder tokens', () => {
    expect(
      parseImagesCsv('data:image/png;base64,abc-def_ghi==, https://example.com/ok.png')
    ).toEqual(['data:image/png;base64,abc-def_ghi==', 'https://example.com/ok.png']);

    expect(
      parseImagesCsv('data:image/png;charset=utf-8;base64,AAAA, https://example.com/ok.png')
    ).toEqual(['data:image/png;charset=utf-8;base64,AAAA', 'https://example.com/ok.png']);

    expect(
      parseImagesCsv(
        'data:image/svg+xml;utf8,<svg viewBox="0,0,10,10"></svg>, https://example.com/ok.png'
      )
    ).toEqual([
      'data:image/svg+xml;utf8,<svg viewBox="0,0,10,10"></svg>',
      'https://example.com/ok.png',
    ]);

    const spaceSeparated = parseImagesCsv(
      'data:image/png;base64,AAAA https://example.com/ok.png'
    );
    expect(spaceSeparated).toEqual([
      'data:image/png;base64,AAAA https://example.com/ok.png',
    ]);
    expect(spaceSeparated.join(',')).not.toContain('__DATA_URL_');

    expect(
      parseImagesCsv('data:image/jpeg;base64,/9j/ 4AAQ==, https://example.com/ok.png')
    ).toEqual(['data:image/jpeg;base64,/9j/ 4AAQ==', 'https://example.com/ok.png']);
  });

  it('persists base64url and SVG data URLs entered in images_csv without corruption', async () => {
    renderWithProviders(<AdminProductsPage />);

    await screen.findByText(/Artisan Embroidered Linen Tunic/i);
    fireEvent.click(screen.getByRole('button', { name: /Add New Product/i }));

    const dialog = await screen.findByRole('dialog');
    const textboxes = dialog.querySelectorAll(
      'input:not([type="file"]):not([type="checkbox"]):not([type="number"])'
    );
    fireEvent.change(textboxes[0], { target: { value: 'SVG & Base64url Frame' } });

    const textarea = dialog.querySelector('textarea')!;
    fireEvent.change(textarea, {
      target: { value: 'Artisan frame supporting SVG and base64url previews.' },
    });

    const csvInput = screen.getByPlaceholderText('https://..., https://...');
    fireEvent.change(csvInput, {
      target: {
        value:
          'data:image/png;base64,abc-def_ghi==, data:image/svg+xml;utf8,<svg viewBox="0,0,10,10"></svg>, https://example.com/ok.png',
      },
    });

    fireEvent.click(screen.getByRole('button', { name: /Create Product/i }));

    await waitFor(async () => {
      const saved = await catalogService.getProductBySlug('svg-base64url-frame');
      expect(saved?.images).toEqual([
        'data:image/png;base64,abc-def_ghi==',
        'data:image/svg+xml;utf8,<svg viewBox="0,0,10,10"></svg>',
        'https://example.com/ok.png',
      ]);
    });
  });

  it('deletes orphaned product upload and avoids mutating state when modal is cancelled mid-upload', async () => {
    let resolveUpload!: (val: { objectPath: string; publicUrl: string; fileName: string }) => void;
    const pendingUpload = new Promise<{ objectPath: string; publicUrl: string; fileName: string }>(
      (resolve) => {
        resolveUpload = resolve;
      }
    );

    const uploadSpy = vi
      .spyOn(storageService, 'uploadProductAsset')
      .mockReturnValue(pendingUpload);
    const deleteSpy = vi
      .spyOn(storageService, 'deleteProductAssetIfOwned')
      .mockResolvedValue(undefined);

    renderWithProviders(<AdminProductsPage />);

    await screen.findByText(/Artisan Embroidered Linen Tunic/i);
    fireEvent.click(screen.getByRole('button', { name: /Add New Product/i }));

    const fileInput = screen.getByLabelText('Upload Product Images');
    const file = new File(['slow-prod'], 'slow-prod.jpg', { type: 'image/jpeg' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    const lateUrl =
      'https://proj.supabase.co/storage/v1/object/public/product-assets/products/late-prod.jpg';
    resolveUpload({
      objectPath: 'products/late-prod.jpg',
      publicUrl: lateUrl,
      fileName: 'slow-prod.jpg',
    });

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(lateUrl);
    });

    // Reopening modal starts clean without stale thumbnail or stuck uploading state
    fireEvent.click(screen.getByRole('button', { name: /Add New Product/i }));
    const reopenedDialog = await screen.findByRole('dialog');
    expect(within(reopenedDialog).getByRole('button', { name: /Create Product/i })).toBeEnabled();
    expect(within(reopenedDialog).queryByAltText('Product preview 1')).not.toBeInTheDocument();
  });
});
