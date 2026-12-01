/**
 * File: components/movies/movie-card.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: Displays one movie from the catalogue as a card.
 * Inputs: the movie to show, whether the current user is an admin, and callbacks for
 * the Edit button and for when the movie has been deleted.
 * Processing: shows a Movie or TV show tag, the title, the release year ("First aired"
 * for TV shows), and each actor as a small badge.
 * Admins also get Edit and Delete buttons; viewers only see the movie's details. The
 * database blocks non-admins from changing movies too, so hiding the buttons is for a
 * cleaner interface, not the only line of defence.
 * Output: a card with the movie's title, year and actors, plus admin controls if allowed.
 * Modified by Harderick (2026-12-01): added a Movie / TV show tag (TV shows say "First aired"
 * instead of "Released"), and every card reserves space for a two-line title and two
 * rows of actor badges so cards look identical whether they share a row with a taller
 * card or are shown on their own.
 */

import { Film, Pencil, Tv } from "lucide-react";

import { DeleteMovieButton } from "@/components/movies/delete-movie-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Movie } from "@/lib/types";

type MovieCardProps = {
  movie: Movie;
  isAdmin: boolean;
  onEdit: () => void;
  onDeleted: (message: string) => void;
};

export function MovieCard({ movie, isAdmin, onEdit, onDeleted }: MovieCardProps) {
  const isTvShow = movie.media_type === "tv_show";

  // Every card reserves room for a two-line title (min-h-[2lh]) and two rows of actor
  // badges, so cards look the same whether they share a row with a taller card or
  // stand alone (e.g. when only TV shows are listed). Longer content still grows.

  return (
    <Card className="flex w-full flex-col">
      {/* Title and year */}
      <CardHeader className="pb-3">
        <Badge variant="outline" className="mb-1 self-start gap-1 font-normal">
          {isTvShow ? <Tv size={12} aria-hidden="true" /> : <Film size={12} aria-hidden="true" />}
          {isTvShow ? "TV show" : "Movie"}
        </Badge>
        <CardTitle className="min-h-[2lh] text-lg leading-snug">{movie.title}</CardTitle>
        <CardDescription>
          {isTvShow ? "First aired" : "Released"} {movie.release_year}
        </CardDescription>
      </CardHeader>

      {/* Actors */}
      <CardContent className="flex-1">
        <p className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Starring
        </p>
        <ul
          className="flex min-h-[3.125rem] flex-wrap content-start gap-1.5"
          aria-label={`Actors in ${movie.title}`}
        >
          {movie.actors.map((actorName) => (
            <li key={actorName}>
              <Badge variant="secondary" className="font-normal">
                {actorName}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>

      {/* Admin controls */}
      {isAdmin && (
        <CardFooter className="flex items-start justify-between gap-2 border-t pt-4">
          <Button size="sm" variant="outline" onClick={onEdit}>
            <Pencil size={16} /> Edit
          </Button>
          <DeleteMovieButton
            movieId={movie.id}
            movieTitle={movie.title}
            onDeleted={onDeleted}
          />
        </CardFooter>
      )}
    </Card>
  );
}
