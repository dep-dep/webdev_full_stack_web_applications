/* component: Searchable Movies
 * Author: Evgeny Kutepov
 * Date: 2026-12-02
 * Description: This component wraps the MovieList with a SearchBar so the user can filter the movie catalogue on the
 * Movies page.
 * Inputs: the full list of movies and whether the current user is an admin, both passed in from the Movies page.
 * Processing: The component uses the useState hook to store the search text it receives from the SearchBar. On every
 * render it filters the movies, keeping a movie if the search text appears in its title, any of its actors, or its
 * release year. The search ignores upper and lower case.
 * Output: renders the SearchBar followed by the MovieList with only the matching movies, or a "No movies match" message
 * when a search finds nothing.
*/

"use client";

import { useState } from "react";
import SearchBar from "../searchBar";
import { MovieList } from "@/components/movies/movie-list";
import type { Movie } from "@/lib/types";

type SearchableMoviesProps = {
    movies: Movie[];
    isAdmin: boolean;
};

export function SearchableMovies({ movies, isAdmin }: SearchableMoviesProps) {
    const [query, setQuery] = useState("");

    const q = query.trim().toLowerCase();

    const filteredMovies = movies.filter((movie) => {
        return (
            movie.title.toLowerCase().includes(q) ||
            movie.actors.some((actor) => actor.toLowerCase().includes(q)) ||
            movie.release_year.toString().includes(q)
        );
    });

    return (
        <div className="flex flex-col gap-6">
            <SearchBar onSearch={setQuery} />
            {q !== "" && filteredMovies.length === 0 ? (
                <p className="text-muted-foreground">No movies match &quot;{query}&quot;.</p>
            ) : (
                <MovieList movies={filteredMovies} isAdmin={isAdmin} />
            )}
        </div>
    );
}