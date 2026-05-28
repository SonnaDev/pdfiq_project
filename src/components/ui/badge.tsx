import * as React from "react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: any[]) {
  return twMerge(clsx(inputs));
}

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline' | 'success';
}

function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-zinc-400 focus:ring-offset-2",
        {
          "border-transparent bg-zinc-50 text-zinc-950 shadow": variant === "default",
          "border-transparent bg-zinc-800 text-zinc-100": variant === "secondary",
          "border-transparent bg-red-950 text-red-200 border border-red-800/50": variant === "destructive",
          "border-zinc-800 bg-transparent text-zinc-300": variant === "outline",
          "border-transparent bg-emerald-950 text-emerald-300 border border-emerald-800/50": variant === "success",
        },
        className
      )}
      {...props}
    />
  );
}

export { Badge };
