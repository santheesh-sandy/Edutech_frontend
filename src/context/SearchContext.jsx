// InGage EduTech - Shared Search Context
// Provides synchronized search query, results, dropdown visibility, and smooth scroll navigation

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { searchService } from "../services";

const SearchContext = createContext(null);
const CATEGORY_ORDER = ["COURSES", "CAREERS", "PROJECTS", "INTERNSHIPS", "HACKATHONS", "WEBINARS", "COE"];

export function SearchProvider({ children }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [activeSource, setActiveSource] = useState(null); // 'navbar' | 'main' | null

  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Ask the backend shortly after the visitor stops typing; a newer query cancels the one before it
  useEffect(() => {
    const query = searchQuery.trim();
    if (!query) {
      setSearchResults([]);
      setIsSearching(false);
      return undefined;
    }
    setIsSearching(true);
    const controller = new AbortController();
    const timer = setTimeout(() => {
      searchService
        .search(query, controller.signal)
        .then(setSearchResults)
        .catch(() => {
          if (!controller.signal.aborted) setSearchResults([]);
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsSearching(false);
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  // { "Courses": [...], "Careers": [...] }
  const groupedResults = useMemo(() => {
    const groups = {};
    const ordered = [...searchResults].sort((a, b) => CATEGORY_ORDER.indexOf(a.categoryKey) - CATEGORY_ORDER.indexOf(b.categoryKey));
    for (const item of ordered) (groups[item.category] ||= []).push(item);
    return groups;
  }, [searchResults]);

  // Open dropdown when user types text
  useEffect(() => {
    if (searchQuery.trim().length > 0) {
      setIsDropdownOpen(true);
    } else {
      setIsDropdownOpen(false);
    }
  }, [searchQuery]);

  // Smoothly scroll and center the main Hero search bar in viewport
  const triggerScrollToMainSearch = useCallback(({ focus = true, onNavigate, currentPath = "/" } = {}) => {
    const focusAndHighlight = () => {
      const mainInput = document.getElementById("hero-search-input");
      const mainCapsule = mainInput?.closest(".hero-search-capsule") || document.getElementById("hero-search-wrapper");

      if (mainInput && mainCapsule) {
        // Calculate offset to center the search bar accounting for the fixed navbar
        const rect = mainCapsule.getBoundingClientRect();
        const navbarHeight = 74;
        const windowHeight = window.innerHeight;
        const targetY = window.scrollY + rect.top - (windowHeight / 2) + (rect.height / 2) + (navbarHeight / 3);

        window.scrollTo({
          top: Math.max(0, targetY),
          behavior: "smooth",
        });

        if (focus) {
          setTimeout(() => {
            mainInput.focus();
            mainCapsule.classList.remove("hero-search-capsule-highlighted");
            void mainCapsule.offsetWidth; // force reflow
            mainCapsule.classList.add("hero-search-capsule-highlighted");
            setTimeout(() => {
              mainCapsule.classList.remove("hero-search-capsule-highlighted");
            }, 2400);
          }, 350);
        }
      }
    };

    if (currentPath === "/") {
      focusAndHighlight();
    } else {
      if (onNavigate) {
        onNavigate("/#hero-search-input");
      } else {
        window.location.href = "/#hero-search-input";
      }
      setTimeout(focusAndHighlight, 280);
      setTimeout(focusAndHighlight, 600);
    }
  }, []);

  // Execute clicking a search result
  const executeResultClick = useCallback((item, onNavigate) => {
    setIsDropdownOpen(false);
    if (!item) return;

    if (onNavigate) {
      onNavigate(item.path);
    } else {
      window.location.href = item.path;
    }
  }, []);

  const value = useMemo(
    () => ({
      searchQuery,
      setSearchQuery,
      searchResults,
      groupedResults,
      isSearching,
      isDropdownOpen,
      setIsDropdownOpen,
      activeSource,
      setActiveSource,
      triggerScrollToMainSearch,
      executeResultClick,
    }),
    [
      searchQuery,
      searchResults,
      groupedResults,
      isSearching,
      isDropdownOpen,
      activeSource,
      triggerScrollToMainSearch,
      executeResultClick,
    ]
  );

  return <SearchContext.Provider value={value}>{children}</SearchContext.Provider>;
}

export function useSearch() {
  const ctx = useContext(SearchContext);
  if (!ctx) {
    throw new Error("useSearch must be used within a SearchProvider");
  }
  return ctx;
}
