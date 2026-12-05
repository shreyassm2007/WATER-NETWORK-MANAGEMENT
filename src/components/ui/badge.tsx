import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tracking-[0.01em] transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default:
          'border-[#2475B9]/20 bg-[#2475B9]/10 text-[#1F65A1]',
        success:
          'border-[#32966D]/25 bg-[#32966D]/10 text-[#237050]',
        warning:
          'border-[#D99A32]/30 bg-[#D99A32]/12 text-[#9B6610]',
        danger:
          'border-[#D9534F]/25 bg-[#D9534F]/10 text-[#B43834]',
        neutral:
          'border-[#E4EAF0] bg-[#F5F7FA] text-[#64748B]',
        info:
          'border-[#3B91CE]/25 bg-[#3B91CE]/10 text-[#2475B9]',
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
