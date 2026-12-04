/**
 * File: components/movies/searchable-movies.tsx
 * Author: Evgeny Kutepov
 * Date: 2026-12-02
 * Description: Wraps the MovieList with a SearchBar so the user can filter the
 * catalogue on the Movies page.
 * Inputs: the full list of movies and whether the current user is an admin, both
 * passed in from the Movies page.
 * Processing: the useState hook stores the search text received from the SearchBar.
 * On every render the movies are filtered, keeping a movie if the search text appears
 * in its title, any of its actors, or its release year. The search ignores upper and
 * lower case, and an empty search keeps every movie.
 * Output: the SearchBar followed by the MovieList showing only the matching movies.
 * Modified by Isaac (2026-12-02): the MovieList now always stays on screen (it shows
 * the "no matches" message itself), so a search with no results no longer hides the
 * Add button or closes an open form; 2-space indentation and clearer variable names.
 */

"use client";

import { useState } from "react";

import { MovieList } from "@/components/movies/movie-list";
import { SearchBar } from "@/components/movies/search-bar";
import type { Movie } from "@/lib/types";

type SearchableMoviesProps = {
  movies: Movie[];
  isAdmin: boolean;
};

export function SearchableMovies({ movies, isAdmin }: SearchableMoviesProps) {
  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------
  const [searchQuery, setSearchQuery] = useState("");

  // -------------------------------------------------------------------------
  // Filtering: match the title, any actor, or the year (ignoring case)
  // -------------------------------------------------------------------------
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const matchingMovies = movies.filter(
    (movie) =>
      movie.title.toLowerCase().includes(normalizedQuery) ||
      movie.actors.some((actorName) => actorName.toLowerCase().includes(normalizedQuery)) ||
      movie.release_year.toString().includes(normalizedQuery),
  );

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------
  return (
    <div className="flex flex-col gap-6">
      <SearchBar onSearch={setSearchQuery} />
      <MovieList
        movies={matchingMovies}
        isAdmin={isAdmin}
        searchQuery={searchQuery}
        totalCount={movies.length}
      />
    </div>
  );
}
