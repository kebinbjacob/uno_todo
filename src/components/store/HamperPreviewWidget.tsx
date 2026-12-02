import React, { useState } from 'react';
import { Gift, Check, Sparkles, Plus, Trash2, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useCartStore } from '@/stores/cartStore';
import { useToast } from '@/components/ui/use-toast';
import { formatPrice } from '@/lib/utils';

interface BoxOption {
  id: string;
  name: string;
  price: number;
  image: string;
  description: string;
}

interface ItemOption {
  id: string;
  name: string;
  price: number;
  category: string;
  image: string;
}

const BOX_OPTIONS: BoxOption[] = [
  {
    id: 'box-flamingo',
    name: 'Signature Flamingo Pink Box',
    price: 399,
    image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?q=80&w=400&auto=format&fit=crop',
    description: 'Sturdy matte flamingo pink rigid gift box with embossed silver foil logo.',
  },
  {
    id: 'box-velvet',
    name: 'Blush Velvet Luxury Trunk',
    price: 699,
    image: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?q=80&w=400&auto=format&fit=crop',
    description: 'Plush velvet casing with magnetic closure and rose gold metallic clasps.',
  },
  {
    id: 'box-wood',
    name: 'Artisan Pine Wood Keepsake Chest',
    price: 899,
    image: 'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?q=80&w=400&auto=format&fit=crop',
    description: 'Rustic hand-carved natural pine wood box with brass hinge and wax seal.',
  },
];

const AVAILABLE_ITEMS: ItemOption[] = [
  {
    id: 'h-candle',
    name: 'Peony & Amber Soy Candle (200g)',
    price: 799,
    category: 'Candles',
    image: 'https://images.unsplash.com/photo-1603006905003-be475563bc59?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'h-attar',
    name: 'Damascus Rose Pure Botanical Attar (12ml)',
    price: 1250,
    category: 'Fragrance',
    image: 'https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'h-frame',
    name: 'Engraved Mini Wooden Photo Keepsake',
    price: 999,
    category: 'Keepsakes',
    image: 'https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?q=80&w=300&auto=format&fit=crop',
  },
  {
    id: 'h-tee',
    name: 'Custom Couple Monogram Embroidered Tee',
    price: 1199,
    category: 'Apparel',
    image: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?q=80&w=300&auto=format&fit=crop',
  },
];

export const HamperPreviewWidget: React.FC = () => {
  const { addItem } = useCartStore();
  const { toast } = useToast();

  const [selectedBox, setSelectedBox] = useState<BoxOption>(BOX_OPTIONS[0]);
  const [selectedItems, setSelectedItems] = useState<ItemOption[]>([
    AVAILABLE_ITEMS[0],
    AVAILABLE_ITEMS[1],
  ]);
  const [greetingNote, setGreetingNote] = useState('With all my love, always.');

  const toggleItem = (item: ItemOption) => {
    if (selectedItems.some((i) => i.id === item.id)) {
      setSelectedItems(selectedItems.filter((i) => i.id !== item.id));
    } else {
      if (selectedItems.length >= 4) {
        toast({
          title: 'Hamper Capacity Full',
          description: 'This luxury box holds up to 4 carefully nestled items.',
          variant: 'default',
        });
        return;
      }
      setSelectedItems([...selectedItems, item]);
    }
  };

  const totalPrice =
    selectedBox.price +
    selectedItems.reduce((acc, curr) => acc + curr.price, 0);

  const handleAddHamperToCart = () => {
    if (selectedItems.length === 0) {
      toast({
        title: 'Empty Hamper',
        description: 'Please select at least 1 artisanal gift item to pack inside your hamper.',
        variant: 'destructive',
      });
      return;
    }

    const itemNames = selectedItems.map((i) => i.name).join(', ');
    addItem({
      id: `custom-hamper-${Date.now()}`,
      productId: 'hamper-custom-box',
      name: `Custom Hamper: ${selectedBox.name}`,
      slug: 'custom-gift-hamper',
      price: totalPrice,
      imageUrl: selectedBox.image,
      isHamper: true,
      customization: {
        textEngraving: `Message: "${greetingNote}" | Items: ${itemNames}`,
      },
    });

    toast({
      title: '🎁 Bespoke Hamper Added to Bag!',
      description: `${selectedBox.name} with ${selectedItems.length} items added.`,
      variant: 'flamingo',
    });
  };

  return (
    <div className="rounded-3xl border border-flamingo-200 bg-white p-6 sm:p-10 shadow-boutique">
      <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
        <Badge variant="accent" className="gap-1">
          <Sparkles className="h-3 w-3" />
          Interactive 3-Step Experience
        </Badge>
        <h3 className="font-serif text-2xl sm:text-3xl font-bold text-boutique-text">
          Design Your Own Bespoke Hamper
        </h3>
        <p className="text-xs sm:text-sm text-boutique-muted">
          Handpick your luxury packaging, select boutique gifts, add a wax-sealed handwritten note,
          and surprise your loved ones.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Step 1 & 2: Selection Canvas */}
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Packaging Box */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-accent">
                Step 1: Choose Luxury Box Style
              </span>
              <span className="text-xs text-boutique-muted">
                Selected: {selectedBox.name}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {BOX_OPTIONS.map((box) => {
                const isSelected = selectedBox.id === box.id;
                return (
                  <button
                    key={box.id}
                    type="button"
                    onClick={() => setSelectedBox(box)}
                    className={`text-left p-3 rounded-2xl border transition-all text-xs flex flex-col justify-between ${
                      isSelected
                        ? 'border-rose-accent bg-flamingo-50/70 shadow-sm ring-1 ring-rose-accent'
                        : 'border-flamingo-100 hover:border-flamingo-300 bg-white'
                    }`}
                  >
                    <div>
                      <div className="h-20 w-full rounded-xl overflow-hidden mb-2 bg-flamingo-50">
                        <img
                          src={box.image}
                          alt={box.name}
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <p className="font-semibold text-boutique-text line-clamp-1">
                        {box.name}
                      </p>
                      <p className="text-[10px] text-boutique-muted line-clamp-2 mt-0.5">
                        {box.description}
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
                Step 2: Nest Handcrafted Gifts ({selectedItems.length}/4 items)
              </span>
              <span className="text-[11px] text-boutique-muted">
                Tap to add or remove
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {AVAILABLE_ITEMS.map((item) => {
                const isPacked = selectedItems.some((i) => i.id === item.id);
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
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-14 rounded-xl object-cover border border-flamingo-100 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-[10px] text-rose-accent font-semibold uppercase tracking-wider">
                        {item.category}
                      </span>
                      <p className="font-medium text-boutique-text truncate">
                        {item.name}
                      </p>
                      <p className="font-bold text-rose-accent mt-0.5">
                        {formatPrice(item.price)}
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
                  {selectedBox.name} ({formatPrice(selectedBox.price)})
                </span>
              </div>

              {/* Items List */}
              <div className="pt-2 border-t border-flamingo-100/70">
                <span className="text-boutique-muted block mb-1.5 font-medium">
                  Packed Items ({selectedItems.length}):
                </span>
                {selectedItems.length === 0 ? (
                  <p className="text-[11px] text-boutique-light italic">
                    No items selected yet. Choose items above.
                  </p>
                ) : (
                  <ul className="space-y-1.5">
                    {selectedItems.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center justify-between bg-white px-2.5 py-1.5 rounded-xl border border-flamingo-100 text-[11px]"
                      >
                        <span className="truncate pr-2 font-medium">{item.name}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="font-semibold text-rose-accent">
                            {formatPrice(item.price)}
                          </span>
                          <button
                            onClick={() => toggleItem(item)}
                            className="text-boutique-light hover:text-rose-accent p-0.5"
                            title="Remove"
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
              {greetingNote && (
                <div className="pt-2 border-t border-flamingo-100/70 text-[11px] bg-white/70 p-2.5 rounded-xl border border-dashed border-flamingo-300">
                  <span className="font-bold text-rose-accent block text-[10px] uppercase">
                    Handwritten Card Message:
                  </span>
                  <p className="italic text-boutique-text mt-0.5 font-serif">
                    &quot;{greetingNote}&quot;
                  </p>
                </div>
              )}

              {/* Total Calculation */}
              <div className="pt-4 border-t-2 border-flamingo-200 flex items-center justify-between">
                <div>
                  <span className="text-xs text-boutique-muted block">Curated Hamper Price</span>
                  <span className="text-[10px] text-emerald-600 font-bold">
                    ✓ Includes Luxury Silk Ribbon & Courier Box
                  </span>
                </div>
                <span className="font-serif text-2xl font-bold text-rose-accent">
                  {formatPrice(totalPrice)}
                </span>
              </div>
            </div>

            {/* Action */}
            <Button
              variant="luxury"
              size="lg"
              onClick={handleAddHamperToCart}
              className="w-full gap-2 shadow-boutique font-semibold text-sm"
            >
              <Gift className="h-4 w-4" />
              Add Bespoke Hamper to Bag
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Card>
        </div>
      </div>
    </div>
  );
};
