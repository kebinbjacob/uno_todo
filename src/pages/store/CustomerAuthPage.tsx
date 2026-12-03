import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { User, Sparkles, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/components/ui/use-toast';
import { BRAND_IDENTITY } from '@/types/brand';

const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  email: z.string().email('Enter a valid email address'),
  phone: z.string().min(10, 'Enter a valid 10-digit phone number').optional().or(z.literal('')),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type LoginForm = z.infer<typeof loginSchema>;
type RegisterForm = z.infer<typeof registerSchema>;

export const CustomerAuthPage: React.FC<{ initialMode?: 'login' | 'register' }> = ({
  initialMode = 'login',
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { toast } = useToast();
  const { signInCustomer, signUpCustomer, isLoading } = useAuthStore();

  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [authError, setAuthError] = useState<string | null>(null);

  const redirectTo = (location.state as { from?: string } | null)?.from || '/account';

  const loginForm = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
  });

  const registerForm = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
  });

  const handleLogin = async (values: LoginForm) => {
    setAuthError(null);
    try {
      await signInCustomer(values.email, values.password);
      toast({ title: 'Welcome back to UNO TODO!', variant: 'flamingo' });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleRegister = async (values: RegisterForm) => {
    setAuthError(null);
    try {
      await signUpCustomer(values.fullName, values.email, values.password, values.phone);
      toast({
        title: 'Account Created!',
        description: 'Welcome to UNO TODO — Everything You Love, All in One Place!',
        variant: 'success',
      });
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to register.');
    }
  };

  return (
    <div className="container mx-auto px-4 py-12 max-w-md space-y-6">
      <div className="text-center space-y-2">
        <img
          src={BRAND_IDENTITY.logoUrl}
          alt="UNO TODO Logo"
          className="h-16 w-16 rounded-full object-cover border-2 border-flamingo-300 shadow-boutique mx-auto"
        />
        <Badge variant="default">
          <Sparkles className="h-3 w-3 mr-1" />
          UNO TODO Member Account
        </Badge>
        <h1 className="font-serif text-3xl font-bold text-boutique-text">
          {mode === 'login' ? 'Sign In to Your Account' : 'Create Your Account'}
        </h1>
        <p className="text-xs text-boutique-muted">
          Track personalized orders, manage hampers, and save your delivery details.
        </p>
      </div>

      <Card className="p-6 sm:p-8 border-flamingo-200 shadow-boutique space-y-5">
        <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-flamingo-50">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setAuthError(null);
            }}
            className={`py-2 rounded-xl text-xs font-semibold transition-all ${
              mode === 'login'
                ? 'bg-white text-rose-accent shadow-sm'
                : 'text-boutique-muted hover:text-rose-accent'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setAuthError(null);
            }}
            className={`py-2 rounded-xl text-xs font-semibold transition-all ${
              mode === 'register'
                ? 'bg-white text-rose-accent shadow-sm'
                : 'text-boutique-muted hover:text-rose-accent'
            }`}
          >
            Register
          </button>
        </div>

        {authError && (
          <div className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-accent">
            {authError}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={loginForm.handleSubmit(handleLogin)} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Email Address</label>
              <Input
                type="email"
                placeholder="you@example.com"
                {...loginForm.register('email')}
                error={loginForm.formState.errors.email?.message}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Password</label>
              <Input
                type="password"
                placeholder="••••••••"
                {...loginForm.register('password')}
                error={loginForm.formState.errors.password?.message}
              />
            </div>
            <Button type="submit" variant="luxury" size="lg" disabled={isLoading} className="w-full gap-2">
              <User className="h-4 w-4" />
              {isLoading ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
        ) : (
          <form onSubmit={registerForm.handleSubmit(handleRegister)} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold">Full Name</label>
              <Input
                placeholder="Your full name"
                {...registerForm.register('fullName')}
                error={registerForm.formState.errors.fullName?.message}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Email Address</label>
              <Input
                type="email"
                placeholder="you@example.com"
                {...registerForm.register('email')}
                error={registerForm.formState.errors.email?.message}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Phone (Optional)</label>
              <Input
                placeholder="10-digit mobile number"
                {...registerForm.register('phone')}
                error={registerForm.formState.errors.phone?.message}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold">Password</label>
              <Input
                type="password"
                placeholder="At least 6 characters"
                {...registerForm.register('password')}
                error={registerForm.formState.errors.password?.message}
              />
            </div>
            <Button type="submit" variant="luxury" size="lg" disabled={isLoading} className="w-full gap-2">
              Create Account
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>
        )}

        <div className="pt-3 border-t border-flamingo-100 text-center space-y-2">
          <p className="text-[11px] text-boutique-muted">
            Prefer not to create an account?{' '}
            <Link to="/checkout" className="text-rose-accent font-semibold hover:underline">
              Continue with Guest Checkout &rarr;
            </Link>
          </p>
        </div>
      </Card>
    </div>
  );
};
