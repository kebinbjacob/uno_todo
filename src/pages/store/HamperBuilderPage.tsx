import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Gift,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  AlertTriangle,
  Truck,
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
import { CartDrawer } from '@/components/layout/CartDrawer';
import { Toaster } from '@/components/ui/toaster';
import { useToast } from '@/components/ui/use-toast';
import { PersonalizationStudio } from '@/features/personalization/PersonalizationStudio';
import {
  useHamperAddons,
  useHamperBoxes,
  useHamperFillers,
} from '@/hooks/useHampers';
import { useStoreSettings } from '@/hooks/useCatalog';
import { calculateHamperPrice, calculateProductUnitPrice } from '@/lib/pricing';
import { formatPrice } from '@/lib/utils';
import { useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { BRAND_IDENTITY } from '@/types/brand';
import type { CatalogProduct } from '@/types/catalog';
import type {
  CartHamperConfig,
  CartHamperFillerItem,
  HamperAddonType,
  HamperBox,
} from '@/types/hamper';

type BuilderStep = 1 | 2 | 3;

interface HamperLocationState {
  boxId?: string;
  fillerIds?: string[];
  greetingNote?: string;
}

const ADDON_TYPE_LABELS: Record<HamperAddonType, string> = {
  ribbon: 'Ribbon & Seal',
  card: 'Greeting Card',
  wrap: 'Luxury Wrap',
  filler_decor: 'Botanical Accent',
};

function serializeFillerKey(
  productId: string,
  variantId?: string,
  customizationValues?: Record<string, string | boolean>
): string {
  const sortedEntries = Object.entries(customizationValues || {})
    .filter(([, val]) => (typeof val === 'string' ? val.trim().length > 0 : Boolean(val)))
    .sort(([a], [b]) => a.localeCompare(b));
  return `${productId}::${variantId || ''}::${JSON.stringify(sortedEntries)}`;
}

function hasRequiredCustomizations(product: CatalogProduct): boolean {
  return (
    product.is_customizable &&
    Array.isArray(product.customization_fields) &&
    product.customization_fields.some((field) => field.is_required)
  );
}

export const HamperBuilderPage: React.FC = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const locationState = (location.state as HamperLocationState | null) || null;
  const queryBoxId = searchParams.get('box');

  const { data: boxes = [], isLoading: isLoadingBoxes } = useHamperBoxes(false);
  const { data: fillers = [], isLoading: isLoadingFillers } = useHamperFillers(false);
  const { data: addons = [], isLoading: isLoadingAddons } = useHamperAddons(false);
  const { data: settings } = useStoreSettings();

  const addItem = useCartStore((s) => s.addItem);
  const totalCartItems = useCartStore((s) => s.getTotalItems());
  const toggleCart = useUIStore((s) => s.toggleCart);
  const setIsCartOpen = useUIStore((s) => s.setIsCartOpen);
  const { toast } = useToast();

  const [step, setStep] = useState<BuilderStep>(1);
  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [fillerItems, setFillerItems] = useState<CartHamperFillerItem[]>([]);
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);
  const [greetingNote, setGreetingNote] = useState<string>(
    locationState?.greetingNote || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  // Filler customization dialog state
  const [configuringProduct, setConfiguringProduct] = useState<CatalogProduct | null>(null);
  const [configVariantId, setConfigVariantId] = useState<string | undefined>(undefined);
  const [configCustomValues, setConfigCustomValues] = useState<Record<string, string | boolean>>({});
  const [configCustomErrors, setConfigCustomErrors] = useState<Record<string, string>>({});

  const hasHydratedBoxRef = useRef(false);
  const hasHydratedFillersRef = useRef(false);

  // Hydrate initial box selection from location.state, ?box=, or first active in-stock box
  useEffect(() => {
    if (boxes.length === 0) return;

    const currentStillExists = selectedBoxId
      ? boxes.some((b) => b.id === selectedBoxId)
      : false;
    if (hasHydratedBoxRef.current && currentStillExists) return;

    const requestedId = locationState?.boxId || queryBoxId;
    const requestedBox = requestedId
      ? boxes.find((b) => b.id === requestedId && b.is_active && b.stock_quantity > 0)
      : undefined;
    const firstInStock = boxes.find((b) => b.is_active && b.stock_quantity > 0);
    const chosen = requestedBox || firstInStock || boxes[0];

    if (chosen) {
      setSelectedBoxId(chosen.id);
      hasHydratedBoxRef.current = true;
    }
  }, [boxes, selectedBoxId, locationState?.boxId, queryBoxId]);

  const selectedBox: HamperBox | null = useMemo(
    () => boxes.find((b) => b.id === selectedBoxId) || null,
    [boxes, selectedBoxId]
  );

  // Hydrate optional pre-selected fillers passed from HamperPreviewWidget
  useEffect(() => {
    if (
      hasHydratedFillersRef.current ||
      !selectedBox ||
      fillers.length === 0 ||
      !locationState?.fillerIds ||
      locationState.fillerIds.length === 0
    ) {
      return;
    }

    hasHydratedFillersRef.current = true;
    const initialFillers: CartHamperFillerItem[] = [];
    for (const fId of locationState.fillerIds) {
      if (initialFillers.length >= selectedBox.max_items) break;
      const prod = fillers.find((p) => p.id === fId);
      if (!prod || prod.stock_quantity <= 0 || hasRequiredCustomizations(prod)) {
        continue;
      }
      const defaultVariant = prod.variants[0];
      const pricing = calculateProductUnitPrice(prod, defaultVariant?.id, {});
      initialFillers.push({
        productId: prod.id,
        name: prod.name,
        unitPrice: pricing.unitTotal,
        quantity: 1,
        variantId: defaultVariant?.id,
        variantLabel: defaultVariant?.label,
      });
    }
    if (initialFillers.length > 0) {
      setFillerItems(initialFillers);
    }
  }, [selectedBox, fillers, locationState?.fillerIds]);

  const totalPackedCount = useMemo(
    () => fillerItems.reduce((sum, item) => sum + item.quantity, 0),
    [fillerItems]
  );

  const productQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of fillerItems) {
      map.set(item.productId, (map.get(item.productId) || 0) + item.quantity);
    }
    return map;
  }, [fillerItems]);

  const fillerProductMap = useMemo(
    () => new Map(fillers.map((p) => [p.id, p])),
    [fillers]
  );

  const selectedAddons = useMemo(
    () => addons.filter((a) => selectedAddonIds.includes(a.id)),
    [addons, selectedAddonIds]
  );

  const breakdown = useMemo(
    () =>
      calculateHamperPrice({
        boxPrice: selectedBox?.price ?? 0,
        fillerItems,
        addons: selectedAddons,
      }),
    [selectedBox?.price, fillerItems, selectedAddons]
  );

  const categoryOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const prod of fillers) {
      if (prod.category_name) seen.add(prod.category_name);
    }
    return ['all', ...Array.from(seen)];
  }, [fillers]);

  const filteredFillers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return fillers.filter((product) => {
      if (
        categoryFilter !== 'all' &&
        (product.category_name || '') !== categoryFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        product.name.toLowerCase().includes(q) ||
        product.description.toLowerCase().includes(q) ||
        (product.category_name || '').toLowerCase().includes(q)
      );
    });
  }, [fillers, categoryFilter, searchQuery]);

  const maxItems = selectedBox?.max_items ?? 0;
  const isBoxFull = Boolean(selectedBox && totalPackedCount >= maxItems);
  const isOverCapacity = Boolean(selectedBox && totalPackedCount > maxItems);
  const capacityPercent = maxItems > 0 ? Math.min(100, Math.round((totalPackedCount / maxItems) * 100)) : 0;

  const commitFillerAddition = (
    product: CatalogProduct,
    variantId?: string,
    customizationValues?: Record<string, string | boolean>
  ): boolean => {
    if (!selectedBox || selectedBox.stock_quantity <= 0) {
      toast({
        title: 'Choose an Available Box First',
        description: 'Please select an in-stock hamper box in Step 1.',
        variant: 'destructive',
      });
      return false;
    }

    if (totalPackedCount >= selectedBox.max_items) {
      toast({
        title: 'Hamper Capacity Full',
        description: `${selectedBox.name} holds up to ${selectedBox.max_items} gifts. Remove an item or choose a larger box.`,
        variant: 'default',
      });
      return false;
    }

    const currentProductQty = productQtyMap.get(product.id) || 0;
    if (currentProductQty >= product.stock_quantity) {
      toast({
        title: 'Maximum Stock Reached',
        description: `Only ${product.stock_quantity} unit(s) of ${product.name} are currently available.`,
        variant: 'destructive',
      });
      return false;
    }

    const cleanedValues: Record<string, string | boolean> = {};
    for (const [k, v] of Object.entries(customizationValues || {})) {
      if (typeof v === 'string') {
        if (v.trim().length > 0) cleanedValues[k] = v.trim();
      } else if (v === true) {
        cleanedValues[k] = true;
      }
    }

    const matchedVariant = variantId
      ? product.variants.find((v) => v.id === variantId)
      : product.variants[0];
    const effectiveVariantId = matchedVariant?.id;
    const effectiveVariantLabel = matchedVariant?.label;

    const unitPricing = calculateProductUnitPrice(
      product,
      effectiveVariantId,
      cleanedValues
    );

    const targetKey = serializeFillerKey(
      product.id,
      effectiveVariantId,
      cleanedValues
    );

    setFillerItems((prev) => {
      const existingIdx = prev.findIndex(
        (item) =>
          serializeFillerKey(
            item.productId,
            item.variantId,
            item.customizationValues
          ) === targetKey
      );
      if (existingIdx >= 0) {
        return prev.map((item, idx) =>
          idx === existingIdx ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          name: product.name,
          unitPrice: unitPricing.unitTotal,
          quantity: 1,
          variantId: effectiveVariantId,
          variantLabel: effectiveVariantLabel,
          customizationValues:
            Object.keys(cleanedValues).length > 0 ? cleanedValues : undefined,
        },
      ];
    });

    return true;
  };

  const openFillerConfigurator = (product: CatalogProduct) => {
    setConfiguringProduct(product);
    setConfigVariantId(product.variants[0]?.id);
    setConfigCustomValues({});
    setConfigCustomErrors({});
  };

  const handleQuickOrConfigureAdd = (product: CatalogProduct) => {
    if (totalPackedCount >= (selectedBox?.max_items ?? 0)) {
      toast({
        title: 'Hamper Capacity Full',
        description: selectedBox
          ? `${selectedBox.name} holds up to ${selectedBox.max_items} gifts.`
          : 'Select a box first.',
        variant: 'default',
      });
      return;
    }

    if (hasRequiredCustomizations(product)) {
      openFillerConfigurator(product);
      return;
    }

    commitFillerAddition(product, product.variants[0]?.id, {});
  };

  const handleConfirmConfigurableFiller = () => {
    if (!configuringProduct) return;

    const nextErrors: Record<string, string> = {};
    for (const field of configuringProduct.customization_fields) {
      if (field.is_required) {
        const val = configCustomValues[field.field_key];
        const filled =
          typeof val === 'string' ? val.trim().length > 0 : Boolean(val);
        if (!filled) {
          nextErrors[field.field_key] = `${field.field_label} is required.`;
        }
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setConfigCustomErrors(nextErrors);
      toast({
        title: 'Personalization Required',
        description: 'Please complete the required personalization fields for this gift.',
        variant: 'destructive',
      });
      return;
    }

    const added = commitFillerAddition(
      configuringProduct,
      configVariantId,
      configCustomValues
    );
    if (added) {
      setConfiguringProduct(null);
    }
  };

  const updateFillerQuantity = (index: number, delta: number) => {
    const target = fillerItems[index];
    if (!target) return;

    if (delta > 0) {
      if (!selectedBox || totalPackedCount >= selectedBox.max_items) {
        toast({
          title: 'Hamper Capacity Full',
          description: selectedBox
            ? `${selectedBox.name} allows up to ${selectedBox.max_items} items.`
            : 'Box full.',
          variant: 'default',
        });
        return;
      }
      const product = fillerProductMap.get(target.productId);
      const currentProductQty = productQtyMap.get(target.productId) || 0;
      if (product && currentProductQty >= product.stock_quantity) {
        toast({
          title: 'Stock Limit Reached',
          description: `Only ${product.stock_quantity} unit(s) of ${product.name} available.`,
          variant: 'destructive',
        });
        return;
      }
    }

    setFillerItems((prev) =>
      prev
        .map((item, idx) =>
          idx === index ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFillerAt = (index: number) => {
    setFillerItems((prev) => prev.filter((_, idx) => idx !== index));
  };

  const toggleAddon = (addonId: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId)
        ? prev.filter((id) => id !== addonId)
        : [...prev, addonId]
    );
  };

  const handleResetBuilder = () => {
    setFillerItems([]);
    setSelectedAddonIds([]);
    setGreetingNote('');
    setSearchQuery('');
    setCategoryFilter('all');
    setStep(1);
    toast({
      title: 'Hamper Studio Reset',
      description: 'Start crafting a fresh bespoke gift hamper.',
    });
  };

  const handleAddHamperToBag = () => {
    if (!selectedBox || selectedBox.stock_quantity <= 0) {
      toast({
        title: 'Select an In-Stock Box',
        description: 'Please choose an available hamper box before adding to bag.',
        variant: 'destructive',
      });
      return;
    }

    if (totalPackedCount < 1) {
      toast({
        title: 'Empty Hamper',
        description: 'Add at least 1 gift item inside your hamper.',
        variant: 'destructive',
      });
      setStep(2);
      return;
    }

    if (totalPackedCount > selectedBox.max_items) {
      toast({
        title: 'Hamper Capacity Exceeded',
        description: `Remove ${totalPackedCount - selectedBox.max_items} item(s) to fit ${selectedBox.name}.`,
        variant: 'destructive',
      });
      setStep(2);
      return;
    }

    const trimmedNote = greetingNote.trim();
    const hamperConfig: CartHamperConfig = {
      boxId: selectedBox.id,
      boxName: selectedBox.name,
      boxPrice: selectedBox.price,
      maxItems: selectedBox.max_items,
      fillerItems,
      addonIds: selectedAddonIds,
      addonNames: selectedAddons.map((a) => a.name),
      addonsPrice: breakdown.addonsTotal,
      greetingNote: trimmedNote || undefined,
    };

    addItem({
      id: `hamper-${selectedBox.id}-${Date.now()}`,
      productId: selectedBox.id,
      name: `Custom Hamper: ${selectedBox.name}`,
      slug: 'custom-gift-hamper',
      price: breakdown.unitTotal,
      imageUrl: selectedBox.image_url || BRAND_IDENTITY.logoUrl,
      isHamper: true,
      hamperConfig,
      customization: trimmedNote ? { notes: trimmedNote } : undefined,
    });

    toast({
      title: 'Bespoke Hamper Added to Bag!',
      description: `${selectedBox.name} with ${totalPackedCount} gift(s) added.`,
      variant: 'flamingo',
    });
    setIsCartOpen(true);
  };

  const freeShippingThreshold = settings?.free_shipping_threshold ?? 999;
  const canAddToBag =
    Boolean(selectedBox) &&
    (selectedBox?.stock_quantity ?? 0) > 0 &&
    totalPackedCount >= 1 &&
    !isOverCapacity;

  const configuringPriceBreakdown = configuringProduct
    ? calculateProductUnitPrice(
        configuringProduct,
        configVariantId,
        configCustomValues
      )
    : null;

  return (
    <div className="min-h-screen bg-boutique-surface text-boutique-text flex flex-col">
      {/* Minimal Full-Screen Sticky Header (Outside StoreLayout) */}
      <header className="sticky top-0 z-40 border-b border-flamingo-100 bg-white/95 backdrop-blur-md">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-flamingo-200 text-xs font-semibold text-boutique-muted hover:text-rose-accent hover:bg-flamingo-50 transition-colors shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Exit to Store</span>
              <span className="sm:hidden">Exit</span>
            </Link>

            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={BRAND_IDENTITY.logoUrl}
                alt="UNO TODO Logo"
                className="h-9 w-9 rounded-full object-cover border-2 border-flamingo-300 shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="font-serif text-base sm:text-lg font-bold text-boutique-text truncate">
                    Bespoke Hamper Studio
                  </h1>
                  <Badge variant="gold" className="hidden md:inline-flex text-[10px] py-0">
                    Est. {BRAND_IDENTITY.estd}
                  </Badge>
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-rose-accent hidden sm:block">
                  UNO TODO • Handcrafted Gift Curation
                </p>
              </div>
            </div>
          </div>

          {/* Desktop Stepper Pills */}
          <nav
            aria-label="Hamper Builder Steps"
            className="hidden lg:flex items-center gap-2 bg-flamingo-50/70 p-1 rounded-full border border-flamingo-100"
          >
            {[
              { id: 1 as BuilderStep, label: '1. Choose Box' },
              { id: 2 as BuilderStep, label: '2. Pick Gifts' },
              { id: 3 as BuilderStep, label: '3. Add-ons & Note' },
            ].map((s) => {
              const isCurrent = step === s.id;
              const isLocked = s.id > 1 && (!selectedBox || selectedBox.stock_quantity <= 0);
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={isLocked}
                  onClick={() => setStep(s.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                    isCurrent
                      ? 'bg-rose-accent text-white shadow-sm'
                      : isLocked
                      ? 'text-boutique-light cursor-not-allowed opacity-60'
                      : 'text-boutique-muted hover:text-rose-accent'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </nav>

          {/* Bag Trigger */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={handleResetBuilder}
              className="hidden sm:inline-flex gap-1.5 text-xs"
              title="Reset Builder"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>

            <button
              type="button"
              onClick={toggleCart}
              aria-label="Open Shopping Bag"
              className="relative inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-flamingo-50 border border-flamingo-200 text-xs font-semibold text-boutique-text hover:border-flamingo-400 hover:text-rose-accent transition-colors"
            >
              <ShoppingBag className="h-4 w-4 text-rose-accent" />
              <span className="hidden sm:inline">Bag</span>
              <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-accent px-1.5 text-[10px] font-bold text-white">
                {totalCartItems}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Stepper Strip */}
        <div className="lg:hidden border-t border-flamingo-100 px-4 py-2 flex items-center gap-2 overflow-x-auto bg-white">
          {[
            { id: 1 as BuilderStep, label: '1. Choose Box' },
            { id: 2 as BuilderStep, label: '2. Pick Gifts' },
            { id: 3 as BuilderStep, label: '3. Add-ons & Note' },
          ].map((s) => {
            const isCurrent = step === s.id;
            const isLocked = s.id > 1 && (!selectedBox || selectedBox.stock_quantity <= 0);
            return (
              <button
                key={s.id}
                type="button"
                disabled={isLocked}
                onClick={() => setStep(s.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${
                  isCurrent
                    ? 'bg-rose-accent text-white'
                    : isLocked
                    ? 'text-boutique-light opacity-60 cursor-not-allowed'
                    : 'bg-flamingo-50 text-boutique-muted'
                }`}
              >
                {s.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Builder Split Canvas */}
      <main className="flex-1 container mx-auto px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Interactive Workspace */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-6">
            {/* STEP 1: CHOOSE BOX */}
            {step === 1 && (
              <section aria-label="Step 1: Choose Box" className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <Badge variant="default" className="mb-1.5">
                      Step 1 of 3
                    </Badge>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-boutique-text">
                      Select Your Luxury Keepsake Box
                    </h2>
                    <p className="text-xs sm:text-sm text-boutique-muted mt-0.5">
                      Choose the box style and gift capacity for your custom UNO TODO hamper.
                    </p>
                  </div>
                  <Button
                    variant="luxury"
                    size="sm"
                    disabled={!selectedBox || selectedBox.stock_quantity <= 0}
                    onClick={() => setStep(2)}
                    className="gap-1.5 shrink-0"
                  >
                    Next: Pick Gifts
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>

                {isLoadingBoxes ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="h-64 rounded-3xl bg-white border border-flamingo-100 animate-pulse"
                      />
                    ))}
                  </div>
                ) : boxes.length === 0 ? (
                  <Card className="p-10 text-center border-flamingo-100 space-y-2">
                    <Gift className="h-8 w-8 mx-auto text-rose-accent" />
                    <p className="font-serif text-lg font-bold">No Active Hamper Boxes</p>
                    <p className="text-xs text-boutique-muted">
                      Please check back soon or contact our boutique concierge.
                    </p>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {boxes.map((box) => {
                      const isSelected = selectedBox?.id === box.id;
                      const outOfStock = box.stock_quantity <= 0;
                      return (
                        <button
                          key={box.id}
                          type="button"
                          disabled={outOfStock}
                          onClick={() => setSelectedBoxId(box.id)}
                          aria-pressed={isSelected}
                          className={`text-left rounded-3xl border bg-white p-5 transition-all flex flex-col justify-between ${
                            outOfStock
                              ? 'opacity-60 cursor-not-allowed border-flamingo-100'
                              : isSelected
                              ? 'border-rose-accent ring-2 ring-rose-accent/30 shadow-boutique bg-flamingo-50/30'
                              : 'border-flamingo-100 hover:border-flamingo-300 shadow-soft'
                          }`}
                        >
                          <div className="space-y-3">
                            <div className="relative h-44 w-full rounded-2xl overflow-hidden bg-flamingo-50 border border-flamingo-100">
                              {box.image_url ? (
                                <img
                                  src={box.image_url}
                                  alt={box.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="h-full w-full flex items-center justify-center text-rose-accent/60">
                                  <Gift className="h-10 w-10" />
                                </div>
                              )}
                              {box.badge && (
                                <Badge
                                  variant="primary"
                                  className="absolute top-3 left-3 text-[10px]"
                                >
                                  {box.badge}
                                </Badge>
                              )}
                              {outOfStock ? (
                                <Badge
                                  variant="outline"
                                  className="absolute top-3 right-3 bg-white/95 border-rose-300 text-rose-accent text-[10px]"
                                >
                                  Out of Stock
                                </Badge>
                              ) : (
                                <Badge
                                  variant="success"
                                  className="absolute top-3 right-3 text-[10px]"
                                >
                                  Capacity: {box.max_items} gifts
                                </Badge>
                              )}
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <h3 className="font-serif text-lg font-bold text-boutique-text">
                                  {box.name}
                                </h3>
                                {isSelected && (
                                  <span className="h-6 w-6 rounded-full bg-rose-accent text-white flex items-center justify-center shrink-0">
                                    <Check className="h-3.5 w-3.5" />
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-boutique-muted leading-relaxed">
                                {box.description}
                              </p>
                            </div>
                          </div>

                          <div className="mt-4 pt-3 border-t border-flamingo-100 flex items-center justify-between text-xs">
                            <div className="space-y-0.5">
                              {box.dimensions && (
                                <p className="text-[11px] text-boutique-muted">
                                  {box.dimensions}
                                </p>
                              )}
                              <p className="text-[11px] font-medium text-boutique-muted">
                                {outOfStock
                                  ? 'Currently unavailable'
                                  : `${box.stock_quantity} box(es) in stock`}
                              </p>
                            </div>
                            <span className="font-serif text-lg font-bold text-rose-accent">
                              {formatPrice(box.price)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* STEP 2: PICK GIFTS / FILLERS */}
            {step === 2 && (
              <section aria-label="Step 2: Pick Gifts" className="space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <Badge variant="default" className="mb-1.5">
                      Step 2 of 3
                    </Badge>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-boutique-text">
                      Pick Artisanal Gifts &amp; Fillers
                    </h2>
                    <p className="text-xs sm:text-sm text-boutique-muted mt-0.5">
                      Pack 1 to {maxItems} gifts into your{' '}
                      <span className="font-semibold text-boutique-text">
                        {selectedBox?.name}
                      </span>
                      .
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => setStep(1)}>
                      <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                      Change Box
                    </Button>
                    <Button
                      variant="luxury"
                      size="sm"
                      disabled={totalPackedCount < 1 || isOverCapacity}
                      onClick={() => setStep(3)}
                      className="gap-1.5"
                    >
                      Next: Add-ons &amp; Note
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {/* Capacity Meter Banner */}
                <Card className="p-4 border-flamingo-200 bg-white space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-boutique-text flex items-center gap-1.5">
                      <PackageCheck className="h-4 w-4 text-rose-accent" />
                      Box Capacity Meter
                    </span>
                    <span
                      className={`font-bold ${
                        isOverCapacity || isBoxFull
                          ? 'text-rose-accent'
                          : 'text-boutique-text'
                      }`}
                    >
                      {totalPackedCount} / {maxItems} items packed
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-flamingo-100 overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        isOverCapacity || isBoxFull
                          ? 'bg-rose-accent'
                          : 'bg-gradient-to-r from-flamingo-400 to-rose-accent'
                      }`}
                      style={{ width: `${capacityPercent}%` }}
                    />
                  </div>
                  {isOverCapacity && (
                    <p className="text-xs font-semibold text-rose-accent flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                      Remove {totalPackedCount - maxItems} item(s) to fit {selectedBox?.name}.
                    </p>
                  )}
                  {isBoxFull && !isOverCapacity && (
                    <p className="text-[11px] font-semibold text-rose-accent">
                      Hamper Capacity Full — {selectedBox?.name} is at full capacity ({maxItems}/{maxItems}).
                    </p>
                  )}
                </Card>

                {/* Search & Category Filters */}
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="h-4 w-4 text-boutique-light absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search eligible gifts by name or category..."
                      aria-label="Search eligible gifts"
                      className="pl-10"
                    />
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {categoryOptions.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategoryFilter(cat)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                          categoryFilter === cat
                            ? 'bg-rose-accent text-white shadow-sm'
                            : 'bg-white border border-flamingo-200 text-boutique-muted hover:text-rose-accent'
                        }`}
                      >
                        {cat === 'all' ? 'All Gifts' : cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Eligible Filler Grid */}
                {isLoadingFillers ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((n) => (
                      <div
                        key={n}
                        className="h-44 rounded-3xl bg-white border border-flamingo-100 animate-pulse"
                      />
                    ))}
                  </div>
                ) : filteredFillers.length === 0 ? (
                  <Card className="p-8 text-center border-flamingo-100 space-y-2">
                    <p className="font-serif text-base font-bold text-boutique-text">
                      No Matching Hamper Gifts
                    </p>
                    <p className="text-xs text-boutique-muted">
                      Try clearing your search or switching gift categories.
                    </p>
                  </Card>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {filteredFillers.map((product) => {
                      const packedForProduct = productQtyMap.get(product.id) || 0;
                      const stockLimitReached =
                        packedForProduct >= product.stock_quantity;
                      const addDisabled = isBoxFull || stockLimitReached;
                      const requiresConfig = hasRequiredCustomizations(product);
                      const hasOptions =
                        product.variants.length > 1 ||
                        (product.is_customizable &&
                          product.customization_fields.length > 0);
                      const thumb =
                        product.images[0] || BRAND_IDENTITY.logoUrl;

                      return (
                        <Card
                          key={product.id}
                          className="p-4 border-flamingo-100 bg-white flex flex-col justify-between gap-3"
                        >
                          <div className="flex items-start gap-3">
                            <img
                              src={thumb}
                              alt={product.name}
                              className="h-20 w-20 rounded-2xl object-cover border border-flamingo-100 shrink-0"
                            />
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {product.category_name && (
                                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-accent">
                                    {product.category_name}
                                  </span>
                                )}
                                {product.is_customizable && (
                                  <Badge variant="default" className="text-[9px] py-0 px-1.5">
                                    Customizable
                                  </Badge>
                                )}
                              </div>
                              <h3 className="font-serif text-sm font-bold text-boutique-text line-clamp-2">
                                {product.name}
                              </h3>
                              <p className="text-[11px] text-boutique-muted line-clamp-2">
                                {product.description}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2 border-t border-flamingo-100/80 flex items-center justify-between gap-2">
                            <div>
                              <span className="font-serif text-base font-bold text-rose-accent">
                                {formatPrice(product.base_price)}
                              </span>
                              {packedForProduct > 0 && (
                                <span className="ml-2 text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                                  {packedForProduct} packed
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {hasOptions && !requiresConfig && (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={addDisabled}
                                  onClick={() => openFillerConfigurator(product)}
                                  className="h-8 px-2.5 text-[11px]"
                                  title="Customize options"
                                >
                                  <SlidersHorizontal className="h-3 w-3 mr-1" />
                                  Options
                                </Button>
                              )}

                              <Button
                                type="button"
                                variant={requiresConfig ? 'secondary' : 'luxury'}
                                size="sm"
                                disabled={addDisabled}
                                onClick={() => handleQuickOrConfigureAdd(product)}
                                className="h-8 px-3 text-xs gap-1"
                              >
                                <Plus className="h-3.5 w-3.5" />
                                {requiresConfig ? 'Personalize & Add' : 'Add'}
                              </Button>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </section>
            )}

            {/* STEP 3: ADD-ONS & GREETING NOTE */}
            {step === 3 && (
              <section aria-label="Step 3: Add-ons and Greeting Note" className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <Badge variant="default" className="mb-1.5">
                      Step 3 of 3
                    </Badge>
                    <h2 className="font-serif text-2xl sm:text-3xl font-bold text-boutique-text">
                      Finishing Touches &amp; Wax-Sealed Note
                    </h2>
                    <p className="text-xs sm:text-sm text-boutique-muted mt-0.5">
                      Select luxury ribbons, botanical accents, and compose your greeting card message.
                    </p>
                  </div>

                  <Button variant="outline" size="sm" onClick={() => setStep(2)}>
                    <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                    Back to Gifts
                  </Button>
                </div>

                {/* Add-ons Grid */}
                <div className="space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-rose-accent">
                    Luxury Packaging Add-ons (Optional)
                  </h3>

                  {isLoadingAddons ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {[1, 2].map((n) => (
                        <div
                          key={n}
                          className="h-28 rounded-3xl bg-white border border-flamingo-100 animate-pulse"
                        />
                      ))}
                    </div>
                  ) : addons.length === 0 ? (
                    <Card className="p-6 border-flamingo-100 text-xs text-boutique-muted">
                      No additional wrapping add-ons configured right now.
                    </Card>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {addons.map((addon) => {
                        const isChecked = selectedAddonIds.includes(addon.id);
                        return (
                          <button
                            key={addon.id}
                            type="button"
                            onClick={() => toggleAddon(addon.id)}
                            aria-pressed={isChecked}
                            className={`text-left rounded-3xl border p-4 transition-all flex items-start gap-3 ${
                              isChecked
                                ? 'border-rose-accent bg-flamingo-50/60 ring-1 ring-rose-accent shadow-sm'
                                : 'border-flamingo-100 bg-white hover:border-flamingo-300'
                            }`}
                          >
                            {addon.image_url ? (
                              <img
                                src={addon.image_url}
                                alt={addon.name}
                                className="h-14 w-14 rounded-2xl object-cover border border-flamingo-100 shrink-0"
                              />
                            ) : (
                              <div className="h-12 w-12 rounded-2xl bg-flamingo-50 border border-flamingo-100 flex items-center justify-center text-rose-accent shrink-0">
                                <Sparkles className="h-5 w-5" />
                              </div>
                            )}
                            <div className="flex-1 min-w-0 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <Badge variant="outline" className="text-[9px] py-0 px-1.5">
                                  {ADDON_TYPE_LABELS[addon.addon_type] || addon.addon_type}
                                </Badge>
                                <span className="text-xs font-bold text-rose-accent">
                                  {addon.price === 0 ? 'Complimentary' : `+${formatPrice(addon.price)}`}
                                </span>
                              </div>
                              <p className="font-serif text-sm font-bold text-boutique-text">
                                {addon.name}
                              </p>
                              <p className="text-[11px] text-boutique-muted leading-relaxed">
                                {addon.description}
                              </p>
                            </div>
                            <div
                              className={`h-5 w-5 rounded-full flex items-center justify-center shrink-0 mt-1 ${
                                isChecked
                                  ? 'bg-rose-accent text-white'
                                  : 'border border-flamingo-300 text-transparent'
                              }`}
                            >
                              <Check className="h-3 w-3" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Wax-Sealed Greeting Note */}
                <Card className="p-5 sm:p-6 border-flamingo-200 bg-white space-y-3">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="hamper-greeting-note"
                      className="text-xs font-bold uppercase tracking-wider text-rose-accent"
                    >
                      Complimentary Wax-Sealed Greeting Note
                    </label>
                    <span className="text-[11px] font-medium text-boutique-muted">
                      {greetingNote.length}/300
                    </span>
                  </div>

                  <textarea
                    id="hamper-greeting-note"
                    rows={4}
                    maxLength={300}
                    value={greetingNote}
                    onChange={(e) => setGreetingNote(e.target.value)}
                    placeholder="Write a heartfelt message for your loved one..."
                    className="w-full rounded-2xl border border-flamingo-200 bg-flamingo-50/30 px-4 py-3 text-sm text-boutique-text placeholder:text-boutique-light focus:bg-white focus:border-flamingo-400 focus:outline-none focus:ring-2 focus:ring-flamingo-400 transition-all"
                  />

                  {greetingNote.trim() && (
                    <div className="rounded-2xl border border-dashed border-flamingo-300 bg-flamingo-50/40 p-4 space-y-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-accent block">
                        Wax-Sealed Card Preview
                      </span>
                      <p className="font-serif italic text-sm text-boutique-text">
                        &ldquo;{greetingNote.trim()}&rdquo;
                      </p>
                    </div>
                  )}
                </Card>
              </section>
            )}
          </div>

          {/* Right Persistent Live Itemized Price Breakdown */}
          <aside className="lg:col-span-5 xl:col-span-4">
            <Card className="p-6 border-flamingo-200 bg-white shadow-boutique space-y-5 sticky top-24">
              <div className="flex items-center justify-between pb-3 border-b border-flamingo-100">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-flamingo-100 flex items-center justify-center text-rose-accent">
                    <Gift className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg font-bold text-boutique-text">
                      Live Hamper Summary
                    </h3>
                    <p className="text-[11px] font-semibold text-rose-accent">
                      Itemized Breakdown
                    </p>
                  </div>
                </div>
                <Badge variant={isOverCapacity ? 'accent' : 'default'} className="text-[10px]">
                  {totalPackedCount} / {maxItems || '—'} packed
                </Badge>
              </div>

              {isOverCapacity && selectedBox && (
                <div className="rounded-2xl border border-rose-300 bg-rose-50/70 p-3 text-xs text-rose-accent font-semibold flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    This box fits up to {selectedBox.max_items} gifts. Please remove{' '}
                    {totalPackedCount - selectedBox.max_items} item(s) before adding to bag.
                  </span>
                </div>
              )}

              {/* Box Line */}
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-flamingo-100/70">
                  <span className="text-boutique-muted font-medium">Luxury Box</span>
                  <div className="text-right">
                    <span className="font-semibold text-boutique-text block">
                      {selectedBox ? selectedBox.name : 'Not selected'}
                    </span>
                    <span className="font-bold text-rose-accent">
                      {formatPrice(breakdown.boxPrice)}
                    </span>
                  </div>
                </div>

                {/* Packed Fillers List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-boutique-muted font-medium">
                      Packed Gifts ({totalPackedCount})
                    </span>
                    <span className="font-semibold text-boutique-text">
                      {formatPrice(breakdown.fillersTotal)}
                    </span>
                  </div>

                  {fillerItems.length === 0 ? (
                    <div className="rounded-2xl bg-flamingo-50/50 border border-flamingo-100 p-3 text-[11px] text-boutique-muted italic">
                      No gifts packed yet. Pick 1 to {maxItems || 1} items in Step 2.
                    </div>
                  ) : (
                    <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {fillerItems.map((item, index) => (
                        <li
                          key={`${item.productId}-${item.variantId || 'std'}-${index}`}
                          className="rounded-2xl border border-flamingo-100 bg-flamingo-50/30 p-2.5 space-y-1.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-semibold text-boutique-text truncate">
                                {item.name}
                              </p>
                              {item.variantLabel && (
                                <p className="text-[10px] text-boutique-muted">
                                  Option: {item.variantLabel}
                                </p>
                              )}
                              {item.customizationValues &&
                                Object.keys(item.customizationValues).length > 0 && (
                                  <p className="text-[10px] text-rose-accent font-medium">
                                    Personalized details attached
                                  </p>
                                )}
                            </div>
                            <button
                              type="button"
                              onClick={() => removeFillerAt(index)}
                              aria-label={`Remove ${item.name}`}
                              className="text-boutique-light hover:text-rose-accent p-0.5 shrink-0"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="inline-flex items-center rounded-xl border border-flamingo-200 bg-white p-0.5">
                              <button
                                type="button"
                                onClick={() => updateFillerQuantity(index, -1)}
                                aria-label={`Decrease quantity for ${item.name}`}
                                className="p-1 text-boutique-muted hover:text-rose-accent"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="px-2 text-[11px] font-bold">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() => updateFillerQuantity(index, 1)}
                                disabled={isBoxFull}
                                aria-label={`Increase quantity for ${item.name}`}
                                className="p-1 text-boutique-muted hover:text-rose-accent disabled:opacity-40"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <span className="font-bold text-rose-accent">
                              {formatPrice(item.unitPrice * item.quantity)}
                            </span>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Add-ons Breakdown */}
                <div className="pt-2 border-t border-flamingo-100/70 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-boutique-muted font-medium">
                      Add-ons ({selectedAddons.length})
                    </span>
                    <span className="font-semibold text-boutique-text">
                      {formatPrice(breakdown.addonsTotal)}
                    </span>
                  </div>
                  {selectedAddons.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedAddons.map((addon) => (
                        <Badge key={addon.id} variant="outline" className="text-[10px] py-0">
                          {addon.name}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {/* Greeting Note Summary */}
                {greetingNote.trim() && (
                  <div className="rounded-2xl border border-dashed border-flamingo-300 bg-flamingo-50/40 p-2.5 text-[11px]">
                    <span className="text-[10px] font-bold uppercase text-rose-accent block">
                      Greeting Card Message
                    </span>
                    <p className="font-serif italic text-boutique-text line-clamp-2 mt-0.5">
                      &ldquo;{greetingNote.trim()}&rdquo;
                    </p>
                  </div>
                )}

                {/* Grand Total */}
                <div className="pt-4 border-t-2 border-flamingo-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-boutique-muted">
                      Bespoke Hamper Total
                    </span>
                    <span
                      data-testid="hamper-total-price"
                      className="font-serif text-2xl font-bold text-rose-accent"
                    >
                      {formatPrice(breakdown.unitTotal)}
                    </span>
                  </div>
                  <p className="text-[11px] text-boutique-muted flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5 text-rose-accent shrink-0" />
                    {breakdown.unitTotal >= freeShippingThreshold
                      ? 'Qualifies for FREE Pan-India Delivery!'
                      : `Free Pan-India delivery above ${formatPrice(freeShippingThreshold)}`}
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="luxury"
                size="lg"
                disabled={!canAddToBag}
                onClick={handleAddHamperToBag}
                className="w-full gap-2 shadow-boutique text-sm font-semibold"
              >
                <Gift className="h-4 w-4" />
                Add Bespoke Hamper to Bag
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Card>
          </aside>
        </div>
      </main>

      {/* Customizable Filler Dialog */}
      <Dialog
        open={Boolean(configuringProduct)}
        onOpenChange={(open) => {
          if (!open) setConfiguringProduct(null);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          {configuringProduct && (
            <>
              <DialogHeader>
                <DialogTitle className="font-serif">
                  Configure {configuringProduct.name}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  Choose your preferred option and complete personalization before packing into your hamper.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2">
                {configuringProduct.variants.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-boutique-text block">
                      Select Option / Size
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {configuringProduct.variants.map((variant) => {
                        const isActive = variant.id === configVariantId;
                        return (
                          <button
                            key={variant.id}
                            type="button"
                            onClick={() => setConfigVariantId(variant.id)}
                            className={`px-3 py-1.5 rounded-2xl border text-xs font-semibold transition-all ${
                              isActive
                                ? 'border-rose-accent bg-flamingo-100 text-rose-accent'
                                : 'border-flamingo-200 bg-white text-boutique-text hover:border-flamingo-400'
                            }`}
                          >
                            {variant.label}
                            {variant.price_delta !== 0 && (
                              <span className="ml-1 opacity-80">
                                ({variant.price_delta > 0 ? '+' : ''}
                                {formatPrice(variant.price_delta)})
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {configuringProduct.is_customizable &&
                  configuringProduct.customization_fields.length > 0 && (
                    <PersonalizationStudio
                      fields={configuringProduct.customization_fields}
                      values={configCustomValues}
                      errors={configCustomErrors}
                      onChange={(key, val) => {
                        setConfigCustomValues((prev) => ({ ...prev, [key]: val }));
                        setConfigCustomErrors((prev) => ({ ...prev, [key]: '' }));
                      }}
                    />
                  )}

                {configuringPriceBreakdown && (
                  <div className="flex items-center justify-between rounded-2xl bg-flamingo-50/70 border border-flamingo-100 px-4 py-2.5 text-xs">
                    <span className="font-semibold text-boutique-muted">
                      Configured Gift Unit Price
                    </span>
                    <span className="font-serif text-lg font-bold text-rose-accent">
                      {formatPrice(configuringPriceBreakdown.unitTotal)}
                    </span>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfiguringProduct(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="luxury"
                  size="sm"
                  onClick={handleConfirmConfigurableFiller}
                >
                  Confirm &amp; Pack Gift
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Standalone CartDrawer & Toaster for Full-Screen Route */}
      <CartDrawer />
      <Toaster />
    </div>
  );
};
