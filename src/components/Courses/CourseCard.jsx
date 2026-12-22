import React from "react";
import { Clock, Award, ArrowRight, TrendingUp } from "lucide-react";
import "./CourseCard.css";

export default function CourseCard({ course, onSelectCourse }) {
  const { title, programTitle, domainLabel, courseDays, image, isHighDemand, originalPrice, price } = course;
  const resolvedTitle = programTitle || title;

  return (
    <article className="course-catalog-card google-template-card-root">
      {/* Top Media Thumbnail with Co-Brand & Status Badges */}
      <div className="course-card-media-box">
        <img
          src={image}
          alt={resolvedTitle}
          className="course-card-img"
          decoding="async"
          width="480"
          height="270"
        />
        <div className="course-card-overlay" />

        {/* Top-Left: Google | inGage Co-Branded Badge */}
        <div className="course-card-brand-badge">
          <span className="card-brand-google">
            <span className="g-blue">G</span>
            <span className="g-red">o</span>
            <span className="g-yellow">o</span>
            <span className="g-blue">g</span>
            <span className="g-green">l</span>
            <span className="g-red">e</span>
          </span>
          <span className="card-brand-divider">|</span>
          <span className="card-brand-ingage">
            in<span className="ingage-green">Gage</span>
          </span>
        </div>

        {/* Top-Right Badges */}
        <div className="course-card-top-right-badges">
          {!isHighDemand ? (
            <div className="card-complimentary-row">
              <span className="card-badge-pill badge-complimentary">
                COMPLIMENTARY
              </span>
              <div className="card-badge-seal" title="Complimentary Certificate Track">
                <Award size={15} />
              </div>
            </div>
          ) : (
            <div className="card-cert-badges-col">
              <span className="card-badge-pill badge-google-cert">
                GOOGLE CERTIFICATION
              </span>
              <span className="card-badge-pill badge-high-demand">
                <TrendingUp size={11} style={{ display: "inline", marginRight: "3px" }} /> HIGH DEMAND
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Card Content & Pricing Section */}
      <div className="course-card-content-area">
        <div className="course-card-split-row">
          {/* Left: Title & Partner/Domain Subtitle */}
          <div className="course-card-meta-left">
            <h3 className="course-card-heading">{resolvedTitle}</h3>
            <p className="course-card-partner-sub">
              Google &amp; InGage EduTech • {domainLabel}
            </p>
          </div>

          {/* Right: Duration & Pricing */}
          <div className="course-card-meta-right">
            <div className="course-card-duration-chip">
              <Clock size={14} className="duration-clock-icon" />
              <span>{courseDays}</span>
            </div>
            <div className="course-card-price-cluster">
              <span className="price-offer">{price === 0 ? "Free" : `₹${price}`}</span>
              {originalPrice > price && (
                <span className="price-original">₹{originalPrice}</span>
              )}
            </div>
          </div>
        </div>

        {/* View Course Action Button */}
        <div className="course-card-action-row">
          <button
            type="button"
            className="btn-view-course"
            onClick={(e) => {
              e.stopPropagation();
              if (onSelectCourse) onSelectCourse(course);
            }}
          >
            <span>View Course</span>
            <ArrowRight size={15} className="view-course-arrow" />
          </button>
        </div>
      </div>
    </article>
  );
}
