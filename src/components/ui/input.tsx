import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-9 w-full rounded-[10px] border border-[#E4EAF0] bg-white px-3 py-1.5 text-sm text-[#18283A] shadow-2xs transition-colors placeholder:text-[#718096]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2475B9]/30 focus-visible:border-[#2475B9] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(({ className, children, ...props }, ref) => {
  return (
    <select
      ref={ref}
      className={cn(
        'flex h-9 w-full rounded-[10px] border border-[#E4EAF0] bg-white px-3 py-1.5 text-sm text-[#18283A] shadow-2xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2475B9]/30 focus-visible:border-[#2475B9] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
});
Select.displayName = 'Select';

export { Input, Select };
