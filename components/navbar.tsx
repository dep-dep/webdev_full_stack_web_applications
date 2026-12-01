/**
 * File: components/navbar.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The custom static navbar shown at the top of every page of the IMR
 * movie portal (required by the assignment).
 * Inputs: none directly; the page links read the current path and the account section
 * reads the signed-in user.
 * Processing: the bar sticks to the top of the window while the page scrolls. The brand,
 * page links and theme switcher render instantly, while the account section (which
 * needs the session cookie) streams in behind a <Suspense> boundary with a small
 * placeholder, as Next.js requires when cacheComponents is enabled.
 * Output: a sticky bar with the IMR brand, Home/Movies links, a theme switcher, and
 * either the user's email, role and logout button or the sign-in/sign-up buttons.
 */

import { Clapperboard } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";

import { AuthButton } from "@/components/auth-button";
import { NavLinks } from "@/components/nav-links";
import { ThemeSwitcher } from "@/components/theme-switcher";

export function Navbar() {
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-b-foreground/10 bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-5 text-sm">
        {/* Left: brand and page links */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2 font-bold">
            <Clapperboard size={20} aria-hidden="true" />
            <span>IMR</span>
            <span className="hidden font-normal text-muted-foreground lg:inline">
              Internet Movies Rental
            </span>
          </Link>
          <NavLinks />
        </div>

        {/* Right: theme switcher and account (streams in once the session is read) */}
        <div className="flex items-center gap-2">
          <ThemeSwitcher />
          <Suspense fallback={<AccountPlaceholder />}>
            <AuthButton />
          </Suspense>
        </div>
      </div>
    </nav>
  );
}

/** Grey bar shown for a moment while the account section loads. */
function AccountPlaceholder() {
  return <div className="h-8 w-40 animate-pulse rounded-md bg-muted" />;
}
