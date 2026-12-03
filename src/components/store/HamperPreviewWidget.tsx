import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gift, Check, Sparkles, Plus, Trash2, ArrowRight, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useHamperBoxes, useHamperFillers } from '@/hooks/useHampers';
import { calculateHamperPrice, calculateProductUnitPrice } from '@/lib/pricing';
import { useCartStore } from '@/stores/cartStore';
import { useUIStore } from '@/stores/uiStore';
import { useToast } from '@/components/ui/use-toast';
import { formatPrice } from '@/lib/utils';
import { BRAND_IDENTITY } from '@/types/brand';
import type { CatalogProduct } from '@/types/catalog';
import type { CartHamperConfig, CartHamperFillerItem, HamperBox } from '@/types/hamper';

function isQuickPickEligible(product: CatalogProduct): boolean {
  if (!product.is_customizable || !Array.isArray(product.customization_fields)) {
    return true;
  }
  return !product.customization_fields.some((f) => f.is_required);
}

export const HamperPreviewWidget: React.FC = () => {
  const { addItem } = useCartStore();
  const setIsCartOpen = useUIStore((s) => s.setIsCartOpen);
  const { toast } = useToast();

  const { data: boxes = [], isLoading: isLoadingBoxes } = useHamperBoxes(false);
  const { data: fillers = [], isLoading: isLoadingFillers } = useHamperFillers(false);

  const previewBoxes = useMemo(() => boxes.slice(0, 3), [boxes]);
  const quickPickFillers = useMemo(() => {
    const simpleFirst = fillers.filter(isQuickPickEligible);
    return simpleFirst.slice(0, 6);
  }, [fillers]);

  const [selectedBoxId, setSelectedBoxId] = useState<string | null>(null);
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [greetingNote, setGreetingNote] = useState('With all my love, always.');

  const hasSeededPreviewRef = useRef(false);

  useEffect(() => {
    if (previewBoxes.length === 0) return;
    if (!selectedBoxId || !previewBoxes.some((b) => b.id === selectedBoxId)) {
      const firstAvailable =
        previewBoxes.find((b) => b.stock_quantity > 0) || previewBoxes[0];
      setSelectedBoxId(firstAvailable.id);
    }
  }, [previewBoxes, selectedBoxId]);

  const selectedBox: HamperBox | null = useMemo(
    () =>
      previewBoxes.find((b) => b.id === selectedBoxId) ||
      previewBoxes[0] ||
      null,
    [previewBoxes, selectedBoxId]
  );

  useEffect(() => {
    if (
      hasSeededPreviewRef.current ||
      !selectedBox ||
      quickPickFillers.length === 0
    ) {
      return;
    }
    hasSeededPreviewRef.current = true;
    const initialCount = Math.min(2, selectedBox.max_items, quickPickFillers.length);
    setSelectedProductIds(
      quickPickFillers.slice(0, initialCount).map((p) => p.id)
    );
  }, [selectedBox, quickPickFillers]);

  const selectedProducts = useMemo(
    () =>
      selectedProductIds
        .map((id) => quickPickFillers.find((p) => p.id === id))
        .filter((p): p is CatalogProduct => Boolean(p)),
    [selectedProductIds, quickPickFillers]
  );

  const fillerItems: CartHamperFillerItem[] = useMemo(
    () =>
      selectedProducts.map((product) => {
        const defaultVariant = product.variants[0];
        const pricing = calculateProductUnitPrice(
          product,
          defaultVariant?.id,
          {}
        );
        return {
          productId: product.id,
          name: product.name,
          unitPrice: pricing.unitTotal,
          quantity: 1,
          variantId: defaultVariant?.id,
          variantLabel: defaultVariant?.label,
        };
      }),
    [selectedProducts]
  );

  const breakdown = useMemo(
    () =>
      calculateHamperPrice({
        boxPrice: selectedBox?.price ?? 0,
        fillerItems,
        addons: [],
      }),
    [selectedBox?.price, fillerItems]
  );

  const maxItems = selectedBox?.max_items ?? 4;
  const isOverCapacity = selectedProducts.length > maxItems;

  const toggleItem = (product: CatalogProduct) => {
    if (selectedProductIds.includes(product.id)) {
      setSelectedProductIds((prev) => prev.filter((id) => id !== product.id));
      return;
    }

    if (!selectedBox || selectedBox.stock_quantity <= 0) {
      toast({
        title: 'Choose an Available Box',
        description: 'Please select an in-stock luxury box first.',
        variant: 'destructive',
      });
      return;
    }

    if (selectedProducts.length >= selectedBox.max_items) {
      toast({
        title: 'Hamper Capacity Full',
        description: `${selectedBox.name} holds up to ${selectedBox.max_items} carefully nestled items.`,
        variant: 'default',
      });
      return;
    }

    setSelectedProductIds((prev) => [...prev, product.id]);
  };

  const handleAddHamperToCart = () => {
    if (!selectedBox || selectedBox.stock_quantity <= 0) {
      toast({
        title: 'Box Unavailable',
        description: 'Please choose an available hamper box.',
        variant: 'destructive',
      });
      return;
    }

    if (fillerItems.length === 0) {
      toast({
        title: 'Empty Hamper',
        description: 'Please select at least 1 artisanal gift item to pack inside your hamper.',
        variant: 'destructive',
      });
      return;
    }

    if (fillerItems.length > selectedBox.max_items) {
      toast({
        title: 'Hamper Capacity Exceeded',
        description: `Remove ${fillerItems.length - selectedBox.max_items} item(s) to fit ${selectedBox.name}.`,
        variant: 'destructive',
      });
      return;
    }

    const trimmedNote = greetingNote.trim();
    const hamperConfig: CartHamperConfig = {
      boxId: selectedBox.id,
      boxName: selectedBox.name,
      boxPrice: selectedBox.price,
      maxItems: selectedBox.max_items,
      fillerItems,
      addonIds: [],
      addonNames: [],
      addonsPrice: 0,
      greetingNote: trimmedNote || undefined,
    };

    addItem({
      id: `custom-hamper-${selectedBox.id}-${Date.now()}`,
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
      description: `${selectedBox.name} with ${fillerItems.length} item(s) added.`,
      variant: 'flamingo',
    });
    setIsCartOpen(true);
  };

  if (isLoadingBoxes && isLoadingFillers) {
    return (
      <div className="rounded-3xl border border-flamingo-200 bg-white p-6 sm:p-10 shadow-boutique">
        <div className="h-80 rounded-2xl bg-flamingo-50/70 animate-pulse" />
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-flamingo-200 bg-white p-6 sm:p-10 shadow-boutique">
      <div className="text-center max-w-2xl mx-auto mb-8 space-y-2.5">
        <Badge variant="accent" className="gap-1">
          <Sparkles className="h-3 w-3" />
          Interactive 3-Step Experience
        </Badge>
        <h3 className="font-serif text-2xl sm:text-3xl font-bold text-boutique-text">
          Curate a Box They&apos;ll Keep Long After the Occasion
        </h3>
        <p className="text-xs sm:text-sm text-boutique-muted">
          Preview and confirm your custom touches on WhatsApp before dispatch.
        </p>
        <div className="pt-1">
          <Link
            to="/hamper-builder"
            state={{
              boxId: selectedBox?.id,
              fillerIds: selectedProductIds,
              greetingNote,
            }}
          >
            <Button variant="outline" size="sm" className="gap-1.5 text-xs">
              Open Full-Screen Hamper Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Step 1 & 2: Selection Canvas */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Packaging Box */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-rose-accent block">
                  Step 1 — Pick the Keepsake Box (₹399–₹899)
                </span>
                <p className="text-[11px] text-boutique-muted">
                  Start with sturdy, gift-ready packaging—live pricing updates as you build.
                </p>
              </div>
              {selectedBox && (
                <span className="text-xs text-boutique-muted">
                  Selected: {selectedBox.name}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {previewBoxes.map((box) => {
                const isSelected = selectedBox?.id === box.id;
                const outOfStock = box.stock_quantity <= 0;
                return (
                  <button
                    key={box.id}
                    type="button"
                    disabled={outOfStock}
                    onClick={() => setSelectedBoxId(box.id)}
                    className={`text-left p-3 rounded-2xl border transition-all text-xs flex flex-col justify-between ${
                      outOfStock
                        ? 'opacity-50 cursor-not-allowed border-flamingo-100 bg-white'
                        : isSelected
                        ? 'border-rose-accent bg-flamingo-50/70 shadow-sm ring-1 ring-rose-accent'
                        : 'border-flamingo-100 hover:border-flamingo-300 bg-white'
                    }`}
                  >
                    <div>
                      <div className="h-20 w-full rounded-xl overflow-hidden mb-2 bg-flamingo-50 flex items-center justify-center">
                        {box.image_url ? (
                          <img
                            src={box.image_url}
                            alt={box.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <Gift className="h-6 w-6 text-rose-accent/60" />
                        )}
                      </div>
                      <p className="font-semibold text-boutique-text line-clamp-1">
                        {box.name}
                      </p>
                      <p className="text-[10px] text-boutique-muted line-clamp-2 mt-0.5">
                        Up to {box.max_items} gifts • {box.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-flamingo-100/60">
                      <span className="font-bold text-rose-accent">
                        +{formatPrice(box.price)}
                      </span>
                      {isSelected && (
                        <span className="h-4 w-4 rounded-full bg-rose-accent text-white flex items-center justify-center text-[10px]">
                          ✓
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Pick Products */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-accent">
                Step 2: Nest Handcrafted Gifts ({selectedProducts.length}/{maxItems} items)
              </span>
              <span className="text-[11px] text-boutique-muted">
                Tap to add or remove
              </span>
            </div>

            {isOverCapacity && selectedBox && (
              <div className="rounded-2xl border border-rose-300 bg-rose-50/70 p-2.5 text-[11px] text-rose-accent font-semibold flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Remove {selectedProducts.length - selectedBox.max_items} item(s) to fit{' '}
                  {selectedBox.name} (max {selectedBox.max_items}).
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {quickPickFillers.map((item) => {
                const isPacked = selectedProductIds.includes(item.id);
                const thumb = item.images[0] || BRAND_IDENTITY.logoUrl;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => toggleItem(item)}
                    className={`flex items-center gap-3 p-3 rounded-2xl border transition-all text-left text-xs ${
                      isPacked
                        ? 'border-rose-accent bg-flamingo-50/80 shadow-sm ring-1 ring-rose-accent'
                        : 'border-flamingo-100 hover:border-flamingo-200 bg-white'
                    }`}
                  >
                    <img
                      src={thumb}
                      alt={item.name}
                      className="h-14 w-14 rounded-xl object-cover border border-flamingo-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] text-rose-accent font-semibold uppercase tracking-wider">
                        {item.category_name || 'Boutique Gift'}
                      </span>
                      <p className="font-medium text-boutique-text truncate">
                        {item.name}
                      </p>
                      <p className="font-bold text-rose-accent mt-0.5">
                        {formatPrice(item.base_price)}
                      </p>
                    </div>
                    <div
                      className={`h-6 w-6 rounded-full flex items-center justify-center shrink-0 text-xs font-bold transition-colors ${
                        isPacked
                          ? 'bg-rose-accent text-white'
                          : 'border border-flamingo-200 text-boutique-muted hover:border-flamingo-400'
                      }`}
                    >
                      {isPacked ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Complimentary Wax-Sealed Note */}
          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-wider text-rose-accent block">
              Step 3: Complimentary Wax-Sealed Greeting Note
            </label>
            <input
              type="text"
              maxLength={300}
              value={greetingNote}
              onChange={(e) => setGreetingNote(e.target.value)}
              placeholder="e.g. Happy Anniversary to the love of my life!"
              className="w-full h-11 px-4 rounded-2xl border border-flamingo-200 bg-flamingo-50/30 text-xs text-boutique-text focus:bg-white focus:outline-none focus:ring-2 focus:ring-flamingo-400 transition-all"
            />
          </div>
        </div>

        {/* Live Hamper Summary Box */}
        <div className="lg:col-span-5">
          <Card className="p-6 border-flamingo-200 bg-gradient-to-b from-white via-flamingo-50/30 to-flamingo-50/60 shadow-boutique space-y-5 sticky top-28">
            <div className="flex items-center gap-3 pb-3 border-b border-flamingo-100">
              <div className="h-10 w-10 rounded-full bg-flamingo-100 flex items-center justify-center text-rose-accent">
                <Gift className="h-5 w-5" />
              </div>
              <div>
                <h4 className="font-serif font-bold text-base text-boutique-text">
                  Hamper Live Summary
                </h4>
                <p className="text-[11px] text-rose-accent font-semibold">
                  Personalized for your recipient
                </p>
              </div>
            </div>

            {/* Selected Box Pill */}
            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center py-1">
                <span className="text-boutique-muted">Packaging:</span>
                <span className="font-semibold text-boutique-text">
                  {selectedBox
                    ? `${selectedBox.name} (${formatPrice(selectedBox.price)})`
                    : 'No active box'}
                </span>
              </div>

              {/* Items List */}
              <div className="pt-2 border-t border-flamingo-100/70">
                <span className="text-boutique-muted block mb-1.5 font-medium">
                  Packed Items ({selectedProducts.length}/{maxItems}):
                </span>
                {selectedProducts.length === 0 ? (
                  <p className="text-[11px] text-boutique-light italic">
                    No items selected yet. Choose items above.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {selectedProducts.map((item, idx) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-xl border border-flamingo-100 text-[11px]"
                      >
                        <span className="truncate pr-2 font-medium">{item.name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-semibold text-rose-accent">
                            {formatPrice(fillerItems[idx]?.unitPrice ?? item.base_price)}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleItem(item)}
                            className="text-boutique-light hover:text-rose-accent p-0.5"
                            title="Remove"
                            aria-label={`Remove ${item.name}`}
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Note Preview */}
              {greetingNote.trim() && (
                <div className="pt-2 border-t border-flamingo-100/70 text-[11px] bg-white/70 p-2.5 rounded-xl border border-dashed border-flamingo-300">
                  <span className="font-bold text-rose-accent block text-[10px] uppercase">
                    Handwritten Card Message:
                  </span>
                  <p className="italic text-boutique-text mt-0.5 font-serif">
                    &quot;{greetingNote.trim()}&quot;
                  </p>
                </div>
              )}

              {/* Total Calculation */}
              <div className="pt-4 border-t-2 border-flamingo-200 flex items-center justify-between">
                <div>
                  <span className="text-xs text-boutique-muted block">Curated Hamper Price</span>
                  <span className="text-[10px] text-emerald-600 font-bold">
                    ✓ Includes Luxury Silk Ribbon &amp; Courier Box
                  </span>
                </div>
                <span className="font-serif text-2xl font-bold text-rose-accent">
                  {formatPrice(breakdown.unitTotal)}
                </span>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2.5">
              <Button
                type="button"
                variant="luxury"
                size="lg"
                disabled={!selectedBox || selectedBox.stock_quantity <= 0 || isOverCapacity}
                onClick={handleAddHamperToCart}
                className="w-full gap-2 shadow-boutique font-semibold text-sm"
              >
                <Gift className="h-4 w-4" />
                Add Bespoke Hamper to Bag
                <ArrowRight className="h-4 w-4" />
              </Button>

              <Link
                to="/hamper-builder"
                state={{
                  boxId: selectedBox?.id,
                  fillerIds: selectedProductIds,
                  greetingNote,
                }}
                className="block text-center text-xs font-semibold text-rose-accent hover:underline"
              >
                Need photo gifts, ribbons, or more capacity? Open Full-Screen Studio &rarr;
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
