import React from 'react';
import { describe, it, expect, beforeEach, afterAll, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const { mockIsSupabaseConfigured, mockEdgeCreateClient } = vi.hoisted(() => ({
  mockIsSupabaseConfigured: vi.fn(() => false),
  mockEdgeCreateClient: vi.fn(),
}));

vi.mock('@/lib/supabase', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/supabase')>();
  return {
    ...actual,
    isSupabaseConfigured: () => mockIsSupabaseConfigured(),
  };
});

vi.mock('https://esm.sh/@supabase/supabase-js@2.49.1', () => ({
  createClient: mockEdgeCreateClient,
}));

import { resetDevStore, getDevStore } from '@/lib/devDemoStore';
import { calculateHamperPrice } from '@/lib/pricing';
import { useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { useAuthStore } from '@/stores/authStore';
import { storageService } from '@/services/storageService';
import { catalogService } from '@/services/catalogService';
import { hamperService } from '@/services/hamperService';
import { HamperBuilderPage } from '@/pages/store/HamperBuilderPage';
import { HamperPreviewWidget } from '@/components/store/HamperPreviewWidget';
import { HomePage } from '@/pages/HomePage';
import { Footer } from '@/components/layout/Footer';
import { AdminHampersPage } from '@/pages/admin/AdminHampersPage';
import { AppRoutes } from '@/routes/AppRoutes';
import { Toaster } from '@/components/ui/toaster';

function renderWithProviders(ui: React.ReactElement, initialEntries: string[] = ['/']) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        {ui}
        <Toaster />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Phase 3 / F4: calculateHamperPrice & cartStore Persistence', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(false);
    localStorage.clear();
    resetDevStore();
    useCartStore.getState().clearCart();
    useUIStore.getState().setIsCartOpen(false);
  });

  it('computes hamper pricing accurately for boxes, variants, customization surcharges, addons, and invalid inputs', () => {
    const prod = getDevStore().products.find((p) => p.id === 'prod-5')!; // base 799, engraving_text +150

    const breakdown = calculateHamperPrice({
      boxPrice: 399,
      fillerItems: [
        { quantity: 2, unitPrice: 1250 },
        {
          quantity: 1,
          product: prod,
          variantId: 'v-peony',
          customizationValues: { engraving_text: 'For My Favorite Person' },
        },
        { quantity: -3, unitPrice: 500 },
        { quantity: 0, unitPrice: 999 },
      ],
      addons: [{ price: 49 }, { price: 79 }, { price: 0 }],
    });

    expect(breakdown.boxPrice).toBe(399);
    expect(breakdown.fillersBaseTotal).toBe(2500 + 799);
    expect(breakdown.fillerCustomizationTotal).toBe(150);
    expect(breakdown.fillersTotal).toBe(3449);
    expect(breakdown.addonsTotal).toBe(128);
    expect(breakdown.totalFillerCount).toBe(3);
    expect(breakdown.unitTotal).toBe(399 + 3449 + 128);

    const zeroBreakdown = calculateHamperPrice({
      boxPrice: -100,
      fillerItems: [{ quantity: 1, unitPrice: Number.NaN }],
      addons: [],
    });
    expect(zeroBreakdown.boxPrice).toBe(0);
    expect(zeroBreakdown.fillersTotal).toBe(0);
    expect(zeroBreakdown.addonsTotal).toBe(0);
    expect(zeroBreakdown.unitTotal).toBe(0);
  });

  it('persists custom hampers with hamperConfig under uno_todo_cart_v1 and rehydrates cleanly', async () => {
    const store = useCartStore.getState();
    store.addItem({
      id: 'hamper-1',
      productId: 'box-flamingo',
      name: 'Custom Hamper: Signature Flamingo Pink Box',
      slug: 'custom-gift-hamper',
      price: 1697,
      imageUrl: '/assets/uno_todo_logo.jpg',
      isHamper: true,
      hamperConfig: {
        boxId: 'box-flamingo',
        boxName: 'Signature Flamingo Pink Box',
        boxPrice: 399,
        maxItems: 4,
        fillerItems: [
          {
            productId: 'prod-4',
            name: 'Royal Oud & Damascus Rose Pure Attar (12ml)',
            unitPrice: 1250,
            quantity: 1,
          },
        ],
        addonIds: ['addon-ribbon'],
        addonNames: ['Flamingo Satin Ribbon & Wax Seal'],
        addonsPrice: 49,
        greetingNote: 'Forever yours!',
      },
    });

    store.addItem({
      id: 'hamper-2',
      productId: 'box-velvet',
      name: 'Custom Hamper: Blush Velvet Luxury Trunk',
      slug: 'custom-gift-hamper',
      price: 1498,
      imageUrl: '/assets/uno_todo_logo.jpg',
      isHamper: true,
      hamperConfig: {
        boxId: 'box-velvet',
        boxName: 'Blush Velvet Luxury Trunk',
        boxPrice: 699,
        maxItems: 6,
        fillerItems: [
          {
            productId: 'prod-5',
            name: 'Hand-Poured Soy Wax Botanical Candle',
            unitPrice: 799,
            quantity: 1,
          },
        ],
        addonIds: [],
      },
    });

    expect(useCartStore.getState().getTotalItems()).toBe(2);
    expect(useCartStore.getState().getSubtotal()).toBe(3195);

    const rawPersisted = localStorage.getItem('uno_todo_cart_v1');
    expect(rawPersisted).toBeTruthy();
    const parsed = JSON.parse(rawPersisted!);
    expect(parsed.state.items).toHaveLength(2);
    expect(parsed.state.items[0].hamperConfig.boxId).toBe('box-flamingo');
    expect(parsed.state.items[0].hamperConfig.greetingNote).toBe('Forever yours!');

    // Clear in-memory items, restore snapshot to localStorage, then rehydrate
    useCartStore.setState({ items: [] });
    expect(useCartStore.getState().items).toHaveLength(0);
    localStorage.setItem('uno_todo_cart_v1', rawPersisted!);
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().items).toHaveLength(2);
    expect(useCartStore.getState().items[0].hamperConfig?.addonIds).toEqual(['addon-ribbon']);
  });
});

describe('Phase 3 / F5: Full-Screen HamperBuilderPage Flow & CartDrawer', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(false);
    localStorage.clear();
    resetDevStore();
    useCartStore.getState().clearCart();
    useUIStore.getState().setIsCartOpen(false);
  });

  it('renders full-screen chrome without StoreLayout footer and excludes non-eligible products', async () => {
    renderWithProviders(<HamperBuilderPage />);

    expect(screen.getByText('Bespoke Hamper Studio')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Exit to Store/i })).toHaveAttribute('href', '/');
    expect(screen.queryByText(/The Flamingo Circle/i)).not.toBeInTheDocument();

    // Wait for boxes to load in Step 1
    await screen.findByText('Signature Flamingo Pink Box');
    expect(screen.getByText('Petite Soft Pink Keepsake Box')).toBeInTheDocument();

    // Advance to Step 2
    fireEvent.click(screen.getByRole('button', { name: /Next: Pick Gifts/i }));

    // Eligible product appears; non-eligible portrait does NOT appear
    await screen.findByText('Royal Oud & Damascus Rose Pure Attar (12ml)');
    expect(
      screen.queryByText('Customized Watercolor & Oil Couple Portrait')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText('Industrial Pipeline Craft Ambient Desk Lamp')
    ).not.toBeInTheDocument();
  });

  it('enforces box max_items capacity, search/category filtering, downsize guard, add-ons, note, and CartDrawer handoff', async () => {
    renderWithProviders(<HamperBuilderPage />);

    // Select Petite box (max_items = 2, price = 249)
    const petiteBtn = (await screen.findByText('Petite Soft Pink Keepsake Box')).closest('button')!;
    fireEvent.click(petiteBtn);
    expect(screen.getByText('0 / 2 packed')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Next: Pick Gifts/i }));

    // Search & category filter
    const searchInput = await screen.findByLabelText('Search eligible gifts');
    fireEvent.change(searchInput, { target: { value: 'Candle' } });
    expect(screen.getByText('Hand-Poured Soy Wax Botanical Candle')).toBeInTheDocument();
    expect(
      screen.queryByText('Royal Oud & Damascus Rose Pure Attar (12ml)')
    ).not.toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Attars' }));
    expect(screen.getByText('Royal Oud & Damascus Rose Pure Attar (12ml)')).toBeInTheDocument();
    expect(
      screen.queryByText('Hand-Poured Soy Wax Botanical Candle')
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All Gifts' }));

    // Add 1st item (Attar, default 6ml or 12ml variant; let's check prod-4 variants: v-6ml is first with -450 delta => 800)
    const attarCard = screen
      .getByText('Royal Oud & Damascus Rose Pure Attar (12ml)')
      .closest('div.rounded-3xl') as HTMLElement;
    fireEvent.click(within(attarCard).getByRole('button', { name: /^Add$/i }));

    // Add 2nd item (Candle, 799) -> hits 2/2 max capacity!
    const candleCard = screen
      .getByText('Hand-Poured Soy Wax Botanical Candle')
      .closest('div.rounded-3xl') as HTMLElement;
    fireEvent.click(within(candleCard).getByRole('button', { name: /^Add$/i }));

    expect(screen.getByText('2 / 2 items packed')).toBeInTheDocument();
    expect(screen.getByText(/Hamper Capacity Full/i)).toBeInTheDocument();

    // Add buttons are disabled once capacity is full
    expect(within(attarCard).getByRole('button', { name: /^Add$/i })).toBeDisabled();
    expect(within(candleCard).getByRole('button', { name: /^Add$/i })).toBeDisabled();

    // Step 3: Add-ons & Greeting Note
    fireEvent.click(screen.getByRole('button', { name: /Next: Add-ons & Note/i }));
    const ribbonAddonBtn = (await screen.findByText('Flamingo Satin Ribbon & Wax Seal')).closest('button')!;
    fireEvent.click(ribbonAddonBtn);

    const noteTextarea = screen.getByLabelText(/Complimentary Wax-Sealed Greeting Note/i);
    fireEvent.change(noteTextarea, { target: { value: 'Happy Birthday, My Love!' } });
    expect(screen.getByText('24/300')).toBeInTheDocument();

    // Verify breakdown total: 249 (Petite) + 800 (Attar 6ml first variant) + 799 (Candle) + 49 (Ribbon) = 1897
    expect(screen.getByTestId('hamper-total-price')).toHaveTextContent('1,897');

    // Add to Bag -> CartDrawer opens with structured hamper details
    const addToBagBtn = screen.getByRole('button', { name: /Add Bespoke Hamper to Bag/i });
    fireEvent.click(addToBagBtn);

    await waitFor(() => {
      expect(useCartStore.getState().items).toHaveLength(1);
    });

    const cartItem = useCartStore.getState().items[0];
    expect(cartItem.isHamper).toBe(true);
    expect(cartItem.hamperConfig?.boxId).toBe('box-petite');
    expect(cartItem.hamperConfig?.fillerItems).toHaveLength(2);
    expect(cartItem.hamperConfig?.addonIds).toEqual(['addon-ribbon']);
    expect(cartItem.hamperConfig?.greetingNote).toBe('Happy Birthday, My Love!');

    // Verify CartDrawer renders box, fillers, add-ons, and greeting note
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByText('Bespoke Hamper')).toBeInTheDocument();
    expect(within(drawer).getByText(/Box: Petite Soft Pink Keepsake Box/i)).toBeInTheDocument();
    expect(within(drawer).getByText(/1× Royal Oud & Damascus Rose Pure Attar/i)).toBeInTheDocument();
    expect(within(drawer).getByText(/Flamingo Satin Ribbon & Wax Seal/i)).toBeInTheDocument();
    expect(within(drawer).getByText(/Card Note:/i)).toBeInTheDocument();
  });

  it('requires personalization for required-photo filler items and enforces downsize guard when switching to a smaller box', async () => {
    renderWithProviders(<HamperBuilderPage />);

    // Default box is Signature Flamingo (max 4). Move to Step 2.
    await screen.findByText('Signature Flamingo Pink Box');
    fireEvent.click(screen.getByRole('button', { name: /Next: Pick Gifts/i }));

    // Add 3 items so we exceed Petite box (max 2) later
    const attarCard = (await screen.findByText('Royal Oud & Damascus Rose Pure Attar (12ml)')).closest('div.rounded-3xl') as HTMLElement;
    fireEvent.click(within(attarCard).getByRole('button', { name: /^Add$/i }));
    fireEvent.click(within(attarCard).getByRole('button', { name: /^Add$/i }));
    const candleCard = screen.getByText('Hand-Poured Soy Wax Botanical Candle').closest('div.rounded-3xl') as HTMLElement;
    fireEvent.click(within(candleCard).getByRole('button', { name: /^Add$/i }));
    expect(screen.getByText('3 / 4 items packed')).toBeInTheDocument();

    // Open required-customization filler dialog (Personalized Laser-Engraved Solid Wood Frame)
    const frameCard = screen
      .getByText('Personalized Laser-Engraved Solid Wood Frame')
      .closest('div.rounded-3xl') as HTMLElement;
    fireEvent.click(within(frameCard).getByRole('button', { name: /Personalize & Add/i }));

    const dialog = await screen.findByRole('dialog');
    // Confirming without required reference photo shows validation error and keeps dialog open
    fireEvent.click(within(dialog).getByRole('button', { name: /Confirm & Pack Gift/i }));
    expect(await within(dialog).findByText(/Upload Reference Photograph is required/i)).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // Switch back to Step 1 and downsize to Petite (max 2) while 3 items are packed
    fireEvent.click(screen.getByRole('button', { name: /Change Box/i }));
    const petiteBtn = (await screen.findByText('Petite Soft Pink Keepsake Box')).closest('button')!;
    fireEvent.click(petiteBtn);

    expect(screen.getByText(/Please remove 1 item\(s\) before adding to bag/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Add Bespoke Hamper to Bag/i })).toBeDisabled();
  });
});

describe('Phase 3: HamperPreviewWidget, HomePage, Footer & AppRoutes Integration', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(false);
    localStorage.clear();
    resetDevStore();
    useCartStore.getState().clearCart();
    useUIStore.getState().setIsCartOpen(false);
  });

  it('HamperPreviewWidget loads dynamic boxes/fillers, enforces max_items, emits hamperConfig, and links to /hamper-builder', async () => {
    renderWithProviders(<HamperPreviewWidget />);

    await screen.findByText('Signature Flamingo Pink Box');
    expect(
      screen.getByRole('link', { name: /Open Full-Screen Hamper Studio/i })
    ).toHaveAttribute('href', '/hamper-builder');

    // Add to bag with initial 2 seeded gifts
    fireEvent.click(screen.getByRole('button', { name: /Add Bespoke Hamper to Bag/i }));

    await waitFor(() => {
      expect(useCartStore.getState().items).toHaveLength(1);
    });
    const item = useCartStore.getState().items[0];
    expect(item.isHamper).toBe(true);
    expect(item.hamperConfig?.boxId).toBe('box-flamingo');
    expect(item.hamperConfig?.fillerItems.length).toBeGreaterThanOrEqual(1);
  });

  it('HomePage and Footer link directly to /hamper-builder', async () => {
    renderWithProviders(
      <>
        <HomePage />
        <Footer />
      </>
    );

    const heroBtn = await screen.findByRole('button', { name: /Build Your Custom Hamper/i });
    expect(heroBtn.closest('a')).toHaveAttribute('href', '/hamper-builder');

    const footerLink = screen.getByRole('link', { name: /Build Custom Hamper/i });
    expect(footerLink).toHaveAttribute('href', '/hamper-builder');
  });

  it('AppRoutes renders full-screen HamperBuilderPage at /hamper-builder without StoreLayout Footer', async () => {
    renderWithProviders(<AppRoutes />, ['/hamper-builder']);

    await screen.findByText('Bespoke Hamper Studio');
    expect(screen.queryByText(/The Flamingo Circle/i)).not.toBeInTheDocument();
  });

  it('AppRoutes renders AdminHampersPage at /admin/hampers when authenticated as admin', async () => {
    useAuthStore.setState({
      user: {
        id: 'admin-1',
        email: 'admin@unotodo.com',
        role: 'admin',
        fullName: 'UNO Admin',
        isDevPreview: true,
      },
      isLoading: false,
      initialized: true,
    });

    renderWithProviders(<AppRoutes />, ['/admin/hampers']);
    expect(await screen.findByText(/Hamper Boxes, Add-ons & Fillers/i)).toBeInTheDocument();
  });
});

describe('Phase 3 / F6: AdminHampersPage CRUD, hampers Upload & Race-Guard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockIsSupabaseConfigured.mockReturnValue(false);
    localStorage.clear();
    resetDevStore();
  });

  it('creates, edits, and deletes a Hamper Box with hampers upload wiring', async () => {
    const uploadSpy = vi.spyOn(storageService, 'uploadProductAsset');
    renderWithProviders(<AdminHampersPage />);

    await screen.findByText('Signature Flamingo Pink Box');
    fireEvent.click(screen.getByRole('button', { name: /Add Hamper Box/i }));

    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByPlaceholderText('e.g. Royal Flamingo Chest'), {
      target: { value: 'Rose Quartz Luxury Box' },
    });
    fireEvent.change(
      within(dialog).getByPlaceholderText('Describe box finish, lining, and clasp details...'),
      {
        target: { value: 'Velvet-lined rose quartz presentation box with satin clasp.' },
      }
    );

    const fileInput = within(dialog).getByLabelText('Upload Box Image');
    const imageFile = new File(['box-bytes'], 'rose-box.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [imageFile] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(imageFile, 'hampers');
    });

    await within(dialog).findByAltText('Rose Quartz Luxury Box');
    fireEvent.click(within(dialog).getByRole('button', { name: /Create Box/i }));

    await waitFor(async () => {
      const boxes = await hamperService.getHamperBoxes(true);
      const created = boxes.find((b) => b.slug === 'rose-quartz-luxury-box');
      expect(created).toBeDefined();
      expect(created?.image_url).toMatch(/^data:image\/png;base64,/);
    });

    // Edit newly created box
    const editBtn = await screen.findByLabelText('Edit Rose Quartz Luxury Box');
    fireEvent.click(editBtn);
    const editDialog = await screen.findByRole('dialog');
    const descArea = within(editDialog).getByPlaceholderText(
      'Describe box finish, lining, and clasp details...'
    );
    fireEvent.change(descArea, {
      target: { value: 'Updated velvet-lined rose quartz gift box.' },
    });
    fireEvent.click(within(editDialog).getByRole('button', { name: /Save Box Changes/i }));

    await waitFor(async () => {
      const boxes = await hamperService.getHamperBoxes(true);
      const updated = boxes.find((b) => b.slug === 'rose-quartz-luxury-box');
      expect(updated?.description).toBe('Updated velvet-lined rose quartz gift box.');
    });

    // Delete box
    const deleteBtn = screen.getByLabelText('Delete Rose Quartz Luxury Box');
    fireEvent.click(deleteBtn);
    await waitFor(async () => {
      const boxes = await hamperService.getHamperBoxes(true);
      expect(boxes.some((b) => b.slug === 'rose-quartz-luxury-box')).toBe(false);
    });
  });

  it('deletes orphaned hampers upload and avoids mutating state when box modal is cancelled mid-upload', async () => {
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

    renderWithProviders(<AdminHampersPage />);
    await screen.findByText('Signature Flamingo Pink Box');
    fireEvent.click(screen.getByRole('button', { name: /Add Hamper Box/i }));

    const fileInput = screen.getByLabelText('Upload Box Image');
    const file = new File(['slow-box'], 'slow-box.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(file, 'hampers');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    const lateUrl =
      'https://proj.supabase.co/storage/v1/object/public/product-assets/hampers/late-box.png';
    resolveUpload({
      objectPath: 'hampers/late-box.png',
      publicUrl: lateUrl,
      fileName: 'slow-box.png',
    });

    await waitFor(() => {
      expect(deleteSpy).toHaveBeenCalledWith(lateUrl);
    });

    fireEvent.click(screen.getByRole('button', { name: /Add Hamper Box/i }));
    const reopenedDialog = await screen.findByRole('dialog');
    expect(within(reopenedDialog).getByRole('button', { name: /Create Box/i })).toBeEnabled();
    expect(within(reopenedDialog).getByPlaceholderText('https://...')).toHaveValue('');
  });

  it('creates and updates an Add-on with hampers upload and toggles Hamper-Eligible Products', async () => {
    const uploadSpy = vi.spyOn(storageService, 'uploadProductAsset');
    renderWithProviders(<AdminHampersPage />);

    // Switch to Add-ons tab
    fireEvent.click(screen.getByRole('tab', { name: /Add-ons & Wraps/i }));
    await screen.findByText('Flamingo Satin Ribbon & Wax Seal');

    fireEvent.click(screen.getByRole('button', { name: /Add Add-on/i }));
    const dialog = await screen.findByRole('dialog');
    fireEvent.change(within(dialog).getByPlaceholderText('e.g. Gold Foil Velvet Ribbon'), {
      target: { value: 'Pearl Wax Seal Tag' },
    });

    const addonFileInput = within(dialog).getByLabelText('Upload Add-on Image');
    const addonFile = new File(['addon-bytes'], 'pearl-seal.png', { type: 'image/png' });
    fireEvent.change(addonFileInput, { target: { files: [addonFile] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(addonFile, 'hampers');
    });

    await within(dialog).findByAltText('Pearl Wax Seal Tag');
    const createAddonSubmit = await within(dialog).findByRole('button', {
      name: /Create Add-on/i,
    });
    fireEvent.click(createAddonSubmit);
    await waitFor(async () => {
      const addons = await hamperService.getHamperAddons(true);
      expect(addons.some((a) => a.name === 'Pearl Wax Seal Tag')).toBe(true);
    });

    // Switch to Hamper-Eligible Products tab and toggle prod-7 (Lamp, currently excluded)
    fireEvent.click(screen.getByRole('tab', { name: /Hamper-Eligible Products/i }));
    const searchInput = await screen.findByLabelText('Search hamper-eligible products');
    fireEvent.change(searchInput, { target: { value: 'Industrial Pipeline' } });

    const toggleBtn = await screen.findByLabelText(
      'Toggle hamper eligibility for Industrial Pipeline Craft Ambient Desk Lamp'
    );
    expect(toggleBtn).toHaveTextContent('Excluded');
    fireEvent.click(toggleBtn);

    await waitFor(async () => {
      const updated = await catalogService.getProducts({}, true);
      const lamp = updated.find((p) => p.id === 'prod-7');
      expect(lamp?.is_hamper_eligible).toBe(true);
    });
  });
});

describe('Phase 3 / F4: Server-Side validate-pricing custom_hamper Contract', () => {
  type Handler = (req: Request) => Promise<Response>;
  let capturedHandler: Handler | null = null;

  interface MockDbState {
    products: Array<Record<string, unknown>>;
    boxes: Array<Record<string, unknown>>;
    addons: Array<Record<string, unknown>>;
    settings: { free_shipping_threshold: number; standard_delivery_charge: number };
  }

  let dbState: MockDbState;

  beforeEach(async () => {
    vi.restoreAllMocks();
    dbState = {
      products: [
        {
          id: 'prod-4',
          name: 'Royal Oud Attar',
          base_price: 1250,
          stock_quantity: 5,
          is_active: true,
          is_hamper_eligible: true,
          variants: [{ id: 'v-12ml', price_delta: 0 }],
          customization_fields: [],
        },
        {
          id: 'prod-5',
          name: 'Botanical Candle',
          base_price: 799,
          stock_quantity: 4,
          is_active: true,
          is_hamper_eligible: true,
          variants: [],
          customization_fields: [
            { field_key: 'engraving_text', price_delta: 150, is_required: false },
          ],
        },
        {
          id: 'prod-2',
          name: 'Couple Portrait',
          base_price: 2499,
          stock_quantity: 8,
          is_active: true,
          is_hamper_eligible: false,
          variants: [],
          customization_fields: [],
        },
        {
          id: 'prod-6',
          name: 'Wood Frame',
          base_price: 1399,
          stock_quantity: 5,
          is_active: true,
          is_hamper_eligible: true,
          variants: [],
          customization_fields: [
            { field_key: 'reference_photo', price_delta: 0, is_required: true },
          ],
        },
      ],
      boxes: [
        {
          id: 'box-flamingo',
          name: 'Signature Flamingo Box',
          price: 399,
          max_items: 2,
          stock_quantity: 3,
          is_active: true,
        },
        {
          id: 'box-inactive',
          name: 'Archived Box',
          price: 299,
          max_items: 4,
          stock_quantity: 5,
          is_active: false,
        },
      ],
      addons: [
        {
          id: 'addon-ribbon',
          name: 'Satin Ribbon',
          price: 49,
          is_active: true,
        },
      ],
      settings: {
        free_shipping_threshold: 999,
        standard_delivery_charge: 99,
      },
    };

    mockEdgeCreateClient.mockImplementation(() => ({
      from: (table: string) => {
        if (table === 'store_settings') {
          return {
            select: () => ({
              limit: () => ({
                maybeSingle: async () => ({ data: dbState.settings, error: null }),
              }),
            }),
          };
        }
        if (table === 'discount_codes') {
          return {
            select: () => ({
              eq: () => ({
                eq: () => ({
                  maybeSingle: async () => ({ data: null, error: null }),
                }),
              }),
            }),
          };
        }
        return {
          select: () => ({
            in: async (_col: string, ids: string[]) => {
              if (table === 'products') {
                return {
                  data: dbState.products.filter((p) => ids.includes(String(p.id))),
                  error: null,
                };
              }
              if (table === 'hamper_boxes') {
                return {
                  data: dbState.boxes.filter((b) => ids.includes(String(b.id))),
                  error: null,
                };
              }
              if (table === 'hamper_addons') {
                return {
                  data: dbState.addons.filter((a) => ids.includes(String(a.id))),
                  error: null,
                };
              }
              return { data: [], error: null };
            },
          }),
        };
      },
    }));

    vi.stubGlobal('Deno', {
      env: {
        get: (key: string) =>
          key === 'SUPABASE_URL' ? 'https://mock.supabase.co' : 'service-role-key',
      },
      serve: (handler: Handler) => {
        capturedHandler = handler;
      },
    });

    if (!capturedHandler) {
      const edgeFnPath = '../../supabase/functions/validate-pricing/index';
      await import(/* @vite-ignore */ edgeFnPath);
    }
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  async function invokePricing(payload: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
    expect(capturedHandler).toBeTruthy();
    const req = new Request('https://mock.supabase.co/functions/v1/validate-pricing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const res = await capturedHandler!(req);
    const body = (await res.json()) as Record<string, unknown>;
    return { status: res.status, body };
  }

  it('authoritatively recomputes custom_hamper totals and ignores client-submitted prices', async () => {
    const { status, body } = await invokePricing({
      items: [
        {
          type: 'custom_hamper',
          boxId: 'box-flamingo',
          quantity: 1,
          clientTotalTampered: 1,
          fillerItems: [
            { productId: 'prod-4', quantity: 1, variantId: 'v-12ml', unitPrice: 1 },
            {
              productId: 'prod-5',
              quantity: 1,
              customizationValues: { engraving_text: 'Sweet Memories' },
              unitPrice: 1,
            },
          ],
          addonIds: ['addon-ribbon'],
        },
      ],
    });

    expect(status).toBe(200);
    // 399 (box) + 1250 (attar) + 799 (candle) + 49 (ribbon) = 2497 base subtotal
    expect(body.subtotal).toBe(2497);
    // 150 engraving customization surcharge
    expect(body.customizationCharges).toBe(150);
    expect(body.deliveryCharge).toBe(0);
    expect(body.totalAmount).toBe(2647);
  });

  it('rejects inactive box, ineligible filler, max_items overflow, missing required customization, and stock exhaustion', async () => {
    const inactiveRes = await invokePricing({
      items: [
        {
          type: 'custom_hamper',
          boxId: 'box-inactive',
          quantity: 1,
          fillerItems: [{ productId: 'prod-4', quantity: 1 }],
        },
      ],
    });
    expect(inactiveRes.status).toBe(400);

    const ineligibleRes = await invokePricing({
      items: [
        {
          type: 'custom_hamper',
          boxId: 'box-flamingo',
          quantity: 1,
          fillerItems: [{ productId: 'prod-2', quantity: 1 }],
        },
      ],
    });
    expect(ineligibleRes.status).toBe(400);
    expect(String(ineligibleRes.body.error)).toMatch(/not eligible/i);

    const overflowRes = await invokePricing({
      items: [
        {
          type: 'custom_hamper',
          boxId: 'box-flamingo',
          quantity: 1,
          fillerItems: [{ productId: 'prod-4', quantity: 3 }],
        },
      ],
    });
    expect(overflowRes.status).toBe(400);
    expect(String(overflowRes.body.error)).toMatch(/between 1 and 2 items/i);

    const missingCustomRes = await invokePricing({
      items: [
        {
          type: 'custom_hamper',
          boxId: 'box-flamingo',
          quantity: 1,
          fillerItems: [{ productId: 'prod-6', quantity: 1 }],
        },
      ],
    });
    expect(missingCustomRes.status).toBe(400);
    expect(String(missingCustomRes.body.error)).toMatch(/reference_photo/i);

    // Aggregated stock check: box-flamingo has stock 3, ordering 4 hampers fails
    const stockRes = await invokePricing({
      items: [
        {
          type: 'custom_hamper',
          boxId: 'box-flamingo',
          quantity: 4,
          fillerItems: [{ productId: 'prod-4', quantity: 1 }],
        },
      ],
    });
    expect(stockRes.status).toBe(400);
    expect(String(stockRes.body.error)).toMatch(/Insufficient stock/i);
  });
});
