import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  QrCode,
  Building2,
  Truck,
  MessageCircle,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Tag,
  ArrowRight,
  ShoppingBag,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/components/ui/use-toast';
import { useCartStore } from '@/stores/cartStore';
import { useAuthStore } from '@/stores/authStore';
import { useStoreSettings } from '@/hooks/useCatalog';
import { orderService } from '@/services/orderService';
import { calculateDeliveryCharge } from '@/lib/pricing';
import { formatPrice } from '@/lib/utils';
import type { PaymentMethodType } from '@/types/brand';
import type { OrderRecord } from '@/types/order';

const checkoutSchema = z.object({
  fullName: z.string().min(2, 'Recipient full name is required'),
  email: z.string().email('Valid email address is required'),
  phone: z.string().min(10, 'Valid 10-digit phone number is required'),
  addressLine1: z.string().min(5, 'Street address is required'),
  addressLine2: z.string().optional(),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  pincode: z.string().min(5, 'Valid pincode is required'),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

export const CheckoutPage: React.FC = () => {
  const { toast } = useToast();
  const { items, getSubtotal, clearCart } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const { data: settings } = useStoreSettings();

  const enabledMethods = useMemo(() => {
    const pm = settings?.payment_methods;
    if (!pm) return ['manual_upi', 'bank_transfer', 'cod', 'whatsapp'] as PaymentMethodType[];
    const list: PaymentMethodType[] = [];
    if (pm.manual_upi.enabled) list.push('manual_upi');
    if (pm.bank_transfer.enabled) list.push('bank_transfer');
    if (pm.cod.enabled) list.push('cod');
    if (pm.whatsapp.enabled) list.push('whatsapp');
    return list;
  }, [settings]);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('manual_upi');
  const [paymentReference, setPaymentReference] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<{ code: string; amount: number } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderRecord | null>(null);

  const activeMethod = enabledMethods.includes(paymentMethod)
    ? paymentMethod
    : enabledMethods[0] || 'cod';

  const subtotal = getSubtotal();
  const discountAmount = appliedPromo?.amount || 0;
  const netMerchandise = Math.max(0, subtotal - discountAmount);
  const deliveryCharge = calculateDeliveryCharge(netMerchandise, settings);
  const totalAmount = netMerchandise + deliveryCharge;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      phone: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      state: '',
      pincode: '',
    },
  });

  const handleApplyPromo = async () => {
    if (!promoInput.trim()) return;
    const res = await orderService.validateDiscountCode(promoInput, subtotal);
    if (!res.valid || !res.discount) {
      setAppliedPromo(null);
      toast({ title: 'Promo Code', description: res.message, variant: 'destructive' });
      return;
    }
    setAppliedPromo({ code: res.discount.code, amount: res.discountAmount });
    toast({ title: 'Discount Applied', description: res.message, variant: 'success' });
  };

  const onSubmit = async (values: CheckoutFormValues) => {
    if (
      (activeMethod === 'manual_upi' || activeMethod === 'bank_transfer') &&
      !paymentReference.trim()
    ) {
      toast({
        title: 'Transaction Reference Required',
        description: 'Please enter your UPI UTR or Bank transfer reference number.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const order = await orderService.createOrder({
        customerId: user?.id ?? null,
        shippingAddress: values,
        paymentMethod: activeMethod,
        paymentReference: paymentReference.trim() || undefined,
        discountCode: appliedPromo?.code,
        items: items.map((item) => ({
          productId: item.productId,
          name: item.name,
          slug: item.slug,
          imageUrl: item.imageUrl,
          variantId: item.variantId,
          selectedVariant: item.selectedVariant,
          quantity: item.quantity,
          unitPrice: item.price,
          isHamper: item.isHamper,
          hamperConfig: item.hamperConfig,
          customization: item.customization as Record<string, unknown> | undefined,
        })),
      });

      clearCart();
      setPlacedOrder(order);
      toast({
        title: 'Order Placed!',
        description: `Order ${order.order_number} has been recorded.`,
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Checkout Failed',
        description: err instanceof Error ? err.message : 'Unable to place order.',
        variant: 'destructive',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (placedOrder) {
    const isPendingVerification = placedOrder.payment_status === 'pending_verification';
    const whatsappText = encodeURIComponent(
      `Hello UNO TODO! I just placed order ${placedOrder.order_number} for ${formatPrice(
        placedOrder.total_amount
      )} via ${placedOrder.payment_method.toUpperCase()}.`
    );

    return (
      <div className="container mx-auto px-4 py-12 max-w-2xl space-y-6">
        <Card className="p-8 border-flamingo-200 shadow-boutique text-center space-y-5">
          <div className="mx-auto h-16 w-16 rounded-full bg-flamingo-50 flex items-center justify-center text-rose-accent">
            {isPendingVerification ? (
              <Clock className="h-8 w-8 text-amber-600" />
            ) : (
              <CheckCircle2 className="h-8 w-8 text-emerald-600" />
            )}
          </div>

          <div className="space-y-1">
            <Badge variant={isPendingVerification ? 'gold' : 'success'}>
              {isPendingVerification ? 'Pending Payment Verification' : 'Order Placed (COD)'}
            </Badge>
            <h1 className="font-serif text-3xl font-bold text-boutique-text pt-1">
              Thank You, {placedOrder.customer_name}!
            </h1>
            <p className="text-xs text-boutique-muted">
              Order Number:{' '}
              <span className="font-mono font-bold text-rose-accent">
                {placedOrder.order_number}
              </span>
            </p>
          </div>

          {isPendingVerification && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 text-left leading-relaxed">
              <strong>Manual Verification Notice:</strong> Your payment reference (
              <span className="font-mono">{placedOrder.payment_reference || 'WhatsApp'}</span>) has
              been recorded. Your order remains in <strong>Pending Verification</strong> until an
              UNO TODO administrator confirms receipt.
            </div>
          )}

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {placedOrder.payment_method === 'whatsapp' && (
              <a
                href={`https://wa.me/${settings?.whatsapp_number?.replace(/\D/g, '') || '918111912582'}?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Button variant="luxury" className="gap-2">
                  <MessageCircle className="h-4 w-4" />
                  Send Order on WhatsApp
                </Button>
              </a>
            )}
            <Link to="/track-order">
              <Button variant="outline">Track Order Status</Button>
            </Link>
            <Link to="/shop">
              <Button variant="secondary">Continue Shopping</Button>
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="container mx-auto px-4 py-16 text-center max-w-md space-y-4">
        <ShoppingBag className="h-12 w-12 text-flamingo-300 mx-auto" />
        <h1 className="font-serif text-2xl font-bold text-boutique-text">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-xs text-boutique-muted">
          Add boutique creations or build a custom hamper before proceeding to checkout.
        </p>
        <div className="flex justify-center gap-3">
          <Link to="/shop">
            <Button variant="luxury">Browse Catalog</Button>
          </Link>
          <Link to="/hamper-builder">
            <Button variant="outline">Build a Hamper</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-6xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-flamingo-100 pb-4">
        <div>
          <h1 className="font-serif text-3xl font-bold text-boutique-text">Boutique Checkout</h1>
          <p className="text-xs text-boutique-muted">
            {user ? `Signed in as ${user.email}` : 'Checking out as Guest'}
          </p>
        </div>
        {!user && (
          <Link to="/login" state={{ from: '/checkout' }} className="text-xs font-semibold text-rose-accent hover:underline">
            Have an account? Sign in &rarr;
          </Link>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Shipping & Payment */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="p-6 border-flamingo-100 space-y-4">
            <h2 className="font-serif text-xl font-bold text-boutique-text">1. Delivery Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Full Name</label>
                <Input {...register('fullName')} error={errors.fullName?.message} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Phone Number</label>
                <Input {...register('phone')} error={errors.phone?.message} />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Email Address</label>
              <Input type="email" {...register('email')} error={errors.email?.message} />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold">Address Line 1</label>
              <Input {...register('addressLine1')} error={errors.addressLine1?.message} />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">City</label>
                <Input {...register('city')} error={errors.city?.message} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">State</label>
                <Input {...register('state')} error={errors.state?.message} />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Pincode</label>
                <Input {...register('pincode')} error={errors.pincode?.message} />
              </div>
            </div>
          </Card>

          <Card className="p-6 border-flamingo-100 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-bold text-boutique-text">2. Payment Method</h2>
              <Badge variant="success" className="text-[10px]">
                <ShieldCheck className="h-3 w-3 mr-1" /> Manual Verification
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {enabledMethods.map((method) => {
                const isSelected = activeMethod === method;
                const meta = {
                  manual_upi: { label: 'Manual UPI (GPay / PhonePe)', icon: QrCode },
                  bank_transfer: { label: 'Direct Bank Transfer', icon: Building2 },
                  cod: { label: 'Cash on Delivery (COD)', icon: Truck },
                  whatsapp: { label: 'WhatsApp-Assisted Order', icon: MessageCircle },
                }[method];
                const Icon = meta.icon;

                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl border text-left text-xs font-semibold transition-all ${
                      isSelected
                        ? 'border-rose-accent bg-flamingo-50 text-rose-accent ring-1 ring-rose-accent'
                        : 'border-flamingo-200 bg-white text-boutique-text hover:border-flamingo-300'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>

            {activeMethod === 'manual_upi' && (
              <div className="p-4 rounded-2xl bg-flamingo-50/70 border border-flamingo-200 space-y-3 text-xs">
                <p className="font-semibold text-boutique-text">
                  Pay to UPI ID:{' '}
                  <span className="font-mono text-rose-accent">
                    {settings?.payment_methods.manual_upi.upi_id || 'unotodo@upi'}
                  </span>
                </p>
                <p className="text-boutique-muted">
                  {settings?.payment_methods.manual_upi.instructions}
                </p>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">UPI UTR / Transaction Reference *</label>
                  <Input
                    placeholder="Enter 12-digit UTR number"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                  />
                </div>
              </div>
            )}

            {activeMethod === 'bank_transfer' && (
              <div className="p-4 rounded-2xl bg-flamingo-50/70 border border-flamingo-200 space-y-3 text-xs">
                <div className="space-y-0.5 text-boutique-text">
                  <p><strong>Bank:</strong> {settings?.payment_methods.bank_transfer.bank_name || 'UNO TODO Bank'}</p>
                  <p><strong>Account Name:</strong> {settings?.payment_methods.bank_transfer.account_name || 'UNO TODO'}</p>
                  <p><strong>Account No:</strong> {settings?.payment_methods.bank_transfer.account_number || 'Configured in Admin'}</p>
                  <p><strong>IFSC:</strong> {settings?.payment_methods.bank_transfer.ifsc_code || 'Configured in Admin'}</p>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold">IMPS / NEFT Reference Number *</label>
                  <Input
                    placeholder="Enter bank transaction reference"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                  />
                </div>
              </div>
            )}

            {activeMethod === 'cod' && (
              <div className="p-3.5 rounded-2xl bg-flamingo-50/50 border border-flamingo-100 text-xs text-boutique-muted">
                {settings?.payment_methods.cod.instructions || 'Pay in cash when your order arrives.'}
              </div>
            )}

            {activeMethod === 'whatsapp' && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                Your order will be created in <strong>Pending Verification</strong> and you can send the summary directly to our WhatsApp concierge.
              </div>
            )}
          </Card>
        </div>

        {/* Right: Order Summary */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-6 border-flamingo-200 shadow-boutique space-y-4 sticky top-24">
            <h2 className="font-serif text-xl font-bold text-boutique-text border-b border-flamingo-100 pb-3">
              Order Summary ({items.length} {items.length === 1 ? 'item' : 'items'})
            </h2>

            <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1 text-xs">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span className="text-boutique-text font-medium truncate">
                    {item.quantity} × {item.name}
                  </span>
                  <span className="font-semibold text-rose-accent shrink-0">
                    {formatPrice(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-2 border-t border-flamingo-100">
              <Input
                placeholder="Promo code (e.g. FLAMINGO10)"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value)}
              />
              <Button type="button" variant="secondary" onClick={handleApplyPromo} className="shrink-0 gap-1">
                <Tag className="h-3.5 w-3.5" /> Apply
              </Button>
            </div>

            <div className="space-y-1.5 text-xs pt-2 border-t border-flamingo-100">
              <div className="flex justify-between text-boutique-muted">
                <span>Subtotal</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Discount ({appliedPromo?.code})</span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-boutique-muted">
                <span>Delivery</span>
                <span>{deliveryCharge === 0 ? 'FREE' : formatPrice(deliveryCharge)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-boutique-text pt-2 border-t border-flamingo-100">
                <span>Total</span>
                <span className="font-serif text-xl text-rose-accent">{formatPrice(totalAmount)}</span>
              </div>
            </div>

            <Button
              type="submit"
              variant="luxury"
              size="lg"
              disabled={isSubmitting}
              className="w-full gap-2"
            >
              {isSubmitting ? 'Placing Order...' : 'Place Order'}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Card>
        </div>
      </form>
    </div>
  );
};
