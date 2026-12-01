/**
 * File: app/movies/actions.ts
 * Author: Isaac
 * Date: 2026-12-01
 * Description: Server actions that add, edit and delete movies in the Supabase database.
 * They run only on the server and are called by the movie form and the delete button.
 * Inputs: form data from the movie form (title, one "actors" entry per actor, release
 * year, and the movie id when editing) or a movie id for deletion.
 * Processing: every action first checks that the user is signed in and is an admin,
 * because server actions can be called directly and must not rely on hidden buttons.
 * Input is validated with the same Zod schema as the form, duplicate movies (same title and
 * year) are rejected, the database is updated, and the page is refreshed. Database
 * errors are turned into plain-English messages instead of crashing the page.
 * Output: a MovieFormState ({ status, message, fieldErrors }) that the form displays.
 */

"use server";

import { refresh } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MovieInput } from "@/lib/types";
import { validateMovie, type MovieFormState } from "@/schemas/movie";

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Returns an error state if the user may not change movies, or null if they may. */
async function checkAdminAccess(): Promise<MovieFormState | null> {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return {
      status: "error",
      message: "Your session has expired. Please sign in again.",
    };
  }
  if (currentUser.role !== "admin") {
    return {
      status: "error",
      message: "Only admins can add, edit or delete movies.",
    };
  }
  return null;
}

/** Reads the movie form's fields out of the submitted FormData. */
function readMovieForm(formData: FormData) {
  return {
    title: String(formData.get("title") ?? ""),
    actors: formData.getAll("actors").map((value) => String(value)),
    releaseYear: String(formData.get("releaseYear") ?? ""),
  };
}

/** Turns a Supabase/Postgres error into a message that makes sense to a user. */
function describeDatabaseError(error: { code?: string; message: string }): string {
  switch (error.code) {
    case "42501": // insufficient_privilege: blocked by Row Level Security
      return "You don't have permission to change movies.";
    case "23514": // check_violation: our trigger's messages are already user-friendly
      return error.message;
    case "23502": // not_null_violation
      return "Please fill in every field.";
    default:
      console.error("Unexpected database error:", error);
      return "Something went wrong while saving. Please try again.";
  }
}

/**
 * True if another movie already has the same title (ignoring capital letters) and year.
 * When editing, the movie being edited is ignored so it doesn't count as its own duplicate.
 */
async function isDuplicateMovie(movie: MovieInput, ignoreMovieId?: string) {
  const supabase = await createClient();
  const { data: sameYearMovies } = await supabase
    .from("movies")
    .select("id, title")
    .eq("release_year", movie.release_year);

  return (sameYearMovies ?? []).some(
    (existing) =>
      existing.id !== ignoreMovieId &&
      existing.title.toLowerCase() === movie.title.toLowerCase(),
  );
}

// ---------------------------------------------------------------------------
// addMovie
// ---------------------------------------------------------------------------

export async function addMovie(
  _previousState: MovieFormState,
  formData: FormData,
): Promise<MovieFormState> {
  // 1. Permission check
  const accessError = await checkAdminAccess();
  if (accessError) return accessError;

  // 2. Validation
  const validation = validateMovie(readMovieForm(formData));
  if (!validation.ok) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: validation.errors,
    };
  }
  const movie = validation.data;

  if (await isDuplicateMovie(movie)) {
    return {
      status: "error",
      fieldErrors: {
        title: `"${movie.title}" (${movie.release_year}) is already in the catalogue.`,
      },
    };
  }

  // 3. Save
  const supabase = await createClient();
  const { error } = await supabase.from("movies").insert(movie);
  if (error) {
    return { status: "error", message: describeDatabaseError(error) };
  }

  // 4. Show the new movie in the list
  refresh();
  return { status: "success", message: `Added "${movie.title}".` };
}

// ---------------------------------------------------------------------------
// updateMovie
// ---------------------------------------------------------------------------

export async function updateMovie(
  _previousState: MovieFormState,
  formData: FormData,
): Promise<MovieFormState> {
  // 1. Permission check
  const accessError = await checkAdminAccess();
  if (accessError) return accessError;

  const movieId = String(formData.get("id") ?? "");
  if (!UUID_PATTERN.test(movieId)) {
    return { status: "error", message: "This movie could not be found." };
  }

  // 2. Validation
  const validation = validateMovie(readMovieForm(formData));
  if (!validation.ok) {
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      fieldErrors: validation.errors,
    };
  }
  const movie = validation.data;

  if (await isDuplicateMovie(movie, movieId)) {
    return {
      status: "error",
      fieldErrors: {
        title: `"${movie.title}" (${movie.release_year}) is already in the catalogue.`,
      },
    };
  }

  // 3. Save. ".select()" returns the changed rows, so an empty result means the movie
  // was deleted by someone else (or RLS blocked the change) rather than updated.
  const supabase = await createClient();
  const { data: updatedRows, error } = await supabase
    .from("movies")
    .update(movie)
    .eq("id", movieId)
    .select("id");
  if (error) {
    return { status: "error", message: describeDatabaseError(error) };
  }
  if (!updatedRows || updatedRows.length === 0) {
    refresh();
    return {
      status: "error",
      message: "This movie no longer exists. It may have been deleted.",
    };
  }

  // 4. Show the changes in the list
  refresh();
  return { status: "success", message: `Saved changes to "${movie.title}".` };
}

// ---------------------------------------------------------------------------
// deleteMovie
// ---------------------------------------------------------------------------

export async function deleteMovie(movieId: string): Promise<MovieFormState> {
  // 1. Permission check
  const accessError = await checkAdminAccess();
  if (accessError) return accessError;

  if (!UUID_PATTERN.test(movieId)) {
    return { status: "error", message: "This movie could not be found." };
  }

  // 2. Delete, returning the deleted row so we know it actually happened
  const supabase = await createClient();
  const { data: deletedRows, error } = await supabase
    .from("movies")
    .delete()
    .eq("id", movieId)
    .select("title");
  if (error) {
    return { status: "error", message: describeDatabaseError(error) };
  }

  // 3. Remove it from the list (also tidies up if it was already gone)
  refresh();
  if (!deletedRows || deletedRows.length === 0) {
    return { status: "error", message: "This movie was already deleted." };
  }
  return { status: "success", message: `Deleted "${deletedRows[0].title}".` };
}
