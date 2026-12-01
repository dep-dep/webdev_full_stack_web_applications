/**
 * File: components/movies/movie-list.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The interactive movie catalogue: the grid of movie cards plus the
 * add and edit forms, shown on the movies page.
 * Inputs: the list of movies loaded on the server, and whether the current user is an admin.
 * Processing: useState tracks whether the "Add a movie" form is open, which movie (if
 * any) is being edited, and a short success notice. Only one form is open at a time.
 * The movie being edited is replaced in the grid by its edit form. After a save or
 * delete, the server action refreshes the page so `movies` arrives updated, and a
 * notice such as 'Added "Inception".' is shown for a few seconds (cleared by useEffect).
 * Output: a count of movies, an Add movie button for admins, the add/edit form when
 * open, and a responsive grid of movie cards (or a friendly message if there are none).
 */

"use client";

import { CheckCircle2, Plus } from "lucide-react";
import { useEffect, useState } from "react";

import { MovieCard } from "@/components/movies/movie-card";
import { MovieForm } from "@/components/movies/movie-form";
import { Button } from "@/components/ui/button";
import type { Movie } from "@/lib/types";

type MovieListProps = {
  movies: Movie[];
  isAdmin: boolean;
};

const NOTICE_DURATION_MS = 4000;

export function MovieList({ movies, isAdmin }: MovieListProps) {
  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------
  const [isAdding, setIsAdding] = useState(false);
  const [editingMovieId, setEditingMovieId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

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
      {/* Toolbar: movie count and Add button.
          (Teammates 2 and 3: the search and sort/filter controls go here.) */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">
          {movies.length} {movies.length === 1 ? "movie" : "movies"} in the catalogue
        </p>
        {isAdmin && !isAdding && (
          <Button onClick={handleStartAdding}>
            <Plus size={16} /> Add movie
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

      {/* Empty catalogue */}
      {movies.length === 0 && (
        <div className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">
          {isAdmin
            ? "No movies yet. Use \"Add movie\" to add the first one."
            : "No movies in the catalogue yet. Check back soon."}
        </div>
      )}

      {/* Movie grid (the movie being edited is swapped for its form) */}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {movies.map((movie) =>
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
