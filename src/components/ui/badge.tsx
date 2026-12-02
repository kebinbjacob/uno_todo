import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold tracking-wide transition-colors focus:outline-none focus:ring-2 focus:ring-flamingo-400 focus:ring-offset-2',
  {
    variants: {
      variant: {
        default:
          'bg-flamingo-100 text-rose-accent hover:bg-flamingo-200 border border-flamingo-200',
        primary:
          'bg-flamingo-400 text-white hover:bg-flamingo-500 shadow-sm',
        accent:
          'bg-rose-accent text-white hover:bg-rose-hover shadow-sm',
        outline:
          'border border-flamingo-300 text-rose-accent bg-transparent',
        secondary:
          'bg-boutique-soft text-boutique-muted hover:bg-flamingo-100',
        gold:
          'bg-amber-50 text-amber-800 border border-amber-200',
        success:
          'bg-emerald-50 text-emerald-700 border border-emerald-200',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
