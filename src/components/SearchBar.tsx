import { useState, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

interface SearchBarProps {
  onResults: (results: any) => void;
  placeholder?: string;
}

export function SearchBar({ onResults, placeholder = "Search recipes..." }: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const searchResults = useQuery(
    api.functions.queries.searchRecipes,
    debouncedQuery.trim() 
      ? { 
          query: debouncedQuery, 
          paginationOpts: { numItems: 20, cursor: null }
        }
      : "skip"
  );

  useEffect(() => {
    if (searchResults) {
      onResults(searchResults.page);
    }
  }, [searchResults, onResults]);

  return (
    <div className="relative">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={placeholder}
        className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-shadow"
      />
      {query && (
        <button
          onClick={() => setQuery("")}
          className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
        >
          ✕
        </button>
      )}
    </div>
  );
}
