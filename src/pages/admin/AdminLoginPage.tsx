import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ShieldCheck, Lock, ArrowLeft, AlertTriangle } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/stores/authStore';
import { isSupabaseConfigured } from '@/lib/supabase';
import { BRAND_IDENTITY } from '@/types/brand';

const adminLoginSchema = z.object({
  email: z.string().email('Enter a valid administrator email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type AdminLoginForm = z.infer<typeof adminLoginSchema>;

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { signInAdmin, signInDevPreviewAdmin, isLoading } = useAuthStore();
  const [authError, setAuthError] = useState<string | null>(null);
  const supabaseActive = isSupabaseConfigured();
  const isDevEnv = import.meta.env.DEV;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdminLoginForm>({
    resolver: zodResolver(adminLoginSchema),
  });

  const onSubmit = async (values: AdminLoginForm) => {
    setAuthError(null);
    try {
      await signInAdmin(values.email, values.password);
      navigate('/admin', { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleDevPreviewLogin = () => {
    setAuthError(null);
    try {
      signInDevPreviewAdmin();
      navigate('/admin', { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Dev preview unavailable.');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-flamingo-50 via-white to-flamingo-50/40 flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center space-y-3">
          <Link to="/" className="inline-block">
            <img
              src={BRAND_IDENTITY.logoUrl}
              alt="UNO TODO Logo"
              className="h-20 w-20 rounded-full object-cover border-4 border-flamingo-300 shadow-boutique mx-auto"
            />
          </Link>
          <div>
            <Badge variant="default" className="mb-2">                                                           
              <ShieldCheck className="h-3 w-3 mr-1" />
              Restricted Access
            </Badge>
            <h1 className="font-serif text-3xl font-bold text-boutique-text">
              UNO TODO Admin Portal
            </h1>
            <p className="text-xs text-boutique-muted mt-1">
              Sign in with an authorized administrator account to manage inventory, customizations, and settings.
            </p>
          </div>
        </div>

        <Card className="p-6 sm:p-8 border-flamingo-200 shadow-boutique space-y-5">
          {!supabaseActive && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1.5">
              <div className="flex items-center gap-1.5 font-bold">
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                <span>Supabase Environment Not Configured</span>
              </div>
              <p className="text-[11px] leading-relaxed">
                Add <code className="bg-amber-100 px-1 rounded">VITE_SUPABASE_URL</code> and{' '}
                <code className="bg-amber-100 px-1 rounded">VITE_SUPABASE_ANON_KEY</code> to enable production Supabase Auth & PostgreSQL RLS.
              </p>
            </div>
          )}

          {authError && (
            <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-accent">
              {authError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="text-xs font-semibold text-boutique-text">
                Administrator Email
              </label>
              <Input
                id="admin-email"
                type="email"
                placeholder="admin@unotodo.com"
                {...register('email')}
                error={errors.email?.message}                                                                                                                   
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="text-xs font-semibold text-boutique-text">
                Password
              </label>
              <Input
                id="admin-password"
                type="password"
                placeholder="••••••••"
                {...register('password')}
                error={errors.password?.message}
              />
            </div>

            <Button
              type="submit"
              variant="luxury"
              size="lg"
              disabled={isLoading || !supabaseActive}
              className="w-full gap-2"
            >
              <Lock className="h-4 w-4" />
              {isLoading ? 'Verifying...' : 'Sign In with Supabase Auth'}
            </Button>
          </form>

          {!supabaseActive && isDevEnv && (
            <div className="pt-4 border-t border-flamingo-100 space-y-2.5">
              <Button
                type="button"
                variant="secondary"
                size="default"
                onClick={handleDevPreviewLogin}
                className="w-full text-xs font-semibold"
              >
                Enter Development Demo Admin Session
              </Button>
              <p className="text-[10px] text-center text-boutique-muted">
                Development-only preview mode. Data persists locally in your browser until Supabase is connected.
              </p>
            </div>
          )}
        </Card>

        <div className="text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-boutique-muted hover:text-rose-accent transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Return to Storefront
          </Link>
        </div>
      </div>
    </div>
  );
};
