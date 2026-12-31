// Search box of the first screen. The ids and hero-search-* classes are used by context/SearchContext.jsx.
import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useSearch } from "../../context/SearchContext";
import SearchDropdown from "../Search/SearchDropdown";
import { wantsLessMotion } from "./onScreen";

const HINT = window.matchMedia("(max-width: 768px)").matches ? "What do you want to learn?" : "Tell us what you're looking to learn...";
const EXAMPLES = ["Google Cloud", "Generative AI", "Drone technology"];

// Writes example searches into the empty box, one after another
function useTypedHint(inputRef) {
  useEffect(() => {
    if (wantsLessMotion()) return undefined;
    const input = inputRef.current;
    let ticks = -50; // the plain hint stays for the first 3 seconds
    const timer = setInterval(() => {
      if (document.hidden || input.value) return;
      if (document.activeElement === input) {
        input.placeholder = HINT;
        ticks = -30;
        return;
      }
      ticks += 1;
      if (ticks < 0) return;
      const word = EXAMPLES[Math.floor(ticks / 36) % EXAMPLES.length];
      const at = ticks % 36;
      input.placeholder = `${word.slice(0, at < 27 ? at : Math.max(0, word.length - (at - 27) * 2))}|`;
    }, 65);
    return () => clearInterval(timer);
  }, [inputRef]);
}

export default function HomeSearch({ onNavigate, ...rest }) {
  const {
    searchQuery, setSearchQuery, searchResults, groupedResults, isSearching,
    isDropdownOpen, setIsDropdownOpen, activeSource, setActiveSource, executeResultClick,
  } = useSearch();
  const [selected, setSelected] = useState(-1);
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  useTypedHint(inputRef);

  // a click outside closes the results
  useEffect(() => {
    const close = (e) => {
      if (!boxRef.current?.contains(e.target)) setIsDropdownOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [setIsDropdownOpen]);

  const open = (item) => executeResultClick(item, onNavigate);

  const submit = (e) => {
    e.preventDefault();
    if (searchResults[selected]) return open(searchResults[selected]);
    // results of an earlier word may still be listed while the new ones load
    const results = isSearching ? [] : searchResults;
    if (results.length === 1) return open(results[0]);
    if (results.length > 1) return setIsDropdownOpen(true);
    const words = searchQuery.trim();
    if (!words) return inputRef.current.focus();
    setIsDropdownOpen(false);
    return onNavigate(`/courses?search=${encodeURIComponent(words)}`);
  };

  const keys = (e) => {
    const n = searchResults.length;
    if (e.key === "Escape") {
      setIsDropdownOpen(false);
      inputRef.current.blur();
    } else if (isDropdownOpen && n > 0) {
      if (e.key === "ArrowDown") setSelected((i) => (i + 1) % n);
      else if (e.key === "ArrowUp") setSelected((i) => (i > 0 ? i - 1 : n - 1));
      else if (e.key === "Enter") open(searchResults[selected] || searchResults[0]);
      else return;
      e.preventDefault();
    }
  };

  return (
    <div className="hm-find" id="hero-search-wrapper" ref={boxRef} {...rest}>
      <form className="hero-search-capsule" role="search" onSubmit={submit}>
        <Search className="hm-i" aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          id="hero-search-input"
          placeholder={HINT}
          enterKeyHint="search"
          value={searchQuery}
          onChange={(e) => {
            setSelected(-1);
            setSearchQuery(e.target.value);
          }}
          onFocus={() => {
            setActiveSource("main");
            if (searchQuery.trim()) setIsDropdownOpen(true);
          }}
          onKeyDown={keys}
          aria-label="Search courses, careers and opportunities"
          autoComplete="off"
        />
        <button type="submit" className="hm-btn">Search</button>
      </form>
      <SearchDropdown
        isOpen={isDropdownOpen && activeSource !== "navbar"}
        searchResults={searchResults}
        groupedResults={groupedResults}
        isSearching={isSearching}
        searchQuery={searchQuery}
        selectedIndex={selected}
        onSelectResult={open}
        onSuggestionClick={(words) => {
          setSearchQuery(words);
          inputRef.current.focus();
        }}
        variant="hero"
      />
    </div>
  );
}
