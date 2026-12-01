/**
 * File: app/page.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The IMR home page, the first thing visitors see at the site's root URL.
 * Inputs: none; the page does not read the session or the database, so Next.js can
 * prerender it once and serve it instantly to everyone.
 * Processing: renders a hero section that introduces the company with links to the
 * movie catalogue and the sign-in page, followed by three cards that explain what the
 * portal does and how admin and viewer accounts differ.
 * Output: a static landing page between the shared navbar and footer.
 */

import { Film, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

// ---------------------------------------------------------------------------
// Feature cards content
// ---------------------------------------------------------------------------

const FEATURES = [
  {
    icon: Film,
    title: "One catalogue",
    description:
      "Every IMR movie in one list, with its title, cast and release year.",
  },
  {
    icon: ShieldCheck,
    title: "Admins keep it current",
    description:
      "Admin accounts can add, edit and delete movies. Every change is checked before it is saved.",
  },
  {
    icon: Search,
    title: "Viewers browse freely",
    description:
      "Any signed-in account can browse the full catalogue, without the risk of changing it by accident.",
  },
];

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-16 px-5 py-16 md:py-24">
      {/* Hero */}
      <section className="flex flex-col items-center gap-6 text-center">
        <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
          Internet Movies Rental Company
        </p>
        <h1 className="max-w-2xl text-4xl font-bold tracking-tight md:text-5xl">
          Our movie catalogue, managed in one place
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Browse every movie IMR rents out. Staff with admin access keep the
          catalogue up to date.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/movies">Browse movies</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/auth/login">Sign in</Link>
          </Button>
        </div>
      </section>

      {/* Feature cards */}
      <section className="grid gap-4 md:grid-cols-3">
        {FEATURES.map((feature) => (
          <Card key={feature.title}>
            <CardHeader>
              <feature.icon
                className="mb-2 text-muted-foreground"
                size={24}
                aria-hidden="true"
              />
              <CardTitle className="text-lg">{feature.title}</CardTitle>
              <CardDescription>{feature.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </div>
  );
}
