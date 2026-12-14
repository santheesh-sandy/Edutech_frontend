import React, { useRef } from "react";
import SearchResultItem from "./SearchResultItem";
import "./SearchDropdown.css";
import { searchService } from "../../services";

export default function SearchDropdown({
  isOpen,
  searchResults = [],
  groupedResults = {},
  isSearching = false,
  searchQuery = "",
  selectedIndex = -1,
  onSelectResult,
  onSuggestionClick,
  variant = "hero", // 'hero' | 'navbar'
}) {
  const dropdownRef = useRef(null);

  // the first answer has not arrived yet: nothing to show, rather than "No results"
  if (!isOpen || !searchQuery.trim() || (isSearching && searchResults.length === 0)) {
    return null;
  }

  const categoryEntries = Object.entries(groupedResults);
  const totalResults = searchResults.length;

  return (
    <div
      ref={dropdownRef}
      className={`search-dropdown-container search-dropdown-${variant}`}
      role="listbox"
      aria-label="Search suggestions"
    >
      {totalResults > 0 ? (
        <div className="search-dropdown-scrollable">
          <div className="search-dropdown-topbar">
            <span className="search-results-count">
              Found <strong>{totalResults}</strong> matching results
            </span>
            <span className="search-keyboard-hint">Press ↑↓ to navigate, ↵ to select</span>
          </div>

          <div className="search-grouped-sections">
            {categoryEntries.map(([categoryName, items]) => {
              return (
                <div key={categoryName} className="search-category-section">
                  <div className="search-category-header">
                    <span className="search-category-title">{categoryName}</span>
                    <span className="search-category-pill">{items.length}</span>
                  </div>

                  <div className="search-category-items">
                    {items.map((item) => {
                      const itemGlobalIndex = searchResults.findIndex((r) => r.id === item.id);
                      return (
                        <SearchResultItem
                          key={item.id}
                          item={item}
                          isSelected={selectedIndex === itemGlobalIndex}
                          onSelect={onSelectResult}
                        />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Empty / No Results State */
        <div className="search-no-results-box">
          <div className="no-results-icon-wrap">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
              <line x1="8" y1="11" x2="14" y2="11" />
            </svg>
          </div>
          <h4 className="no-results-title">No results found for "{searchQuery}"</h4>
          <p className="no-results-desc">
            Try searching for courses, careers, internships, projects, or webinars.
          </p>

          <div className="no-results-suggestions">
            <span className="suggestions-label">Popular Searches:</span>
            <div className="suggestions-chips-row">
              {searchService.quickSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  className="suggestion-chip-btn"
                  onClick={() => onSuggestionClick && onSuggestionClick(s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
