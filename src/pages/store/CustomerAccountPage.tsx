import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Package,
  LogOut,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  User,
  Lock,
  Save,
  Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useToast } from '@/components/ui/use-toast';
import { useAuthStore } from '@/stores/authStore';
import { orderService } from '@/services/orderService';
import { formatPrice } from '@/lib/utils';

export const CustomerAccountPage: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user, initialized, initialize, updateProfile, changePassword, signOut, isLoading: authLoading } =
    useAuthStore();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!initialized) {
      void initialize();
    }
  }, [initialized, initialize]);

  useEffect(() => {
    if (user) {
      setFullName(user.fullName || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['customer-orders', user?.id],
    queryFn: () => orderService.getCustomerOrders(user!.id),
    enabled: Boolean(user?.id),
  });

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      toast({ title: 'Name Required', description: 'Please enter your full name.', variant: 'destructive' });
      return;
    }
    try {
      await updateProfile(fullName, phone);
      toast({
        title: 'Profile Updated',
        description: 'Your name and phone number have been saved.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Update Failed',
        description: err instanceof Error ? err.message : 'Unable to update profile.',
        variant: 'destructive',
      });
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast({
        title: 'Password Too Short',
        description: 'Password must be at least 6 characters.',
        variant: 'destructive',
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({
        title: 'Passwords Do Not Match',
        description: 'Please make sure both password fields match.',
        variant: 'destructive',
      });
      return;
    }
    try {
      await changePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      toast({
        title: 'Password Updated',
        description: 'Your account password has been changed.',
        variant: 'success',
      });
    } catch (err) {
      toast({
        title: 'Password Change Failed',
        description: err instanceof Error ? err.message : 'Unable to update password.',
        variant: 'destructive',
      });
    }
  };

  if (!initialized) {
    return (
      <div className="container mx-auto px-4 py-16 text-center text-xs text-boutique-muted">
        Loading your account...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-md text-center space-y-4">
        <h1 className="font-serif text-3xl font-bold text-boutique-text">My Account</h1>
        <p className="text-xs text-boutique-muted">
          Sign in to view your profile, update your phone or password, and track your orders.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link to="/login">
            <Button variant="luxury">Sign In / Register</Button>
          </Link>
          <Link to="/track-order">
            <Button variant="outline">Track Guest Order</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-10 max-w-5xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-flamingo-100 pb-6">
        <div>
          <Badge variant="default" className="mb-2">Customer Account</Badge>
          <h1 className="font-serif text-3xl font-bold text-boutique-text">
            Hello, {user.fullName}
          </h1>
          <p className="text-xs text-boutique-muted">
            {user.email} {user.phone ? `• ${user.phone}` : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/track-order">
            <Button variant="outline" size="sm">Track Any Order</Button>
          </Link>
          <Button
            variant="ghost"
            size="sm"
            onClick={async () => {
              await signOut();
              navigate('/');
            }}
            className="text-rose-accent gap-1.5"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </div>
      </div>

      {/* Profile Details & Password Management */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="p-6 border-flamingo-100 space-y-4">
          <h2 className="font-serif text-lg font-bold text-boutique-text flex items-center gap-2">
            <User className="h-4 w-4 text-rose-accent" />
            Profile Details
          </h2>
          <form onSubmit={handleProfileSave} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Email Address</label>
              <Input value={user.email} disabled className="bg-flamingo-50/40" />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Full Name</label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Phone Number</label>
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="10-digit mobile number"
              />
            </div>
            <Button type="submit" variant="luxury" size="sm" disabled={authLoading} className="gap-1.5">
              <Save className="h-3.5 w-3.5" />
              Save Profile
            </Button>
          </form>
        </Card>

        <Card className="p-6 border-flamingo-100 space-y-4">
          <h2 className="font-serif text-lg font-bold text-boutique-text flex items-center gap-2">
            <Lock className="h-4 w-4 text-rose-accent" />
            Change Password
          </h2>
          <form onSubmit={handlePasswordChange} className="space-y-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold">New Password</label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 6 characters"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Confirm New Password</label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                required
              />
            </div>
            <Button type="submit" variant="secondary" size="sm" disabled={authLoading} className="gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              Update Password
            </Button>
          </form>
        </Card>
      </div>

      {/* Order History & View Details */}
      <div className="space-y-4">
        <h2 className="font-serif text-xl font-bold text-boutique-text flex items-center gap-2">
          <Package className="h-5 w-5 text-rose-accent" />
          Your Order History ({orders.length})
        </h2>

        {isLoading ? (
          <div className="h-40 rounded-3xl bg-flamingo-50 animate-pulse" />
        ) : orders.length === 0 ? (
          <Card className="p-10 text-center space-y-3 border-flamingo-100">
            <ShoppingBag className="h-10 w-10 text-flamingo-300 mx-auto" />
            <h3 className="font-serif text-lg font-semibold">No orders placed yet</h3>
            <p className="text-xs text-boutique-muted">
              Explore our curated collections or build a bespoke gift hamper.
            </p>
            <Link to="/shop">
              <Button variant="default" size="sm">Browse Catalog</Button>
            </Link>
          </Card>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const isExpanded = expandedOrderId === order.id;
              return (
                <Card key={order.id} className="p-5 border-flamingo-100 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-flamingo-100 pb-3">
                    <div>
                      <span className="font-mono font-bold text-sm text-rose-accent">
                        {order.order_number}
                      </span>
                      <p className="text-[11px] text-boutique-muted">
                        Placed on {new Date(order.created_at).toLocaleDateString()} •{' '}
                        {order.payment_method.replace('_', ' ').toUpperCase()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          order.payment_status === 'verified_paid'
                            ? 'success'
                            : order.payment_status === 'failed'
                            ? 'outline'
                            : 'gold'
                        }
                      >
                        {order.payment_status === 'verified_paid' && <CheckCircle2 className="h-3 w-3 mr-1" />}
                        {order.payment_status === 'pending_verification' && <Clock className="h-3 w-3 mr-1" />}
                        {order.payment_status === 'failed' && <XCircle className="h-3 w-3 mr-1" />}
                        {order.payment_status === 'pending_verification'
                          ? 'Pending Verification'
                          : order.payment_status === 'verified_paid'
                          ? 'Payment Verified'
                          : order.payment_status === 'cod_pending'
                          ? 'COD Pending'
                          : 'Payment Failed'}
                      </Badge>
                      <Badge variant="primary" className="capitalize">
                        {order.order_status}
                      </Badge>
                      <span className="font-serif font-bold text-base text-boutique-text">
                        {formatPrice(order.total_amount)}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setExpandedOrderId(isExpanded ? null : order.id)}
                        className="gap-1 text-xs"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        {isExpanded ? 'Hide Details' : 'View Details'}
                      </Button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="pt-2 space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-2xl bg-flamingo-50/50 border border-flamingo-100">
                        <div>
                          <span className="font-semibold text-boutique-text block">Shipping Address</span>
                          <p className="text-boutique-muted">
                            {order.shipping_address.fullName} ({order.shipping_address.phone})
                          </p>
                          <p className="text-boutique-muted">
                            {order.shipping_address.addressLine1}, {order.shipping_address.city},{' '}
                            {order.shipping_address.state} - {order.shipping_address.pincode}
                          </p>
                        </div>
                        <div>
                          <span className="font-semibold text-boutique-text block">Payment Reference</span>
                          <p className="font-mono text-rose-accent">
                            {order.payment_reference || 'N/A'}
                          </p>
                          {order.admin_notes && (
                            <p className="text-boutique-muted mt-1">Note: {order.admin_notes}</p>
                          )}
                        </div>
                      </div>

                      {order.items.length > 0 && (
                        <div className="space-y-1.5">
                          <span className="font-semibold text-boutique-text block">Items</span>
                          {order.items.map((item) => (
                            <div key={item.id} className="flex justify-between">
                              <span className="text-boutique-muted">
                                {item.quantity} × {item.product_name}
                                {item.variant_label ? ` (${item.variant_label})` : ''}
                              </span>
                              <span className="font-semibold text-boutique-text">
                                {formatPrice(item.line_total)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
