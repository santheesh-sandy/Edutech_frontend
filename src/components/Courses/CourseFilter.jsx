import React from "react";
import { useService } from "../../hooks/useService";
import { homeService } from "../../services";
import "./CourseFilter.css";

export default function CourseFilter({ activeCategory, onSelectCategory, counts = {} }) {
  const { courseFilters } = useService(homeService.getContent);

  // Only show categories that have available courses
  const availableCategories = courseFilters.filter((cat) => {
    if (cat.id === "ALL") return true;
    const count = counts[cat.id];
    return count !== undefined && count > 0;
  });

  return (
    <div className="course-filter-bar-wrap" role="tablist" aria-label="Course Categories">
      <div className="course-filter-track">
        {availableCategories.map((cat) => {
          const isActive = activeCategory === cat.id;
          const count = counts[cat.id] || (cat.id === "ALL" ? counts.total : 0);

          return (
            <button
              key={cat.id}
              role="tab"
              aria-selected={isActive}
              className={`course-filter-tab ${isActive ? "filter-tab-active" : ""}`}
              onClick={() => onSelectCategory(cat.id)}
            >
              <span className="tab-label-text">{cat.label}</span>
              {count !== undefined && (
                <span className="tab-count-pill">{count}</span>
              )}
              {isActive && <span className="tab-active-indicator" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}
