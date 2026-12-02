/**
 * File: app/movies/actions.ts
 * Author: Isaac
 * Date: 2026-12-01
 * Description: Server actions that add, edit and delete movies in the Supabase database.
 * They run only on the server and are called by the movie form and the delete button.
 * Inputs: form data from the movie form (title, one "actors" entry per actor, release
 * year, type (movie or tv_show), and the movie id when editing) or a movie id for deletion.
 * Processing: every action first checks that the user is signed in and is an admin,
 * because server actions can be called directly and must not rely on hidden buttons.
 * Input is validated with the same Zod schema as the form, duplicate movies (same title and
 * year) are rejected, the database is updated, and the page is refreshed. Database
 * errors are turned into plain-English messages instead of crashing the page.
 * Output: a MovieFormState ({ status, message, fieldErrors }) that the form displays.
 * Modified by Harderick (2026-12-01): the form's mediaType is now read and saved, the duplicate
 * check only compares entries of the same type, and if the database's unique index
 * refuses a save (error 23505, e.g. two admins adding the same title at once) the form
 * shows the same "already in the catalogue" message under Title.
 */

"use server";

import { refresh } from "next/cache";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MediaType, MovieInput } from "@/lib/types";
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
    mediaType: String(formData.get("mediaType") ?? "") as MediaType,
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
 * True if another entry of the same type already has the same title (ignoring capital
 * letters) and year, so a movie and a TV show may share a name.
 * When editing, the movie being edited is ignored so it doesn't count as its own duplicate.
 */
async function isDuplicateMovie(movie: MovieInput, ignoreMovieId?: string) {
  const supabase = await createClient();
  const { data: sameYearMovies } = await supabase
    .from("movies")
    .select("id, title")
    .eq("release_year", movie.release_year)
    .eq("media_type", movie.media_type);

  return (sameYearMovies ?? []).some(
    (existing) =>
      existing.id !== ignoreMovieId &&
      existing.title.toLowerCase() === movie.title.toLowerCase(),
  );
}

/** The error shown under the Title field when the movie or TV show already exists. */
function duplicateMovieState(movie: MovieInput): MovieFormState {
  const typeLabel = movie.media_type === "tv_show" ? "TV show" : "movie";
  return {
    status: "error",
    fieldErrors: {
      title: `The ${typeLabel} "${movie.title}" (${movie.release_year}) is already in the catalogue.`,
    },
  };
}

/** Postgres error code for a unique_violation (the movies_unique_title_year_type index). */
const UNIQUE_VIOLATION = "23505";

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
    return duplicateMovieState(movie);
  }

  // 3. Save. The database's unique index also refuses duplicates, which catches two
  // admins adding the same title at the same moment.
  const supabase = await createClient();
  const { error } = await supabase.from("movies").insert(movie);
  if (error?.code === UNIQUE_VIOLATION) {
    return duplicateMovieState(movie);
  }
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
    return duplicateMovieState(movie);
  }

  // 3. Save. ".select()" returns the changed rows, so an empty result means the movie
  // was deleted by someone else (or RLS blocked the change) rather than updated.
  const supabase = await createClient();
  const { data: updatedRows, error } = await supabase
    .from("movies")
    .update(movie)
    .eq("id", movieId)
    .select("id");
  if (error?.code === UNIQUE_VIOLATION) {
    return duplicateMovieState(movie);
  }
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
