/*
 * File: scripts/omdb-seed.mjs
 * Author: Harderick
 * Date: 2026-12-01
 * Description: Builds a larger catalogue by looking up real movie and TV show details
 * on the OMDb API (omdbapi.com) and writing them to supabase/seed-omdb.sql.
 * Inputs: OMDB_API_KEY in .env.local or .env (free key from https://www.omdbapi.com/apikey.aspx),
 * the MOVIES and TV_SHOWS lists below, and optionally extra entries on the command line:
 * "Title|Year" for a movie or "Title|Year|tv" for a TV show.
 * Run with: npm run seed:omdb   (or: npm run seed:omdb -- "Heat|1995" "Dexter|2006|tv")
 * Processing: each title is looked up by name, year and type, then its title, actor list
 * and first year are taken from the reply. Titles OMDb cannot find, or that have no
 * actors listed, are skipped with a warning.
 * Output: supabase/seed-omdb.sql, which is run in the Supabase SQL Editor AFTER
 * supabase/schema.sql. Like seed.sql it skips movies that already exist, so it is
 * safe to run more than once.
 */

import { writeFile } from "node:fs/promises";

const OUTPUT_FILE = new URL("../supabase/seed-omdb.sql", import.meta.url);

// Movies to look up. The year makes sure OMDb picks the right film (remakes exist).
const MOVIES = [
  ["The Wizard of Oz", 1939],
  ["Citizen Kane", 1941],
  ["Singin' in the Rain", 1952],
  ["Rear Window", 1954],
  ["Vertigo", 1958],
  ["Psycho", 1960],
  ["Lawrence of Arabia", 1962],
  ["The Good, the Bad and the Ugly", 1966],
  ["2001: A Space Odyssey", 1968],
  ["Jaws", 1975],
  ["Rocky", 1976],
  ["Star Wars", 1977],
  ["Alien", 1979],
  ["Raiders of the Lost Ark", 1981],
  ["E.T. the Extra-Terrestrial", 1982],
  ["Blade Runner", 1982],
  ["The Terminator", 1984],
  ["Die Hard", 1988],
  ["Goodfellas", 1990],
  ["The Silence of the Lambs", 1991],
  ["Terminator 2: Judgment Day", 1991],
  ["Schindler's List", 1993],
  ["The Lion King", 1994],
  ["Heat", 1995],
  ["Se7en", 1995],
  ["Fargo", 1996],
  ["Titanic", 1997],
  ["Saving Private Ryan", 1998],
  ["Fight Club", 1999],
  ["Gladiator", 2000],
  ["Memento", 2000],
  ["The Lord of the Rings: The Fellowship of the Ring", 2001],
  ["Finding Nemo", 2003],
  ["Kill Bill: Vol. 1", 2003],
  ["The Departed", 2006],
  ["No Country for Old Men", 2007],
  ["WALL·E", 2008],
  ["Up", 2009],
  ["Toy Story 3", 2010],
  ["The Social Network", 2010],
  ["Django Unchained", 2012],
  ["Gravity", 2013],
  ["Interstellar", 2014],
  ["Mad Max: Fury Road", 2015],
  ["Arrival", 2016],
  ["Get Out", 2017],
  ["Spider-Man: Into the Spider-Verse", 2018],
  ["Joker", 2019],
  ["Dune", 2021],
  ["Top Gun: Maverick", 2022],
  ["Oppenheimer", 2023],
];

// TV shows to look up. The year is the year the show first aired.
const TV_SHOWS = [
  ["The Twilight Zone", 1959],
  ["Star Trek", 1966],
  ["Cheers", 1982],
  ["The Simpsons", 1989],
  ["Seinfeld", 1989],
  ["Twin Peaks", 1990],
  ["Friends", 1994],
  ["The X-Files", 1993],
  ["The Sopranos", 1999],
  ["The West Wing", 1999],
  ["The Office", 2005],
  ["Lost", 2004],
  ["Avatar: The Last Airbender", 2005],
  ["Mad Men", 2007],
  ["Breaking Bad", 2008],
  ["Parks and Recreation", 2009],
  ["Sherlock", 2010],
  ["Game of Thrones", 2011],
  ["Black Mirror", 2011],
  ["True Detective", 2014],
  ["Fargo", 2014],
  ["Better Call Saul", 2015],
  ["Stranger Things", 2016],
  ["The Crown", 2016],
  ["Succession", 2018],
  ["The Mandalorian", 2019],
  ["Ted Lasso", 2020],
  ["Squid Game", 2021],
  ["The Bear", 2022],
  ["The Last of Us", 2023],
];

/** Reads extra "Title|Year" or "Title|Year|tv" entries given on the command line. */
function readExtraTitles(args) {
  return args.map((arg) => {
    const [title, year, kind] = arg.split("|").map((part) => part?.trim());
    if (!title || !/^\d{4}$/.test(year ?? "") || (kind && kind !== "tv")) {
      throw new Error(`Expected "Title|Year" or "Title|Year|tv", got "${arg}".`);
    }
    return [title, Number(year), kind === "tv" ? "tv_show" : "movie"];
  });
}

/** Looks up one movie or TV show on OMDb. Returns null when it is not found. */
async function fetchTitle(apiKey, title, year, mediaType) {
  const url = new URL("https://www.omdbapi.com/");
  url.search = new URLSearchParams({
    apikey: apiKey,
    t: title,
    y: String(year),
    type: mediaType === "tv_show" ? "series" : "movie",
  });

  const response = await fetch(url);
  if (response.status === 401) throw new Error("OMDb rejected the API key (check OMDB_API_KEY).");
  if (!response.ok) throw new Error(`OMDb returned HTTP ${response.status} for "${title}".`);

  const data = await response.json();
  if (data.Response !== "True") {
    // A bad key or daily limit is fatal; a missing movie is not.
    if (/api key|limit/i.test(data.Error ?? "")) throw new Error(`OMDb: ${data.Error}`);
    return null;
  }

  const actors = (data.Actors ?? "")
    .split(",")
    .map((name) => name.trim())
    .filter((name) => name && name !== "N/A");
  // TV shows have a range such as "2008–2013"; parseInt keeps the first year.
  const releaseYear = Number.parseInt(data.Year, 10);

  if (actors.length === 0 || !Number.isInteger(releaseYear)) return null;
  return { title: data.Title.trim().slice(0, 200), actors, releaseYear, mediaType };
}

/** Escapes a value as a SQL string literal. */
function sqlText(value) {
  return `'${value.replaceAll("'", "''")}'`;
}

/** Builds the SQL file contents, using the same "skip if it exists" insert as seed.sql. */
function buildSql(movies) {
  const titleWidth = Math.max(...movies.map((m) => sqlText(m.title).length)) + 1;
  const rows = movies
    .map((m) => {
      const title = `${sqlText(m.title)},`.padEnd(titleWidth + 1);
      const actors = `array[${m.actors.map(sqlText).join(", ")}],`;
      return `    (${title} ${actors} ${m.releaseYear}, ${sqlText(m.mediaType)})`;
    })
    .join(",\n");

  return `/*
 * File: supabase/seed-omdb.sql
 * Generated by scripts/omdb-seed.mjs on ${new Date().toISOString().slice(0, 10)} from the OMDb API.
 * Do not edit by hand: change the MOVIES list in the script and run it again.
 * Inputs: run in the Supabase SQL Editor AFTER supabase/schema.sql.
 * Processing: each title is inserted only if one with the same title, release year and
 * type is not already there, so running this file twice does not create duplicates.
 * Output: up to ${movies.length} new rows in public.movies (movies and TV shows).
 */

insert into public.movies (title, actors, release_year, media_type)
select seed.title, seed.actors, seed.release_year, seed.media_type
from (
  values
${rows}
) as seed (title, actors, release_year, media_type)
where not exists (
  select 1
  from public.movies existing
  where lower(existing.title) = lower(seed.title)
    and existing.release_year = seed.release_year
    and existing.media_type = seed.media_type
);
`;
}

async function main() {
  const apiKey = process.env.OMDB_API_KEY;
  if (!apiKey) {
    console.error("Missing OMDB_API_KEY. Add it to .env.local (get a free key at https://www.omdbapi.com/apikey.aspx).");
    process.exit(1);
  }

  const wanted = [
    ...MOVIES.map(([title, year]) => [title, year, "movie"]),
    ...TV_SHOWS.map(([title, year]) => [title, year, "tv_show"]),
    ...readExtraTitles(process.argv.slice(2)),
  ];
  const found = [];
  const seen = new Set();

  for (const [title, year, mediaType] of wanted) {
    const label = mediaType === "tv_show" ? "TV show" : "movie";
    const movie = await fetchTitle(apiKey, title, year, mediaType);
    if (!movie) {
      console.warn(`  skipped: ${title} (${year}, ${label}) - not found on OMDb or has no actors`);
      continue;
    }
    const key = `${movie.title.toLowerCase()}|${movie.releaseYear}|${movie.mediaType}`;
    if (seen.has(key)) continue;
    seen.add(key);
    found.push(movie);
    console.log(`  found:   ${movie.title} (${movie.releaseYear}, ${label}) - ${movie.actors.join(", ")}`);
  }

  if (found.length === 0) {
    console.error("No movies found, so no file was written.");
    process.exit(1);
  }

  found.sort((a, b) => a.releaseYear - b.releaseYear || a.title.localeCompare(b.title));
  await writeFile(OUTPUT_FILE, buildSql(found), "utf8");
  console.log(`\nWrote ${found.length} titles to supabase/seed-omdb.sql. Run it in the Supabase SQL Editor.`);
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
