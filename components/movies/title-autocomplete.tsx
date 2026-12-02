/**
 * File: components/movies/title-autocomplete.tsx
 * Author: Harderick
 * Date: 2026-12-01
 * Description: The Title box on the "Add a movie or TV show" form. As the admin types,
 * it suggests matching movies and TV shows from OMDb; picking one fills in the rest of
 * the form (type, actors and year) so the admin only has to check it and save.
 * Inputs: the current title text, callbacks for when the text changes and when a
 * suggestion's details have loaded, and the usual input props (id, error state).
 * Processing: typing waits 350 ms after the last key press, then asks /api/omdb for
 * matches; a newer search cancels an older one still in progress. The list can be used
 * with the mouse or the keyboard (Up/Down to move, Enter to pick, Escape to close).
 * Picking a suggestion loads its full details from /api/omdb and hands them to the
 * form. Titles already in our catalogue are greyed out ("Already added") and cannot
 * be picked. If nothing matches, or OMDb is not set up (no OMDB_API_KEY), the box acts
 * like a normal text input, so the admin can keep typing and fill in the form by hand.
 * Output: the title input, a dropdown of suggestions, and a short status line.
 */

"use client";

import { Film, Loader2, Tv } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import type { OmdbSearchResult, OmdbTitleDetails } from "@/app/api/omdb/route";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type TitleAutocompleteProps = {
  id: string;
  value: string;
  onChange: (title: string) => void;
  onPick: (details: OmdbTitleDetails) => void;
  maxLength?: number;
  placeholder?: string;
  invalid?: boolean;
  describedBy?: string;
};

const SEARCH_DELAY_MS = 350;
const MIN_SEARCH_LENGTH = 2;

type Status =
  | { kind: "idle" }
  | { kind: "searching" }
  | { kind: "no-matches" }
  | { kind: "loading-details"; title: string }
  | { kind: "filled"; title: string }
  | { kind: "error"; message: string };

export function TitleAutocomplete({
  id,
  value,
  onChange,
  onPick,
  maxLength,
  placeholder,
  invalid,
  describedBy,
}: TitleAutocompleteProps) {
  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------
  const [results, setResults] = useState<OmdbSearchResult[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [status, setStatus] = useState<Status>({ kind: "idle" });

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestRef = useRef<AbortController | null>(null);
  const omdbUnavailableRef = useRef(false); // no key set: stop asking

  const listboxId = `${id}-suggestions`;
  const statusId = `${id}-status`;

  // Cancel any pending search when the form closes
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      requestRef.current?.abort();
    };
  }, []);

  // -------------------------------------------------------------------------
  // OMDb requests
  // -------------------------------------------------------------------------

  /** Starts a new request, cancelling the previous one. */
  const startRequest = () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    return controller.signal;
  };

  const search = async (text: string) => {
    const signal = startRequest();
    setStatus({ kind: "searching" });
    try {
      const response = await fetch(`/api/omdb?q=${encodeURIComponent(text)}`, { signal });
      if (response.status === 503) {
        omdbUnavailableRef.current = true;
        setStatus({ kind: "idle" });
        return;
      }
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const { results: found } = (await response.json()) as { results: OmdbSearchResult[] };
      setResults(found);
      setActiveIndex(-1);
      setIsOpen(found.length > 0);
      setStatus(found.length > 0 ? { kind: "idle" } : { kind: "no-matches" });
    } catch (error) {
      if (signal.aborted) return; // replaced by a newer search
      console.error("OMDb search failed:", error);
      setIsOpen(false);
      setStatus({ kind: "error", message: "Suggestions are unavailable. You can still type everything in." });
    }
  };

  const pick = async (result: OmdbSearchResult) => {
    // Titles already in the catalogue can't be added a second time
    if (result.alreadyAdded) return;
    setIsOpen(false);
    setResults([]);
    onChange(result.title);

    const signal = startRequest();
    setStatus({ kind: "loading-details", title: result.title });
    try {
      const response = await fetch(`/api/omdb?id=${encodeURIComponent(result.imdbId)}`, { signal });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const details = (await response.json()) as OmdbTitleDetails;
      onPick(details);
      setStatus({ kind: "filled", title: details.title });
    } catch (error) {
      if (signal.aborted) return;
      console.error("OMDb details failed:", error);
      setStatus({
        kind: "error",
        message: "Couldn't load the details. Please fill in the actors and year yourself.",
      });
    }
  };

  // -------------------------------------------------------------------------
  // Event handlers
  // -------------------------------------------------------------------------

  const handleChange = (text: string) => {
    onChange(text);
    if (timerRef.current) clearTimeout(timerRef.current);
    requestRef.current?.abort();

    if (omdbUnavailableRef.current || text.trim().length < MIN_SEARCH_LENGTH) {
      setIsOpen(false);
      setResults([]);
      setStatus({ kind: "idle" });
      return;
    }
    timerRef.current = setTimeout(() => search(text.trim()), SEARCH_DELAY_MS);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" && results.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index + 1) % results.length);
    } else if (event.key === "ArrowUp" && results.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) => (index <= 0 ? results.length - 1 : index - 1));
    } else if (event.key === "Enter" && isOpen && activeIndex >= 0) {
      event.preventDefault(); // pick the suggestion instead of submitting the form
      pick(results[activeIndex]);
    } else if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setIsOpen(false);
    }
  };

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------
  const statusText = (() => {
    switch (status.kind) {
      case "searching":
        return "Searching OMDb...";
      case "no-matches":
        return "No matches on OMDb. Keep typing and fill in the rest yourself.";
      case "loading-details":
        return `Loading details for "${status.title}"...`;
      case "filled":
        return `Filled in from OMDb. Check the details below, then save.`;
      case "error":
        return status.message;
      default:
        return "";
    }
  })();

  return (
    <div className="relative">
      <Input
        id={id}
        name="title"
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={isOpen}
        aria-controls={listboxId}
        aria-activedescendant={
          isOpen && activeIndex >= 0 ? `${listboxId}-${activeIndex}` : undefined
        }
        aria-invalid={invalid ? true : undefined}
        aria-describedby={[describedBy, statusText ? statusId : undefined]
          .filter(Boolean)
          .join(" ") || undefined}
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => results.length > 0 && setIsOpen(true)}
        onBlur={() => setIsOpen(false)}
      />

      {/* Suggestions */}
      {isOpen && (
        <ul
          id={listboxId}
          role="listbox"
          aria-label="Suggestions from OMDb"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {results.map((result, index) => (
            <li
              key={result.imdbId}
              id={`${listboxId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              aria-disabled={result.alreadyAdded || undefined}
              className={cn(
                "flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm",
                result.alreadyAdded
                  ? "cursor-not-allowed opacity-50"
                  : "cursor-pointer hover:bg-accent",
                index === activeIndex && "bg-accent text-accent-foreground",
              )}
              // mousedown (not click) so the input's blur doesn't close the list first
              onMouseDown={(event) => {
                event.preventDefault();
                pick(result);
              }}
              onMouseEnter={() => setActiveIndex(index)}
            >
              {result.mediaType === "tv_show" ? (
                <Tv size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" />
              ) : (
                <Film size={14} className="shrink-0 text-muted-foreground" aria-hidden="true" />
              )}
              <span className="flex-1 truncate">{result.title}</span>
              <span className="shrink-0 text-xs text-muted-foreground">
                {result.year} · {result.mediaType === "tv_show" ? "TV show" : "Movie"}
                {result.alreadyAdded && " · Already added"}
              </span>
            </li>
          ))}
        </ul>
      )}

      {/* Status line (also read out by screen readers) */}
      <p
        id={statusId}
        role="status"
        className={cn(
          "mt-1.5 flex min-h-5 items-center gap-1.5 text-xs text-muted-foreground",
          status.kind === "error" && "text-destructive",
        )}
      >
        {(status.kind === "searching" || status.kind === "loading-details") && (
          <Loader2 size={12} className="animate-spin" aria-hidden="true" />
        )}
        {statusText}
      </p>
    </div>
  );
}
