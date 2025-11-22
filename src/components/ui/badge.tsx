import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 shadow-sm",
  {
    variants: {
      variant: {
        default: "border-transparent bg-gradient-to-r from-primary to-primary-hover text-primary-foreground hover:shadow-glow-primary hover:scale-105",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/90",
        destructive: "border-transparent bg-gradient-to-r from-danger to-danger-dark text-danger-foreground hover:shadow-glow-primary hover:scale-105",
        outline: "text-foreground border-2 hover:bg-muted/50",
        success: "border-transparent bg-gradient-to-r from-success to-success-dark text-success-foreground hover:shadow-glow-success hover:scale-105",
        warning: "border-transparent bg-warning text-warning-foreground hover:scale-105",
        ghost: "border-transparent hover:bg-accent/10",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
