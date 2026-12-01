/**
 * File: components/movies/delete-movie-button.tsx
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The Delete button on a movie card, with a confirmation step so a movie
 * is never deleted by a single accidental click.
 * Inputs: the movie's id and title, a click on Delete, then a click on "Yes, delete"
 * or "Cancel", and a callback to report the result.
 * Processing: the first click swaps the button for a confirmation prompt. Confirming
 * calls the deleteMovie server action inside a transition (useTransition), which keeps
 * the page responsive and gives a pending flag while the request runs.
 * Output: a "Deleting..." state, then onDeleted(message) on success, or an inline
 * error message if the delete failed.
 */

"use client";

import { Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { deleteMovie } from "@/app/movies/actions";
import { Button } from "@/components/ui/button";

type DeleteMovieButtonProps = {
  movieId: string;
  movieTitle: string;
  onDeleted: (message: string) => void;
};

export function DeleteMovieButton({
  movieId,
  movieTitle,
  onDeleted,
}: DeleteMovieButtonProps) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDeleting, startDeleting] = useTransition();

  // Run the delete on the server and report back
  const handleConfirmDelete = () => {
    startDeleting(async () => {
      const result = await deleteMovie(movieId);
      if (result.status === "success") {
        onDeleted(result.message ?? "Deleted.");
      } else {
        setErrorMessage(result.message ?? "Could not delete this movie.");
        setIsConfirming(false);
      }
    });
  };

  // Step 1: plain Delete button
  if (!isConfirming) {
    return (
      <div className="flex flex-col items-end gap-1">
        <Button
          size="sm"
          variant="ghost"
          className="text-destructive hover:text-destructive"
          onClick={() => {
            setErrorMessage(null);
            setIsConfirming(true);
          }}
        >
          <Trash2 size={16} /> Delete
        </Button>
        {errorMessage && (
          <p role="alert" className="text-xs text-destructive">
            {errorMessage}
          </p>
        )}
      </div>
    );
  }

  // Step 2: confirm or cancel
  return (
    <div className="flex flex-wrap items-center justify-end gap-2" role="alert">
      <span className="text-sm">Delete &ldquo;{movieTitle}&rdquo;?</span>
      <Button
        size="sm"
        variant="destructive"
        disabled={isDeleting}
        onClick={handleConfirmDelete}
      >
        {isDeleting ? "Deleting..." : "Yes, delete"}
      </Button>
      <Button
        size="sm"
        variant="outline"
        disabled={isDeleting}
        onClick={() => setIsConfirming(false)}
      >
        Cancel
      </Button>
    </div>
  );
}
