/**
 * File: components/movies/search-bar.tsx
 * Author: Evgeny Kutepov
 * Date: 2026-12-02
 * Description: The search bar on the Movies page, which lets the user search the
 * catalogue by title, actor, or year. It is used through the SearchableMovies component.
 * Inputs: the text the user types into the search bar, and an onSearch callback from
 * the parent component.
 * Processing: the useState hook stores the search text as the user types. The useEffect
 * hook searches automatically 300 ms after the last keystroke (debouncing), so it does
 * not search on every key. Pressing Enter or clicking the Search button searches
 * straight away.
 * Output: a search input and button; the search text is sent to the parent through
 * onSearch, and the parent does the filtering.
 * Modified by Isaac (2026-12-02): moved from components/searchBar.tsx to match the
 * project's file naming, 2-space indentation, and a named export.
 */

"use client";

import { Search } from "lucide-react";
import { useCallback, useEffect, useState, type KeyboardEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const SEARCH_DELAY_MS = 300;

type SearchBarProps = {
  onSearch: (query: string) => void;
};

export function SearchBar({ onSearch }: SearchBarProps) {
  // -------------------------------------------------------------------------
  // State
  // -------------------------------------------------------------------------
  const [searchInput, setSearchInput] = useState("");

  // -------------------------------------------------------------------------
  // Event handlers
  // -------------------------------------------------------------------------

  /** Send the current text to the parent. */
  const handleSearch = useCallback(() => {
    onSearch(searchInput);
  }, [onSearch, searchInput]);

  /** Enter searches immediately instead of waiting for the delay. */
  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      handleSearch();
    }
  };

  // Search automatically once the user stops typing for SEARCH_DELAY_MS
  useEffect(() => {
    const timerId = setTimeout(handleSearch, SEARCH_DELAY_MS);
    return () => clearTimeout(timerId);
  }, [handleSearch]);

  // -------------------------------------------------------------------------
  // Layout
  // -------------------------------------------------------------------------
  return (
    <div className="flex items-center gap-2">
      <Input
        type="search"
        aria-label="Search movies and TV shows"
        value={searchInput}
        onChange={(event) => setSearchInput(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Search by title, actor, or year..."
        className="max-w-md"
      />
      <Button type="button" onClick={handleSearch}>
        <Search size={16} /> Search
      </Button>
    </div>
  );
}
