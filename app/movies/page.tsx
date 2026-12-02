/**
 * File: app/movies/page.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The movies list page (/movies), the main page required by the assignment.
 * It lists every movie and TV show with its title, actors, release year and type, and
 * lets admins add, edit and delete them.
 * Inputs: the signed-in user (from the session cookie) and the rows of the Supabase
 * "movies" table.
 * Processing: the page heading renders instantly. The catalogue section reads the
 * session and the database, so it streams in behind a <Suspense> boundary with a
 * loading skeleton, as Next.js requires when cacheComponents is enabled. Logged-out
 * visitors are sent to the login page, and a database failure shows an error message
 * instead of crashing the page.
 * Output: the page heading followed by the interactive MovieList (cards and forms).
 * Modified by Harderick (2026-12-01): loads each row's media_type and renamed the
 * heading to "Movies & TV catalogue".
 */

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Movie } from "@/lib/types";
import { SearchableMovies } from "@/components/movies/searchable-movies";

export const metadata: Metadata = {
  title: "Movies",
};

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function MoviesPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 py-10">
      <header className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Movies &amp; TV catalogue</h1>
        <p className="text-muted-foreground">
          Every movie and TV show IMR rents out, with its cast and release year.
        </p>
      </header>

      <Suspense fallback={<MovieListSkeleton />}>
        <MovieCatalogue />
      </Suspense>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Data loading (runs on the server for every request)
// ---------------------------------------------------------------------------

async function MovieCatalogue() {
  // Who is viewing? (The proxy already redirects logged-out users; this is a backup.)
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    redirect("/auth/login");
  }

  // Load every movie, alphabetically by title
  const supabase = await createClient();
  const { data: movies, error } = await supabase
    .from("movies")
    .select("id, title, actors, release_year, media_type, created_at, created_by")
    .order("title", { ascending: true });

  if (error) {
    console.error("Failed to load movies:", error);
    return (
      <p role="alert" className="rounded-md bg-destructive/10 p-4 text-destructive">
        The movie catalogue could not be loaded. Please refresh the page to try again.
      </p>
    );
  }

  return (
    <SearchableMovies
      movies={(movies ?? []) as Movie[]}
      isAdmin={currentUser.role === "admin"}
    />
  );
}

// ---------------------------------------------------------------------------
// Loading placeholder
// ---------------------------------------------------------------------------

/** Grey placeholder cards shown while the catalogue loads. */
function MovieListSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading movies">
      <div className="h-5 w-48 animate-pulse rounded bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className="h-48 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    </div>
  );
}
