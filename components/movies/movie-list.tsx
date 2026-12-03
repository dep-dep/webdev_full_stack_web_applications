/**
 * File: components/movies/movie-list.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The interactive movie catalogue: the grid of movie cards plus the
 * add and edit forms, shown on the movies page.
 * Inputs: the list of movies loaded on the server, and whether the current user is an admin.
 * Processing: useState tracks whether the "Add" form is open, which movie (if any) is
 * being edited, a short success notice, and the type filter (All, Movies or TV shows),
 * which hides entries of the other type. Only one form is open at a time.
 * The movie being edited is replaced in the grid by its edit form. After a save or
 * delete, the server action refreshes the page so `movies` arrives updated, and a
 * notice such as 'Added "Inception".' is shown for a few seconds (cleared by useEffect).
 * Output: the type filter with a count for each type, an Add title button for admins,
 * the add/edit form when open, and a responsive grid of cards (or a friendly message if
 * there are none).
 * Modified by Harderick (2026-12-01): added the All / Movies / TV shows filter
 * with a count for each, and renamed the admin button to "Add title".
 * Modified by Isaac (2026-12-02): accepts the search text and the full catalogue size
 * from SearchableMovies, so a search with no matches shows a "no matches" message here
 * instead of hiding the whole list (which also hid the Add button and open forms).
 */

"use client";

import { CheckCircle2, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { MovieCard } from "@/components/movies/movie-card";
import { MovieForm } from "@/components/movies/movie-form";
import { Button } from "@/components/ui/button";
import type { MediaType, Movie } from "@/lib/types";

type MovieListProps = {
  movies: Movie[]; // the movies to show (already narrowed by any search)
  isAdmin: boolean;
  searchQuery?: string; // the current search text, used for the "no matches" message
  totalCount?: number; // size of the whole catalogue, for "Showing X of Y"
};

const NOTICE_DURATION_MS = 4000;

/** The type filter above the grid: everything, only movies, or only TV shows. */
type TypeFilter = "all" | MediaType;

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "movie", label: "Movies" },
  { value: "tv_show", label: "TV shows" },
];

export function MovieList({
  movies,
  isAdmin,
  searchQuery = "",
  totalCount,
}: MovieListProps) {
  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------
  const [isAdding, setIsAdding] = useState(false);
  const [editingMovieId, setEditingMovieId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");

  // Which entries to show, and how many of each type there are (for the filter buttons)
  const visibleMovies =
    typeFilter === "all" ? movies : movies.filter((movie) => movie.media_type === typeFilter);
  const countByFilter: Record<TypeFilter, number> = {
    all: movies.length,
    movie: movies.filter((movie) => movie.media_type === "movie").length,
    tv_show: movies.filter((movie) => movie.media_type === "tv_show").length,
  };

  const trimmedSearch = searchQuery.trim();
  const isSearching = trimmedSearch !== "";
  const catalogueSize = totalCount ?? movies.length;
  const typeFilterLabel =
    typeFilter === "tv_show" ? "TV shows" : typeFilter === "movie" ? "movies" : "movies or TV shows";

  // Hide the success notice after a few seconds
  useEffect(() => {
    if (!notice) return;
    const timerId = setTimeout(() => setNotice(null), NOTICE_DURATION_MS);
    return () => clearTimeout(timerId);
  }, [notice]);

  // -------------------------------------------------------------------------
  // Event handlers
  // -------------------------------------------------------------------------

  /** Open the add form (and close any edit form). */
  const handleStartAdding = () => {
    setEditingMovieId(null);
    setIsAdding(true);
  };

  /** Open the edit form for one movie (and close the add form). */
  const handleStartEditing = (movieId: string) => {
    setIsAdding(false);
    setEditingMovieId(movieId);
  };

  /** Close every form; show a notice if something was saved or deleted. */
  const handleFinished = (message?: string) => {
    setIsAdding(false);
    setEditingMovieId(null);
    if (message) setNotice(message);
  };

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------
  return (
    <section className="flex flex-col gap-6" aria-label="Movie catalogue">
      {/* Toolbar: type filter, count and Add button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-4">
          <div role="group" aria-label="Show" className="flex gap-1 rounded-lg border p-1">
            {TYPE_FILTERS.map((filter) => (
              <Button
                key={filter.value}
                size="sm"
                variant={typeFilter === filter.value ? "default" : "ghost"}
                aria-pressed={typeFilter === filter.value}
                onClick={() => setTypeFilter(filter.value)}
              >
                {filter.label} ({countByFilter[filter.value]})
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Showing {visibleMovies.length} of {catalogueSize}
          </p>
        </div>
        {isAdmin && !isAdding && (
          <Button onClick={handleStartAdding}>
            <Plus size={16} /> Add title
          </Button>
        )}
      </div>

      {/* Success notice */}
      {notice && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-md border border-green-600/30 bg-green-600/10 p-3 text-sm"
        >
          <CheckCircle2 size={16} className="text-green-600" aria-hidden="true" />
          {notice}
        </p>
      )}

      {/* Add form */}
      {isAdmin && isAdding && (
        <MovieForm onDone={handleFinished} onCancel={() => handleFinished()} />
      )}

      {/* Empty states: no search matches, empty catalogue, or nothing of the chosen type */}
      {isSearching && visibleMovies.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          No {typeFilterLabel} match &ldquo;{trimmedSearch}&rdquo;.
        </div>
      ) : movies.length === 0 ? (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          {isAdmin
            ? "Nothing in the catalogue yet. Use \"Add title\" to add the first movie or TV show."
            : "No movies or TV shows in the catalogue yet. Check back soon."}
        </div>
      ) : (
        visibleMovies.length === 0 && (
          <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
            {typeFilter === "tv_show"
              ? "No TV shows in the catalogue yet."
              : "No movies in the catalogue yet."}
          </div>
        )
      )}

      {/* Movie grid (the movie being edited is swapped for its form) */}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleMovies.map((movie) =>
          isAdmin && editingMovieId === movie.id ? (
            <li key={movie.id} className="col-span-full">
              <MovieForm
                key={movie.id}
                movie={movie}
                onDone={handleFinished}
                onCancel={() => handleFinished()}
              />
            </li>
          ) : (
            <li key={movie.id} className="flex">
              <MovieCard
                movie={movie}
                isAdmin={isAdmin}
                onEdit={() => handleStartEditing(movie.id)}
                onDeleted={handleFinished}
              />
            </li>
          ),
        )}
      </ul>
    </section>
  );
}
