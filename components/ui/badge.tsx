/**
 * File: components/ui/badge.tsx
 * Author: shadcn/ui generated component (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: A small rounded label, used for the role badge in the navbar, the
 * Movie/TV tag, and actor names on movie cards.
 * Inputs: a variant (default, secondary, destructive or outline), optional extra class
 * names, and the label text as children.
 * Processing: class-variance-authority picks the Tailwind classes for the chosen
 * variant, and cn() merges them with any extra classes so later classes win.
 * Output: a styled <div> containing the label.
 */

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground shadow hover:bg-primary/80",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground shadow hover:bg-destructive/80",
        outline: "text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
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
