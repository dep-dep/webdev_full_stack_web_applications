/**
 * File: components/ui/input.tsx
 * Author: shadcn/ui generated component (header comment added by Isaac)
 * Date: 2026-12-02
 * Description: The shared text input used by the movie form, search bar and auth forms.
 * Inputs: normal <input> props such as value, onChange, type and placeholder, plus
 * optional class names.
 * Processing: it applies the project's border, focus ring and disabled styles, and cn()
 * merges in any extra classes. The ref is forwarded so parent components can focus the
 * input.
 * Output: a styled <input> element.
 */

import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-sm transition-colors file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
