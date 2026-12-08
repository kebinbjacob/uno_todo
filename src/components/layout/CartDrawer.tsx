import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Truck,
  Image as ImageIcon,
  Gift,
} from 'lucide-react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useUIStore } from '@/stores/uiStore';
import { useCartStore } from '@/stores/cartStore';
import { useStoreSettings } from '@/hooks/useCatalog';
import { useHamperAddons } from '@/hooks/useHampers';
import { calculateDeliveryCharge } from '@/lib/pricing';
import { formatPrice } from '@/lib/utils';

export const CartDrawer: React.FC = () => {
  const navigate = useNavigate();
  const { isCartOpen, setIsCartOpen } = useUIStore();
  const { items, updateQuantity, removeItem, getSubtotal, getTotalItems } =
  
  useCartStore();
  const { data: settings } = useStoreSettings();
  const { data: allAddons = [] } = useHamperAddons(true);

  const addonNameMap = React.useMemo(
    () => new Map(allAddons.map((addon) => [addon.id, addon.name])),
    [allAddons]
  );

  const totalItems = getTotalItems();
  const subtotal = getSubtotal();
  const freeShippingThreshold = settings?.free_shipping_threshold ?? 999;
  const deliveryFee = calculateDeliveryCharge(subtotal, settings);
  const amountToFreeShipping = Math.max(0, freeShippingThreshold - subtotal);
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotal / Math.max(1, freeShippingThreshold)) * 100)
  );

  const handleCheckoutClick = () => {
    setIsCartOpen(false);
    navigate('/checkout');
  };

  return (
    <Sheet open={isCartOpen} onOpenChange={setIsCartOpen}>
      <SheetContent side="right" className="flex flex-col h-full w-full sm:max-w-md p-6">
        <SheetHeader className="pb-4 border-b border-flamingo-100">
          <div className="flex items-center justify-between">
            <SheetTitle className="flex items-center gap-2 text-xl font-serif text-rose-accent">
              <ShoppingBag className="h-5 w-5" />
              Your Shopping Bag ({totalItems})
            </SheetTitle>
          </div>

          {/* Free Shipping Progress Bar */}
          <div className="pt-2 space-y-1.5 text-left">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 text-boutique-muted font-medium">
                <Truck className="h-3.5 w-3.5 text-rose-accent" />
                {amountToFreeShipping > 0
                  ? `Add ${formatPrice(amountToFreeShipping)} more for FREE Delivery`
                  : 'You have unlocked FREE Pan-India Delivery!'}
              </span>
              <span className="font-bold text-rose-accent text-[11px]">{freeShippingProgress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-flamingo-100 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-flamingo-400 to-rose-accent transition-all duration-500 rounded-full"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4">
            <div className="h-20 w-20 rounded-full bg-flamingo-50 flex items-center justify-center text-rose-accent/40 shadow-inner">
              <ShoppingBag className="h-10 w-10" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-semibold text-boutique-text">
                Your boutique bag is empty
              </h3>
              <p className="text-xs text-boutique-muted max-w-xs leading-relaxed">
                Explore our personalized collections, custom portraits, artisanal perfumes, and bespoke gift hampers!
              </p>
            </div>
            <Button
              variant="default"
              size="sm"
              onClick={() => {
                setIsCartOpen(false);
                navigate('/shop');
              }}
              className="mt-2 gap-2"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Browse Catalog
            </Button>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-3 p-3.5 rounded-2xl border border-flamingo-100 bg-white shadow-soft transition-all"
              >
                <img
                  src={item.imageUrl}
                  alt={item.name}
                  className="h-20 w-20 rounded-xl object-cover border border-flamingo-100 shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-serif text-sm font-semibold text-boutique-text leading-snug line-clamp-1">
                      {item.name}
                    </h4>
                    <button
                      onClick={() => removeItem(item.id)}
                      className="p-1 text-boutique-light hover:text-rose-accent transition-colors"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.selectedVariant && (
                    <p className="text-[11px] text-boutique-muted font-medium">
                      Option: {item.selectedVariant}
                    </p>
                  )}

                  <p className="text-xs font-bold text-rose-accent">
                    {formatPrice(item.price)}
                  </p>

                  {item.isHamper && item.hamperConfig ? (
                    <div className="bg-flamingo-50/70 border border-flamingo-200 rounded-xl p-2.5 space-y-1.5 text-[11px]">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="default" className="text-[9px] py-0 px-1.5 gap-1">
                          <Gift className="h-2.5 w-2.5" />
                          Bespoke Hamper
                        </Badge>
                        <span className="text-[10px] font-medium text-boutique-muted truncate">
                          Box: {item.hamperConfig.boxName}
                        </span>
                      </div>

                      {item.hamperConfig.fillerItems.length > 0 && (
                        <div className="space-y-0.5">
                          <span className="text-[10px] font-semibold text-rose-accent block">
                            Packed Gifts (
                            {item.hamperConfig.fillerItems.reduce(
                              (sum, f) => sum + f.quantity,
                              0
                            )}
                            ):
                          </span>
                          <ul className="space-y-0.5 text-[10px] text-boutique-text">
                            {item.hamperConfig.fillerItems.map((filler, idx) => (
                              <li key={`${filler.productId}-${filler.variantId || 'std'}-${idx}`}>
                                {filler.quantity}× {filler.name}
                                {filler.variantLabel ? ` (${filler.variantLabel})` : ''}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {item.hamperConfig.addonIds.length > 0 && (
                        <div className="text-[10px] text-boutique-muted">
                          <span className="font-semibold text-rose-accent">Add-ons: </span>
                          {(item.hamperConfig.addonNames &&
                          item.hamperConfig.addonNames.length ===
                            item.hamperConfig.addonIds.length
                            ? item.hamperConfig.addonNames
                            : item.hamperConfig.addonIds.map(
                                (id) => addonNameMap.get(id) || 'Boutique Add-on'
                              )
                          ).join(', ')}
                        </div>
                      )}

                      {item.hamperConfig.greetingNote && (
                        <p className="text-[10px] font-serif italic text-boutique-text border-t border-flamingo-200/70 pt-1">
                          Card Note: &ldquo;{item.hamperConfig.greetingNote}&rdquo;
                        </p>
                      )}
                    </div>
                  ) : (
                    item.customization?.textEngraving && (
                      <div className="p-1.5 rounded-lg bg-flamingo-50 border border-flamingo-100 text-[10px] text-boutique-muted">
                        <span className="font-semibold text-rose-accent">Custom: </span>
                        {item.customization.textEngraving}
                      </div>
                    )
                  )}

                  {item.customization?.uploadedPhotoPath && (
                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-medium text-emerald-800">
                      <ImageIcon className="h-3 w-3" />
                      Reference photo attached
                    </div>
                  )}

                  {/* Quantity Controller */}
                  <div className="flex items-center justify-between pt-1">
                    <div className="flex items-center rounded-xl border border-flamingo-200 bg-flamingo-50/50 p-0.5">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        className="p-1 hover:text-rose-accent text-boutique-muted transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-bold text-boutique-text">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="p-1 hover:text-rose-accent text-boutique-muted transition-colors"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <span className="text-xs font-semibold text-boutique-text">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {items.length > 0 && (
          <SheetFooter className="border-t border-flamingo-100 pt-4 flex flex-col space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-boutique-muted text-xs">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="flex justify-between text-boutique-muted text-xs">
                <span>Delivery Charge</span>
                <span>
                  {deliveryFee === 0
                    ? 'FREE'
                    : `${formatPrice(deliveryFee)} (Free above ${formatPrice(freeShippingThreshold)})`}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-boutique-text pt-2 border-t border-flamingo-100">
                <span>Estimated Total</span>
                <span className="text-rose-accent font-serif text-lg">
                  {formatPrice(subtotal + deliveryFee)}
                </span>
              </div>
            </div>

            <Button
              variant="luxury"
              size="lg"
              onClick={handleCheckoutClick}
              className="w-full gap-2 shadow-boutique text-sm font-semibold"
            >
              Proceed to Boutique Checkout
              <ArrowRight className="h-4 w-4" />
            </Button>

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-boutique-muted pt-1">
              <ShieldCheck className="h-3.5 w-3.5 text-rose-accent" />
              <span>Manual UPI / Bank Transfer / COD Verified</span>
            </div>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
};
