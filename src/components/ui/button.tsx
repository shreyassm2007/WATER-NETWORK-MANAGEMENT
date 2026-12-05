import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] text-[13px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2475B9]/35 active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[#2475B9] text-white shadow-2xs hover:bg-[#1E64A0]',
        secondary:
          'bg-[#F5F7FA] text-[#18283A] border border-[#E4EAF0] hover:bg-[#EBF0F5] hover:border-[#D4DEE8]',
        outline:
          'border border-[#E4EAF0] bg-white text-[#18283A] shadow-2xs hover:bg-[#F8FAFC] hover:border-[#CFD9E3]',
        ghost:
          'text-[#4A5568] hover:bg-[#F5F7FA] hover:text-[#18283A]',
        destructive:
          'bg-[#D9534F] text-white shadow-2xs hover:bg-[#C44440]',
        warning:
          'bg-[#D99A32] text-white shadow-2xs hover:bg-[#C28624]',
        success:
          'bg-[#32966D] text-white shadow-2xs hover:bg-[#287D5A]',
      },
      size: {
        default: 'h-9 px-3.5 py-2',
        sm: 'h-8 rounded-[8px] px-2.5 text-xs',
        lg: 'h-10 rounded-[10px] px-5 text-sm',
        icon: 'h-8 w-8 rounded-[8px]',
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
