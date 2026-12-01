/**
 * File: lib/types.ts
 * Author: Isaac
 * Date: 2026-12-01
 * Description: Shared TypeScript types for the IMR movie portal, used by every page,
 * component and server action that works with movie or user data.
 * Inputs: none at runtime; these types describe the rows stored in the Supabase
 * "movies" and "profiles" tables.
 * Processing: TypeScript checks at build time that the data we read from and write to
 * the database has the right shape, so mistakes such as a misspelled field or a year
 * stored as text are caught before the app runs.
 * Output: the Movie, MovieInput, UserRole and Profile types, which other files import.
 */

// ---------------------------------------------------------------------------
// Movies
// ---------------------------------------------------------------------------

/** One row of the "movies" table, as returned by Supabase. */
export type Movie = {
  id: string; // uuid primary key
  title: string;
  actors: string[]; // at least one actor name
  release_year: number; // whole number, 1888 to current year + 5
  created_at: string; // ISO timestamp set by the database
  created_by: string | null; // uuid of the admin who added the movie
};

/** The fields a user types into the add/edit form, before the database adds id and timestamps. */
export type MovieInput = Pick<Movie, "title" | "actors" | "release_year">;

// ---------------------------------------------------------------------------
// Users and roles
// ---------------------------------------------------------------------------

/** Admins can add, edit and delete movies. Viewers can only browse them. */
export type UserRole = "admin" | "viewer";

/** One row of the "profiles" table, linked one-to-one with a Supabase auth user. */
export type Profile = {
  id: string; // same uuid as auth.users.id
  email: string | null; // copied from auth.users when the profile is created
  role: UserRole;
  created_at: string; // ISO timestamp set by the database
};
