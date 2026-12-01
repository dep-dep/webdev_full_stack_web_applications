/**
 * File: app/layout.tsx
 * Author: Isaac (adapted from the Supabase starter kit)
 * Date: 2026-12-01
 * Description: The root layout that wraps every page of the IMR movie portal.
 * Inputs: the page being visited, passed in by Next.js as `children`.
 * Processing: sets the site title and description, loads the Geist font, turns on
 * light/dark theme support, and places every page between the shared navbar and footer.
 * The page area grows to fill the window so the footer always sits at the bottom.
 * Output: the full HTML document: navbar, the current page, then the footer.
 */

import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { ThemeProvider } from "next-themes";

import { Footer } from "@/components/footer";
import { Navbar } from "@/components/navbar";
import "./globals.css";

// ---------------------------------------------------------------------------
// Site metadata (browser tab title, link previews)
// ---------------------------------------------------------------------------

const defaultUrl = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(defaultUrl),
  title: {
    default: "IMR Movie Portal",
    template: "%s | IMR Movie Portal",
  },
  description:
    "The Internet Movies Rental Company's portal for browsing and managing its movie catalogue.",
};

// ---------------------------------------------------------------------------
// Font
// ---------------------------------------------------------------------------

const geistSans = Geist({
  variable: "--font-geist-sans",
  display: "swap",
  subsets: ["latin"],
});

// ---------------------------------------------------------------------------
// Layout
// ---------------------------------------------------------------------------

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.className} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <div className="flex min-h-screen flex-col">
            <Navbar />
            <main className="flex flex-1 flex-col">{children}</main>
            <Footer />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
