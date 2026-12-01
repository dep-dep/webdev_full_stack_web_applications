/**
 * File: components/footer.tsx
 * Author: Jed Belayneh
 * Date: 2026-12-01
 * Description: The shared footer displayed at the bottom of every page
 * of the IMR movie portal.
 * Inputs: No external inputs or user data are required.
 * Processing: Displays company information, navigation links, contact
 * details and calculates the current year for the copyright notice.
 * The layout adjusts to different screen sizes and uses the existing
 * theme colours to support both light and dark modes.
 * Output: A responsive footer containing company information,
 * quick links, contact details and a copyright notice.
 */

import { Clapperboard, Mail, Phone, MapPin } from "lucide-react";
import Link from "next/link";

// ---------------------------------------------------------------------------
// Footer navigation links
// ---------------------------------------------------------------------------

const FOOTER_LINKS = [
  { label: "Home", href: "/" },
  { label: "Movies", href: "/movies" },
];

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

export async function Footer() {
  "use cache";

  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-foreground/10 bg-background">
      <div className="mx-auto w-full max-w-5xl px-5">

        {/* Main footer content */}
        <div className="grid grid-cols-1 gap-8 py-8 sm:grid-cols-2 md:grid-cols-3">

          {/* Company information */}
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              className="flex w-fit items-center gap-2 font-bold"
            >
              <Clapperboard size={20} aria-hidden="true" />
              <span>IMR</span>
            </Link>

            <p className="text-sm font-medium">
              Internet Movies Rental Company
            </p>

            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              Your central portal for browsing and managing the IMR
              movie catalogue.
            </p>
          </div>

          {/* Quick navigation links */}
          <nav
            aria-label="Footer navigation"
            className="flex flex-col gap-3"
          >
            <h2 className="text-sm font-semibold">
              Quick Links
            </h2>

            <ul className="flex flex-col gap-2">
              {FOOTER_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground hover:underline"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Company contact information (demo details) */}
          <div className="flex flex-col gap-3">
            <h2 className="text-sm font-semibold">
              Contact Us
            </h2>

            <address className="flex flex-col gap-3 text-sm not-italic text-muted-foreground">
              <div className="flex items-center gap-2">
                <Mail
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />
                <a
                  href="mailto:example@imrsupport.com"
                  className="transition-colors hover:text-foreground hover:underline"
                >
                  example@imrsupport.com
                </a>
              </div>

              <div className="flex items-center gap-2">
                <Phone
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />
                <a
                  href="tel:+14031234567"
                  className="transition-colors hover:text-foreground hover:underline"
                >
                  403-123-4567
                </a>
              </div>

              <div className="flex items-center gap-2">
                <MapPin
                  size={16}
                  className="shrink-0"
                  aria-hidden="true"
                />
                <span>Calgary, AB, Canada</span>
              </div>
            </address>
          </div>
        </div>

        {/* Copyright section */}
        <div className="border-t border-foreground/10 py-5 text-center text-xs text-muted-foreground">
          &copy; {currentYear} Internet Movies Rental Company (IMR).
          All rights reserved.
        </div>
      </div>
    </footer>
  );
}