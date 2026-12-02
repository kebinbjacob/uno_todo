import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center whitespace-nowrap rounded-2xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-flamingo-400 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        default:
          'bg-flamingo-400 text-white shadow-soft hover:bg-flamingo-500 hover:shadow-boutique',
        accent:
          'bg-rose-accent text-white shadow-soft hover:bg-rose-hover hover:shadow-boutique',
        secondary:
          'bg-flamingo-100 text-rose-accent hover:bg-flamingo-200',
        outline:
          'border-2 border-flamingo-300 bg-white text-rose-accent hover:bg-flamingo-50 hover:border-flamingo-400',
        ghost:
          'text-boutique-text hover:bg-flamingo-50 hover:text-rose-accent',
        link:
          'text-rose-accent underline-offset-4 hover:underline p-0 h-auto font-medium',
        luxury:
          'gradient-flamingo text-white shadow-boutique hover:shadow-boutique-hover hover:brightness-105',
      },
      size: {
        default: 'h-11 px-5 py-2.5',
        sm: 'h-9 rounded-xl px-3.5 text-xs',
        lg: 'h-13 rounded-3xl px-8 text-base shadow-boutique',
        icon: 'h-10 w-10 rounded-xl',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
