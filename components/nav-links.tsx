/**
 * File: components/nav-links.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The page links in the navbar (Home and Movies), with the current page
 * highlighted.
 * Inputs: the current URL path, read in the browser with the usePathname() hook.
 * Processing: each link compares its own path with the current path. Home only matches
 * "/" exactly, while Movies also matches any page under "/movies".
 * Output: a row of links where the active one is bold and full-colour and the rest are muted.
 * Modified by Harderick (2026-12-01): renamed the Movies link to "Movies & TV".
 */

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { cn } from "@/lib/utils";

// The pages shown in the navbar, in display order
const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/movies", label: "Movies & TV" },
];

export function NavLinks() {
  const currentPath = usePathname();

  // "/" must match exactly; other links also match their sub-pages
  const isActive = (href: string) =>
    href === "/" ? currentPath === "/" : currentPath.startsWith(href);

  return (
    <div className="flex items-center gap-4">
      {NAV_LINKS.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={isActive(link.href) ? "page" : undefined}
          className={cn(
            "transition-colors hover:text-foreground",
            isActive(link.href)
              ? "font-semibold text-foreground"
              : "text-muted-foreground",
          )}
        >
          {link.label}
        </Link>
      ))}
    </div>
  );
}
