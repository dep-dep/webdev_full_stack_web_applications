/* component: Search and Filter
 * Author: Evgeny Kutepov
 * Date: 2026-12-02
 * Description: This component lets the user search for movies by movie name, actor, or year. It is used on the Movies page
 * through the SearchableMovies component.
 * Inputs: the user input in the search bar for movie name, actor, or year, and an onSearch callback from the parent component.
 * Processing: The component uses the useState hook to manage the state of the search input. It uses the useEffect hook to
 * search as the user types, waiting 300 ms after the last keystroke (debouncing) so it does not search on every key.
 * Pressing Enter or clicking the Search button searches straight away.
 * Output: renders a search bar and sends the search text to the parent through onSearch. The parent does the filtering.
*/

"use client";

import { useState, useEffect, useCallback } from "react";
import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const SearchBar = ({ onSearch }: { onSearch: (query: string) => void }) => {
    const [searchInput, setSearchInput] = useState("");

    const handleSearch = useCallback(() => {
        onSearch(searchInput);
    }, [onSearch, searchInput]);

    const handleKeyPress = (event: React.KeyboardEvent<HTMLInputElement>) => {
        if (event.key === "Enter") {
            handleSearch();
        }
    }

    useEffect(() => {
        const timer = setTimeout(() => {
            handleSearch();
        }, 300); // Debounce search by 300ms

        return () => clearTimeout(timer);
    }, [handleSearch]);

    return (
        <div className="flex items-center gap-2">
            <Input
                type="search"
                aria-label="Search movies"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                onKeyDown={handleKeyPress}
                placeholder="Search by movie name, actor, or year..."
                className="max-w-md"
            />
            <Button type="button" onClick={handleSearch}>
                <Search size={16} /> Search
            </Button>
        </div>
    );
}

export default SearchBar;