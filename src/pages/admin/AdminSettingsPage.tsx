import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  Settings,
  CreditCard,
  Megaphone,
  Tag,
  Save,
  Plus,
  Trash2,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import {
  useStoreSettings,
  useBanners,
  useDiscountCodes,
  catalogKeys,
} from '@/hooks/useCatalog';
import { adminService } from '@/services/adminService';
import type { StoreSettings } from '@/types/catalog';

export const AdminSettingsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: settingsData } = useStoreSettings();
  const { data: banners = [] } = useBanners(true);
  const { data: discounts = [] } = useDiscountCodes();

  const [activeTab, setActiveTab] = useState<'payments' | 'store' | 'banners' | 'discounts'>('payments');
  const [settingsForm, setSettingsForm] = useState<StoreSettings | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // New Banner state
  const [bannerTitle, setBannerTitle] = useState('');
  const [bannerSubtitle, setBannerSubtitle] = useState('');
  const [bannerLink, setBannerLink] = useState('/shop');

  // New Discount state
  const [discountCode, setDiscountCode] = useState('');
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [discountValue, setDiscountValue] = useState(10);
  const [minOrder, setMinOrder] = useState(999);

  useEffect(() => {
    if (settingsData) {
      setSettingsForm(settingsData);
    }
  }, [settingsData]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsForm) return;
    setIsSaving(true);
    try {
      await adminService.updateStoreSettings(settingsForm);
      await queryClient.invalidateQueries({ queryKey: catalogKeys.settings });
      toast({
        title: 'Settings Saved',
        description: 'Store & manual payment configuration updated.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Save Failed',
        description: err instanceof Error ? err.message : 'Unable to save settings.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bannerTitle.trim()) return;
    try {
      await adminService.saveBanner({
        title: bannerTitle.trim(),
        subtitle: bannerSubtitle.trim(),
        cta_label: 'Explore',
        cta_link: bannerLink.trim() || '/shop',
        badge_text: 'Promotion',
        theme: 'flamingo',
        display_order: banners.length + 1,
        is_active: true,
      });
      await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
      setBannerTitle('');
      setBannerSubtitle('');
      toast({ title: 'Promotional Banner Added', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Failed to add banner',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'destructive',
      });
    }
  };

  const handleCreateDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!discountCode.trim()) return;
    try {
      await adminService.saveDiscount({
        code: discountCode.trim().toUpperCase(),
        description: `${discountValue}${discountType === 'percentage' ? '%' : '₹'} off min ₹${minOrder}`,
        discount_type: discountType,
        discount_value: Number(discountValue),
        min_order_amount: Number(minOrder),
        max_discount_amount: discountType === 'percentage' ? 500 : null,
        is_active: true,
        expires_at: null,
      });
      await queryClient.invalidateQueries({ queryKey: catalogKeys.discounts });
      setDiscountCode('');
      toast({ title: 'Discount Code Created', variant: 'success' });
    } catch (err) {
      toast({
        title: 'Failed to create discount',
        description: err instanceof Error ? err.message : 'Error',
        variant: 'destructive',
      });
    }
  };

  if (!settingsForm) {
    return <div className="h-48 rounded-3xl bg-white border border-flamingo-100 animate-pulse" />;
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h2 className="font-serif text-2xl font-bold text-boutique-text flex items-center gap-2">
          <Settings className="h-6 w-6 text-rose-accent" />
          Store, Manual Payments & Marketing Settings
        </h2>
        <p className="text-xs text-boutique-muted mt-0.5">
          Configure payment methods (NO Razorpay), shipping thresholds, promotional banners, and coupon codes.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-flamingo-100 pb-3">
        {[
          { id: 'payments', label: 'Payment Methods', icon: CreditCard },
          { id: 'store', label: 'Store & Shipping', icon: Settings },
          { id: 'banners', label: 'Promotional Banners', icon: Megaphone },
          { id: 'discounts', label: 'Discount Codes', icon: Tag },
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs font-semibold transition-all ${
                activeTab === tab.id
                  ? 'bg-rose-accent text-white shadow-sm'
                  : 'bg-white border border-flamingo-200 text-boutique-muted hover:text-rose-accent'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'payments' && (
        <form onSubmit={handleSaveSettings} className="space-y-5">
          <Card className="p-4 border-emerald-200 bg-emerald-50/50 flex items-center gap-3 text-xs text-emerald-900">
            <ShieldCheck className="h-5 w-5 text-emerald-700 shrink-0" />
            <div>
              <strong>Manual Payment Architecture Enforced:</strong> Razorpay and automated payment gateways are disabled. Enable or configure Manual UPI, Direct Bank Transfer, Cash on Delivery, and WhatsApp Ordering below.
            </div>
          </Card>

          {/* Manual UPI */}
          <Card className="p-6 border-flamingo-100 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold">Manual UPI Payment</h3>
                <p className="text-xs text-boutique-muted">
                  Customers pay via UPI and submit a UTR reference. Status stays Pending Verification until confirmed.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.payment_methods.manual_upi.enabled}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        manual_upi: {
                          ...settingsForm.payment_methods.manual_upi,
                          enabled: e.target.checked,
                        },
                      },
                    })
                  }
                  className="h-4 w-4 accent-rose-accent"
                />
                <span>Enabled</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">UPI VPA ID</label>
                <Input
                  value={settingsForm.payment_methods.manual_upi.upi_id}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        manual_upi: {
                          ...settingsForm.payment_methods.manual_upi,
                          upi_id: e.target.value,
                        },
                      },
                    })
                  }
                  placeholder="yourstore@upi"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Merchant Display Name</label>
                <Input
                  value={settingsForm.payment_methods.manual_upi.display_name}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        manual_upi: {
                          ...settingsForm.payment_methods.manual_upi,
                          display_name: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>
            </div>
          </Card>

          {/* Direct Bank Transfer */}
          <Card className="p-6 border-flamingo-100 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif text-lg font-bold">Direct Bank Transfer (IMPS / NEFT)</h3>
                <p className="text-xs text-boutique-muted">
                  Orders remain Pending Verification until an administrator confirms receipt.
                </p>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={settingsForm.payment_methods.bank_transfer.enabled}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        bank_transfer: {
                          ...settingsForm.payment_methods.bank_transfer,
                          enabled: e.target.checked,
                        },
                      },
                    })
                  }
                  className="h-4 w-4 accent-rose-accent"
                />
                <span>Enabled</span>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Bank Name</label>
                <Input
                  value={settingsForm.payment_methods.bank_transfer.bank_name}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        bank_transfer: {
                          ...settingsForm.payment_methods.bank_transfer,
                          bank_name: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Account Holder Name</label>
                <Input
                  value={settingsForm.payment_methods.bank_transfer.account_name}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        bank_transfer: {
                          ...settingsForm.payment_methods.bank_transfer,
                          account_name: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Account Number</label>
                <Input
                  value={settingsForm.payment_methods.bank_transfer.account_number}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        bank_transfer: {
                          ...settingsForm.payment_methods.bank_transfer,
                          account_number: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">IFSC Code</label>
                <Input
                  value={settingsForm.payment_methods.bank_transfer.ifsc_code}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        bank_transfer: {
                          ...settingsForm.payment_methods.bank_transfer,
                          ifsc_code: e.target.value,
                        },
                      },
                    })
                  }
                />
              </div>
            </div>
          </Card>

          {/* COD & WhatsApp */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Card className="p-5 border-flamingo-100 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-serif text-base font-bold">Cash on Delivery (COD)</h4>
                <input
                  type="checkbox"
                  checked={settingsForm.payment_methods.cod.enabled}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        cod: {
                          ...settingsForm.payment_methods.cod,
                          enabled: e.target.checked,
                        },
                      },
                    })
                  }
                  className="h-4 w-4 accent-rose-accent"
                />
              </div>
              <Input
                value={settingsForm.payment_methods.cod.instructions}
                onChange={(e) =>
                  setSettingsForm({
                    ...settingsForm,
                    payment_methods: {
                      ...settingsForm.payment_methods,
                      cod: {
                        ...settingsForm.payment_methods.cod,
                        instructions: e.target.value,
                      },
                    },
                  })
                }
              />
            </Card>

            <Card className="p-5 border-flamingo-100 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-serif text-base font-bold">WhatsApp-Assisted Ordering</h4>
                <input
                  type="checkbox"
                  checked={settingsForm.payment_methods.whatsapp.enabled}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      payment_methods: {
                        ...settingsForm.payment_methods,
                        whatsapp: {
                          ...settingsForm.payment_methods.whatsapp,
                          enabled: e.target.checked,
                        },
                      },
                    })
                  }
                  className="h-4 w-4 accent-rose-accent"
                />
              </div>
              <Input
                value={settingsForm.whatsapp_number}
                onChange={(e) =>
                  setSettingsForm({ ...settingsForm, whatsapp_number: e.target.value })
                }
                placeholder="WhatsApp Business Phone (e.g. 9198XXXXXXXX)"
              />
            </Card>
          </div>

          <Button type="submit" variant="luxury" size="lg" disabled={isSaving} className="gap-2">
            <Save className="h-4 w-4" />
            {isSaving ? 'Saving...' : 'Save Payment Configuration'}
          </Button>
        </form>
      )}

      {activeTab === 'store' && (
        <form onSubmit={handleSaveSettings} className="space-y-4">
          <Card className="p-6 border-flamingo-100 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold">Store Name</label>
                <Input
                  value={settingsForm.store_name}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, store_name: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Support Email</label>
                <Input
                  value={settingsForm.support_email}
                  onChange={(e) =>
                    setSettingsForm({ ...settingsForm, support_email: e.target.value })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Free Shipping Threshold (₹)</label>
                <Input
                  type="number"
                  value={settingsForm.free_shipping_threshold}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      free_shipping_threshold: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold">Standard Delivery Charge (₹)</label>
                <Input
                  type="number"
                  value={settingsForm.standard_delivery_charge}
                  onChange={(e) =>
                    setSettingsForm({
                      ...settingsForm,
                      standard_delivery_charge: Number(e.target.value) || 0,
                    })
                  }
                />
              </div>
            </div>

            <Button type="submit" variant="luxury" size="default" disabled={isSaving} className="gap-2">
              <Save className="h-4 w-4" />
              Save Store Settings
            </Button>
          </Card>
        </form>
      )}

      {activeTab === 'banners' && (
        <div className="space-y-5">
          <Card className="p-6 border-flamingo-100">
            <h3 className="font-serif text-base font-bold mb-3">Add Promotional Banner</h3>
            <form onSubmit={handleCreateBanner} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                placeholder="Banner Headline"
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
              />
              <Input
                placeholder="Subtitle"
                value={bannerSubtitle}
                onChange={(e) => setBannerSubtitle(e.target.value)}
              />
              <div className="flex gap-2">
                <Input
                  placeholder="/shop"
                  value={bannerLink}
                  onChange={(e) => setBannerLink(e.target.value)}
                />
                <Button type="submit" variant="luxury" className="shrink-0 gap-1">
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-3">
            {banners.map((b) => (
              <Card key={b.id} className="p-4 border-flamingo-100 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm">{b.title}</h4>
                    <Badge variant={b.is_active ? 'success' : 'outline'}>
                      {b.is_active ? 'Active' : 'Paused'}
                    </Badge>
                  </div>
                  <p className="text-xs text-boutique-muted">{b.subtitle}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await adminService.saveBanner({ ...b, is_active: !b.is_active });
                      await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
                    }}
                  >
                    {b.is_active ? 'Pause' : 'Activate'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-accent"
                    onClick={async () => {
                      await adminService.deleteBanner(b.id);
                      await queryClient.invalidateQueries({ queryKey: catalogKeys.all });
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'discounts' && (
        <div className="space-y-5">
          <Card className="p-6 border-flamingo-100">
            <h3 className="font-serif text-base font-bold mb-3">Create Discount Code</h3>
            <form onSubmit={handleCreateDiscount} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <Input
                placeholder="CODE (e.g. LOVE15)"
                value={discountCode}
                onChange={(e) => setDiscountCode(e.target.value.toUpperCase())}
              />
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percentage' | 'fixed')}
                className="h-11 rounded-2xl border border-flamingo-200 bg-white px-3 text-sm"
              >
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (₹)</option>
              </select>
              <Input
                type="number"
                placeholder="Value"
                value={discountValue}
                onChange={(e) => setDiscountValue(Number(e.target.value))}
              />
              <div className="flex gap-2">
                <Input
                  type="number"
                  placeholder="Min Order ₹"
                  value={minOrder}
                  onChange={(e) => setMinOrder(Number(e.target.value))}
                />
                <Button type="submit" variant="luxury" className="shrink-0">
                  Add
                </Button>
              </div>
            </form>
          </Card>

          <div className="space-y-3">
            {discounts.map((d) => (
              <Card key={d.id} className="p-4 border-flamingo-100 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-sm text-rose-accent">{d.code}</span>
                    <Badge variant={d.is_active ? 'success' : 'outline'}>
                      {d.is_active ? 'Active' : 'Disabled'}
                    </Badge>
                  </div>
                  <p className="text-xs text-boutique-muted">{d.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await adminService.saveDiscount({ ...d, is_active: !d.is_active });
                      await queryClient.invalidateQueries({ queryKey: catalogKeys.discounts });
                    }}
                  >
                    {d.is_active ? 'Disable' : 'Enable'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-accent"
                    onClick={async () => {
                      await adminService.deleteDiscount(d.id);
                      await queryClient.invalidateQueries({ queryKey: catalogKeys.discounts });
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
