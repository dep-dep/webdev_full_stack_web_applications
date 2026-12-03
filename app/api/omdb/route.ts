/**
 * File: app/api/omdb/route.ts
 * Author: Harderick
 * Date: 2026-12-01
 * Description: A small server-side API that looks up movies and TV shows on OMDb
 * (omdbapi.com) for the "Add a movie or TV show" form, so admins can pick a title from
 * a list instead of typing every detail by hand.
 * Inputs: GET /api/omdb?q=<title text>  -> up to 10 matching titles (search)
 *         GET /api/omdb?id=<IMDb id>    -> one title's full details (after picking one)
 * The OMDb key comes from OMDB_API_KEY in .env.local (and in Vercel's environment
 * variables for the live site) and never reaches the browser.
 * Processing: only signed-in admins may call it (it is used by an admin-only form).
 * Search results are limited to movies and TV series (episodes and games are dropped),
 * and each one is checked against our catalogue so titles already added are flagged.
 * Details are reshaped to match our form: the title, the actor list, the first year
 * (a TV show's "2008–2013" becomes 2008) and the type (movie or tv_show).
 * Output: JSON. Search: { results: [{ imdbId, title, year, mediaType, alreadyAdded }] }.
 * Details: { title, actors, releaseYear, mediaType }. Errors: { error } with a status
 * code; 503 means no OMDb key is set, and the form then just works without suggestions.
 */

import { type NextRequest } from "next/server";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { MediaType } from "@/lib/types";
import { ACTOR_NAME_MAX_LENGTH, ACTORS_MAX_COUNT, TITLE_MAX_LENGTH } from "@/schemas/movie";

const OMDB_URL = "https://www.omdbapi.com/";
const IMDB_ID_PATTERN = /^tt\d{5,10}$/;
const MIN_QUERY_LENGTH = 2;
const MAX_QUERY_LENGTH = 100;

/** One item in the suggestion list. */
export type OmdbSearchResult = {
  imdbId: string;
  title: string;
  year: string; // as OMDb shows it, e.g. "1999" or "2008–2013"
  mediaType: MediaType;
  alreadyAdded: boolean; // true if the same title, year and type is in our catalogue
};

/** The details used to fill in the form after an admin picks a suggestion. */
export type OmdbTitleDetails = {
  title: string;
  actors: string[];
  releaseYear: number | null;
  mediaType: MediaType;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** OMDb calls TV shows "series"; we call them "tv_show". Anything else is not wanted. */
function toMediaType(omdbType: unknown): MediaType | null {
  if (omdbType === "movie") return "movie";
  if (omdbType === "series") return "tv_show";
  return null;
}

/** Calls OMDb with the given parameters and returns its JSON reply. */
async function callOmdb(apiKey: string, params: Record<string, string>) {
  const url = new URL(OMDB_URL);
  url.search = new URLSearchParams({ apikey: apiKey, ...params }).toString();
  const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!response.ok) {
    throw new Error(`OMDb returned HTTP ${response.status}`);
  }
  return response.json();
}

/** The same key the database's unique index uses: title ignoring capitals, year, type. */
function catalogueKey(title: string, year: number, mediaType: MediaType) {
  return `${title.trim().toLowerCase()}|${year}|${mediaType}`;
}

/**
 * Sets alreadyAdded on every search result that is already in our catalogue, so the
 * form can show it as "Already added" instead of letting the admin add it again.
 */
async function markAlreadyAdded(results: OmdbSearchResult[]) {
  const years = [...new Set(results.map((r) => Number.parseInt(r.year, 10)))].filter(
    Number.isInteger,
  );
  if (years.length === 0) return;

  const supabase = await createClient();
  const { data: existing, error } = await supabase
    .from("movies")
    .select("title, release_year, media_type")
    .in("release_year", years);
  if (error) {
    // Not fatal: the save itself still refuses duplicates
    console.error("Could not check OMDb results against the catalogue:", error);
    return;
  }

  const inCatalogue = new Set(
    (existing ?? []).map((row) => catalogueKey(row.title, row.release_year, row.media_type)),
  );
  for (const result of results) {
    const year = Number.parseInt(result.year, 10);
    result.alreadyAdded = inCatalogue.has(catalogueKey(result.title, year, result.mediaType));
  }
}

function errorResponse(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

// ---------------------------------------------------------------------------
// GET /api/omdb
// ---------------------------------------------------------------------------

export async function GET(request: NextRequest) {
  // 1. Only admins use the add form, so only admins may use this API
  const currentUser = await getCurrentUser();
  if (!currentUser) return errorResponse("Please sign in.", 401);
  if (currentUser.role !== "admin") return errorResponse("Admins only.", 403);

  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey) return errorResponse("OMDb is not set up (OMDB_API_KEY is missing).", 503);

  const query = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const imdbId = request.nextUrl.searchParams.get("id")?.trim() ?? "";

  try {
    // 2a. Details for one title
    if (imdbId) {
      if (!IMDB_ID_PATTERN.test(imdbId)) return errorResponse("Invalid IMDb id.", 400);

      const data = await callOmdb(apiKey, { i: imdbId });
      const mediaType = toMediaType(data.Type);
      if (data.Response !== "True" || !mediaType) {
        return errorResponse("That title could not be found on OMDb.", 404);
      }

      const actors = String(data.Actors ?? "")
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name && name !== "N/A" && name.length <= ACTOR_NAME_MAX_LENGTH)
        .slice(0, ACTORS_MAX_COUNT);
      const year = Number.parseInt(String(data.Year), 10);

      const details: OmdbTitleDetails = {
        title: String(data.Title).trim().slice(0, TITLE_MAX_LENGTH),
        actors,
        releaseYear: Number.isInteger(year) ? year : null,
        mediaType,
      };
      return Response.json(details);
    }

    // 2b. Search by title
    if (query.length < MIN_QUERY_LENGTH || query.length > MAX_QUERY_LENGTH) {
      return errorResponse(
        `Search text must be ${MIN_QUERY_LENGTH} to ${MAX_QUERY_LENGTH} characters.`,
        400,
      );
    }

    const data = await callOmdb(apiKey, { s: query });
    if (data.Response !== "True") {
      // "Movie not found!" and "Too many results." both just mean: no suggestions
      if (/api key|limit/i.test(String(data.Error ?? ""))) {
        console.error("OMDb error:", data.Error);
        return errorResponse("OMDb is unavailable right now.", 502);
      }
      return Response.json({ results: [] });
    }

    const results: OmdbSearchResult[] = [];
    for (const item of data.Search ?? []) {
      const mediaType = toMediaType(item.Type);
      if (!mediaType || !IMDB_ID_PATTERN.test(String(item.imdbID))) continue;
      results.push({
        imdbId: item.imdbID,
        title: String(item.Title),
        year: String(item.Year),
        mediaType,
        alreadyAdded: false,
      });
    }

    await markAlreadyAdded(results);
    return Response.json({ results });
  } catch (error) {
    console.error("OMDb request failed:", error);
    return errorResponse("OMDb is unavailable right now.", 502);
  }
}
