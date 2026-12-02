/**
 * File: schemas/movie.ts
 * Author: Isaac
 * Date: 2026-12-01
 * Description: The Zod schema that defines what a valid movie is, shared by the
 * add/edit form (in the browser) and the server actions (on the server), so both
 * always apply exactly the same rules.
 * Inputs: the raw values typed into the movie form: a title, a list of actor names,
 * the type (movie or tv_show), and a release year (still a string, exactly as typed).
 * Processing: movieSchema.safeParse() trims the title and each actor name, removes
 * blank and duplicate actors (ignoring capital letters), checks the type is either
 * "movie" or "tv_show", and checks that the release year is a whole 4-digit number
 * between 1888 (the first film) and five years from now.
 * validateMovie() then turns Zod's list of issues into one message per form field.
 * Output: either { ok: true, data } with clean values ready to save, or
 * { ok: false, errors } with one message per invalid field. The database applies the
 * same rules again as a final safety net (see supabase/schema.sql).
 * Modified by Harderick (2026-12-01): added the mediaType field (movie or tv_show)
 * to the schema and validateMovie() output for TV show support.
 */

import { z } from "zod";

import type { MovieInput } from "@/lib/types";

// ---------------------------------------------------------------------------
// Limits (kept in sync with the CHECK constraints and trigger in schema.sql)
// ---------------------------------------------------------------------------

export const TITLE_MAX_LENGTH = 200;
export const ACTOR_NAME_MAX_LENGTH = 100;
export const ACTORS_MAX_COUNT = 50;
export const FIRST_FILM_YEAR = 1888;

/** The latest release year we accept: five years from now, for announced movies. */
export function getLatestAllowedYear(): number {
  return new Date().getFullYear() + 5;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Trims every actor name, drops blank entries, and removes duplicates while
 * ignoring capital letters ("tom hanks" and "Tom Hanks" count as the same person).
 * The first spelling and the original order are kept.
 */
export function cleanActorList(actorNames: string[]): string[] {
  const seenNames = new Set<string>();
  const cleanedNames: string[] = [];

  for (const rawName of actorNames) {
    const name = rawName.trim();
    const comparisonKey = name.toLowerCase();
    if (name === "" || seenNames.has(comparisonKey)) {
      continue;
    }
    seenNames.add(comparisonKey);
    cleanedNames.push(name);
  }

  return cleanedNames;
}

// ---------------------------------------------------------------------------
// The schema
// ---------------------------------------------------------------------------

export const movieSchema = z.object({
  // Title: required, at most TITLE_MAX_LENGTH characters
  title: z
    .string()
    .trim()
    .min(1, { error: "Title is required." })
    .max(TITLE_MAX_LENGTH, {
      error: `Title must be ${TITLE_MAX_LENGTH} characters or fewer.`,
    }),

  // Actors: clean the list first, then check what is left
  actors: z
    .array(z.string())
    .transform(cleanActorList)
    .pipe(
      z
        .array(
          z.string().max(ACTOR_NAME_MAX_LENGTH, {
            error: `Each actor name must be ${ACTOR_NAME_MAX_LENGTH} characters or fewer.`,
          }),
        )
        .min(1, { error: "Add at least one actor." })
        .max(ACTORS_MAX_COUNT, {
          error: `A movie can list at most ${ACTORS_MAX_COUNT} actors.`,
        }),
    ),

  // Type: a movie or a TV show (the form's radio buttons send one of these values)
  mediaType: z.enum(["movie", "tv_show"], {
    error: "Choose whether this is a movie or a TV show.",
  }),

  // Release year: typed as text, so check it is a 4-digit number before converting.
  // The pattern rejects text ("abc"), decimals ("20.5"), negatives and "1e3".
  releaseYear: z
    .string()
    .trim()
    .min(1, { error: "Release year is required." })
    .regex(/^\d{4}$/, { error: "Release year must be a 4-digit year, like 1999." })
    .transform(Number)
    .refine(
      (year) => year >= FIRST_FILM_YEAR && year <= getLatestAllowedYear(),
      {
        error: () =>
          `Release year must be between ${FIRST_FILM_YEAR} and ${getLatestAllowedYear()}.`,
      },
    ),
});

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** The form's values exactly as the user typed them (the schema's input). */
export type MovieFormValues = z.input<typeof movieSchema>;

/** One error message per form field that failed validation. */
export type MovieFieldErrors = Partial<Record<keyof MovieFormValues, string>>;

export type MovieValidationResult =
  | { ok: true; data: MovieInput }
  | { ok: false; errors: MovieFieldErrors };

/** What a server action sends back to the movie form after a save attempt. */
export type MovieFormState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: MovieFieldErrors;
};

// ---------------------------------------------------------------------------
// validateMovie
// ---------------------------------------------------------------------------

/**
 * Runs the schema and reshapes the result for the form: the first message for each
 * field, or the clean values with the year renamed to match the database column.
 */
export function validateMovie(values: MovieFormValues): MovieValidationResult {
  const result = movieSchema.safeParse(values);

  if (!result.success) {
    const errors: MovieFieldErrors = {};
    for (const issue of result.error.issues) {
      const field = issue.path[0] as keyof MovieFormValues;
      if (!errors[field]) {
        errors[field] = issue.message;
      }
    }
    return { ok: false, errors };
  }

  return {
    ok: true,
    data: {
      title: result.data.title,
      actors: result.data.actors,
      release_year: result.data.releaseYear,
      media_type: result.data.mediaType,
    },
  };
}
