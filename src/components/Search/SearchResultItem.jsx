import React from "react";
import { ArrowRight, BookOpen, Briefcase, FolderGit2, GraduationCap, Trophy, Video, Building2 } from "lucide-react";

// Icon selector per category
function getCategoryIcon(categoryKey) {
  switch (categoryKey) {
    case "COURSES":
      return <BookOpen size={14} className="result-cat-icon icon-course" />;
    case "CAREERS":
      return <Briefcase size={14} className="result-cat-icon icon-career" />;
    case "PROJECTS":
      return <FolderGit2 size={14} className="result-cat-icon icon-project" />;
    case "INTERNSHIPS":
      return <GraduationCap size={14} className="result-cat-icon icon-internship" />;
    case "HACKATHONS":
      return <Trophy size={14} className="result-cat-icon icon-hackathon" />;
    case "WEBINARS":
      return <Video size={14} className="result-cat-icon icon-webinar" />;
    case "COE":
      return <Building2 size={14} className="result-cat-icon icon-coe" />;
    default:
      return <BookOpen size={14} className="result-cat-icon" />;
  }
}

export default function SearchResultItem({ item, isSelected, onSelect }) {
  return (
    <button
      type="button"
      className={`search-result-item ${isSelected ? "result-item-selected" : ""}`}
      onClick={() => onSelect && onSelect(item)}
      role="option"
      aria-selected={isSelected}
    >
      <div className="result-item-main">
        <div className="result-item-topline">
          {getCategoryIcon(item.categoryKey)}
          <span className="result-item-title">{item.title}</span>
          {item.badge && <span className="result-item-badge">{item.badge}</span>}
        </div>
        {item.description && <p className="result-item-desc">{item.description}</p>}
      </div>

      <div className="result-item-arrow-wrap" aria-hidden="true">
        <ArrowRight size={14} className="result-item-arrow" />
      </div>
    </button>
  );
}
