import * as React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: any[]) {
  return twMerge(clsx(inputs));
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => {
    return (
      <button
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-zinc-400 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] duration-100",
          {
            // Variants
            "bg-zinc-50 text-zinc-950 shadow-sm hover:bg-zinc-200": variant === 'default',
            "bg-red-600 text-zinc-50 hover:bg-red-700 shadow-sm": variant === 'destructive',
            "border border-zinc-800 bg-transparent text-zinc-100 shadow-sm hover:bg-zinc-900 hover:text-zinc-50": variant === 'outline',
            "bg-zinc-900 text-zinc-100 hover:bg-zinc-800 shadow-sm": variant === 'secondary',
            "hover:bg-zinc-950 hover:text-zinc-50 text-zinc-400": variant === 'ghost',
            "text-zinc-100 underline-offset-4 hover:underline": variant === 'link',
          },
          {
            // Sizes
            "h-9 px-4 py-2": size === 'default',
            "h-8 rounded-md px-3 text-xs": size === 'sm',
            "h-10 rounded-md px-8 text-base": size === 'lg',
            "h-9 w-9": size === 'icon',
          },
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button };
