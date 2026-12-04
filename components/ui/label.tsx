/**
 * File: components/ui/label.tsx
 * Author: shadcn/ui generated component (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: The shared form label, built on Radix UI's Label.
 * Inputs: the label text as children, htmlFor (or an id for groups), and optional class
 * names.
 * Processing: Radix links the label to its field so clicking the label focuses the
 * field, and the label dims automatically when its field is disabled.
 * Output: a styled <label> element.
 */

"use client";

import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const labelVariants = cva(
  "text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70",
);

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
    VariantProps<typeof labelVariants>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(labelVariants(), className)}
    {...props}
  />
));
Label.displayName = LabelPrimitive.Root.displayName;

export { Label };
