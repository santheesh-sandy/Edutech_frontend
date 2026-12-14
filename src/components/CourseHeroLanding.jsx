import React, { useState } from "react";
import {
  Clock,
  Award,
  CheckCircle2,
  ShieldCheck,
  Cloud,
  Bot,
  Sparkles,
  BarChart3,
  Layers,
  Star,
  Play,
  Share2,
  Check,
} from "lucide-react";
import "./CourseHeroLanding.css";

// Dynamic icon resolver for info items
const ICON_MAP = {
  Clock,
  Cloud,
  CheckCircle2,
  Award,
  Layers,
  Bot,
  Sparkles,
  ShieldCheck,
  BarChart3,
};

/**
 * Reusable Course Landing / Hero Section
 * Two-column desktop layout (Left: Course Info, Right: Course Image + Dark Stats Overlay)
 */
export default function CourseHeroLanding({
  courseData,
  onSignUp,
  onPreviewCurriculum,
}) {
  const [copied, setCopied] = useState(false);

  if (!courseData) return null;

  const {
    title,
    titleParts,
    badges = [],
    description,
    infoItems = [],
    image,
    stats = { rating: "4.8", students: "12K+", placement: "95%" },
  } = courseData;

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: title || "InGage EduTech Program",
          text: description || "Explore Google-certified tracks on InGage EduTech",
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }
    } catch {
      // User cancelled or clipboard fallback
    }
  };

  const handleScrollToCurriculum = () => {
    if (onPreviewCurriculum) {
      onPreviewCurriculum();
    } else {
      const curriculumSection = document.querySelector(".programs-curriculum-section");
      if (curriculumSection) {
        curriculumSection.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <section className="course-hero-landing-section" aria-label="Course Hero">
      <div className="course-hero-landing-container">
        <div className="course-hero-two-col-grid">
          {/* ============================================================
              LEFT COLUMN: Course Information, Badges, Info Row & CTAs
              ============================================================ */}
          <div className="course-hero-left-content">
            {/* Top Badges Row */}
            {badges.length > 0 && (
              <div className="hero-badge-pill-row">
                {badges.map((badge, idx) => (
                  <span
                    key={idx}
                    className={`hero-badge-pill ${idx === 0 ? "badge-level" : idx === 1 ? "badge-category" : "badge-featured"}`}
                  >
                    {badge}
                  </span>
                ))}
              </div>
            )}

            {/* Prominent Course Title */}
            <h1 className="hero-landing-course-title">
              {titleParts ? (
                <>
                  <span className="title-lead">{titleParts.primary} </span>
                  <span className="title-accent">{titleParts.accent}</span>
                </>
              ) : (
                title
              )}
            </h1>

            {/* Short Course Description */}
            <p className="hero-landing-course-desc">{description}</p>

            {/* Horizontal Information Row */}
            {infoItems.length > 0 && (
              <div className="hero-info-pills-row">
                {infoItems.map((item, idx) => {
                  const IconComp = ICON_MAP[item.icon] || CheckCircle2;
                  return (
                    <div key={idx} className="hero-info-pill-item">
                      <IconComp size={16} className="hero-info-pill-icon" />
                      <span>{item.label}</span>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Primary & Secondary Action Buttons */}
            <div className="hero-action-buttons-group">
              <button
                type="button"
                className="btn-hero-primary-signup"
                onClick={onSignUp}
                id="hero-signup-cta-btn"
              >
                <span>Sign Up to Continue</span>
              </button>

              <button
                type="button"
                className="btn-hero-secondary-preview"
                onClick={handleScrollToCurriculum}
                id="hero-preview-curriculum-btn"
              >
                <Play size={16} className="play-icon-fill" />
                <span>Preview Curriculum</span>
              </button>

              <button
                type="button"
                className={`btn-hero-share-action ${copied ? "copied" : ""}`}
                onClick={handleShare}
                title={copied ? "Link Copied!" : "Share Course"}
                aria-label="Share this course"
              >
                {copied ? <Check size={18} /> : <Share2 size={18} />}
                {copied && <span className="share-tooltip">Copied!</span>}
              </button>
            </div>
          </div>

          {/* ============================================================
              RIGHT COLUMN: Course Image & Dynamic Stats Overlay
              ============================================================ */}
          <div className="course-hero-right-media">
            <div className="hero-image-display-frame">
              <img
                src={image}
                alt={title || "Course Preview"}
                className="hero-display-img"
                loading="eager"
                onError={(e) => {
                  e.target.src = "/assets/courses/gcp-gce.jpg";
                }}
              />

              {/* Bottom Dark Gradient Statistics Overlay */}
              <div className="hero-image-stats-overlay">
                <div className="hero-stat-box">
                  <div className="hero-stat-top-line">
                    <span className="hero-stat-value">{stats.rating}</span>
                    <Star size={14} className="hero-star-icon" />
                  </div>
                  <span className="hero-stat-label">Rating</span>
                </div>

                <div className="hero-stat-divider" aria-hidden="true" />

                <div className="hero-stat-box">
                  <span className="hero-stat-value">{stats.students}</span>
                  <span className="hero-stat-label">Students</span>
                </div>

                <div className="hero-stat-divider" aria-hidden="true" />

                <div className="hero-stat-box">
                  <span className="hero-stat-value">{stats.placement}</span>
                  <span className="hero-stat-label">Placement</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
