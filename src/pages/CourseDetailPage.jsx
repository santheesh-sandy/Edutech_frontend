import React, { useRef } from "react";
import WhenVisible from "../components/common/WhenVisible";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Award,
  ShieldCheck,
  Layers,
  CheckCircle2,
  Zap,
} from "lucide-react";
import PricingCard from "../components/PricingCard";
import CourseHeroLanding from "../components/CourseHeroLanding";
import CourseDetailFlow from "../components/CourseDetailFlow/CourseDetailFlow";
import { useService } from "../hooks/useService";
import { courseService } from "../services";
import { useCoupon } from "../hooks/useCoupon";
import "./CourseDetailPage.css";

const FEE_PAYMENT_URL = "/fee-payment";

// Google-certified and job-role courses (/courses/<slug>). CourseRoute loads the course and gives it to this page.
export default function CourseDetailPage({ course, onNavigate }) {
  const { hero, program } = course;
  const coupon = useCoupon(course.price);

  const navigateTo = (path) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.location.assign(path);
    }
  };

  // "Sign Up to Continue": sign up / log in, then Registration & payment (QR) with this course picked
  const handleLoginRedirect = () => {
    try {
      sessionStorage.setItem("lms-regn", program.name);
    } catch {
      /* storage blocked */
    }
    navigateTo(FEE_PAYMENT_URL);
  };

  // the moving strip above the modules: the four chips three times over, for a seamless loop on wide screens
  const featureChips = [
    { Icon: CheckCircle2, iconClass: "icon-blue", chipClass: "chip-modules", title: `${program.modules.length} Structured Modules`, subtitle: "Step-by-step roadmap" },
    { Icon: Zap, iconClass: "icon-emerald", chipClass: "chip-labs", title: "100% Practical Labs", subtitle: "Real cloud console" },
    { Icon: Award, iconClass: "icon-purple", chipClass: "chip-cert", title: "Verifiable Certificate", subtitle: "Career recognition" },
    { Icon: Layers, iconClass: "icon-amber", chipClass: "chip-capstone", title: "Capstone Included", subtitle: "Real-world project" },
  ];

  return (
    <div className="course-landing-page">
      {/* 1. Breadcrumb Bar */}
      <div className="course-landing-breadcrumb-bar">
        <div className="course-landing-container">
          <div className="breadcrumb-nav-wrapper">
            <button
              type="button"
              className="breadcrumb-back-btn"
              onClick={() => navigateTo("/google-courses")}
              aria-label="Back to all courses"
            >
              <ArrowLeft size={16} />
              <span>Back to All Courses</span>
            </button>

            <nav aria-label="Breadcrumb" className="breadcrumb-trail">
              <span
                className="breadcrumb-link"
                onClick={() => navigateTo("/")}
                role="button"
                tabIndex={0}
              >
                Home
              </span>
              <span className="breadcrumb-divider">/</span>
              <span
                className="breadcrumb-link"
                onClick={() => navigateTo("/courses")}
                role="button"
                tabIndex={0}
              >
                Courses
              </span>
              <span className="breadcrumb-divider">/</span>
              <span className="breadcrumb-current-page" aria-current="page">
                {program.name}
              </span>
            </nav>
          </div>
        </div>
      </div>

      {/* 2. Full-Width Course Landing Hero Section (Two-Column Desktop: Left Info + Right Image with Stats) */}
      <CourseHeroLanding
        courseData={hero}
        onSignUp={handleLoginRedirect}
        onPreviewCurriculum={() => {
          const el = document.getElementById("curriculum-section");
          if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }}
      />

      {/* 3. Main Page Layout (Curriculum Modules & Sticky Pricing Card) */}
      <div className="course-landing-main-section">
        <div className="course-landing-container">
          <div className="course-landing-grid page-layout">
            {/* LEFT COLUMN: Main Program Content & Learning Paths */}
            <main className="course-landing-left-col main-content">
              {/* Programs & Learning Paths Section */}
              <div className="programs-curriculum-section" id="curriculum-section">
                  <div className="program-detail-dedicated-container">
                    {/* Top Detail Navigation Header */}
                    <div className="program-detail-header-bar">
                      <div className="program-detail-pills-row">
                        <span
                          className="module-badge-pill"
                          style={{
                            color: program.color,
                            backgroundColor: program.bgTint,
                            borderColor: program.color + "33",
                          }}
                        >
                          {program.badgeCode}
                        </span>
                        <span className="module-category-pill">
                          {program.category}
                        </span>
                        <span className="program-total-modules-pill">
                          {program.modules.length} Modules
                        </span>
                      </div>
                    </div>

                    {/* Continuous Infinite Feature Chips Marquee Strip Above Modules */}
                    <div className="spotlight-highlights-marquee-wrapper modules-top-marquee" aria-label="Program Highlights">
                      <div className="spotlight-highlights-marquee-track">
                        {[...featureChips, ...featureChips, ...featureChips].map((chip, idx) => (
                          <div key={idx} className={`spotlight-feature-chip ${chip.chipClass}`}>
                            <div className={`feature-chip-icon-box ${chip.iconClass}`}>
                              <chip.Icon size={15} />
                            </div>
                            <div className="feature-chip-text-col">
                              <span className="feature-chip-title">{chip.title}</span>
                              <span className="feature-chip-subtitle">{chip.subtitle}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Modules */}
                    <div className="dedicated-modules-grid">
                      {program.modules.map((mod) => (
                        <div
                          key={mod.number}
                          className={`dedicated-module-card ${mod.isCapstone ? "capstone-card" : ""}`}
                          style={{
                            "--card-theme-color": program.color,
                          }}
                        >
                          {/* Left Number Pillar */}
                          <div
                            className="dedicated-module-pillar"
                            style={{
                              backgroundColor: program.bgTint,
                              borderColor: `${program.color}25`,
                            }}
                          >
                            <span className="module-pillar-label" style={{ color: program.color }}>
                              MODULE
                            </span>
                            <span className="module-pillar-num" style={{ color: program.color }}>
                              {mod.number}
                            </span>
                          </div>

                          {/* Right Content */}
                          <div className="dedicated-module-content">
                            <div className="dedicated-module-header">
                              <h3 className="dedicated-module-title">
                                {mod.title}
                              </h3>

                              {mod.isCapstone ? (
                                <span className="module-capstone-tag">
                                  <Award size={13} />
                                  Capstone Project &amp; Assessment
                                </span>
                              ) : (
                                <span className="module-hands-on-tag">
                                  <CheckCircle2 size={13} className="tag-check-icon" />
                                  Hands-on Labs &amp; Exercises
                                </span>
                              )}
                            </div>

                            <p className="dedicated-module-desc">{mod.description}</p>

                            {/* Topic Chips */}
                            {mod.topics && (
                              <div className="module-topic-pills-row">
                                {mod.topics.map((t, idx) => (
                                  <span key={idx} className="module-topic-pill">
                                    {t}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
              </div>
            </main>

            {/* RIGHT COLUMN: Sticky Pricing & Enrollment Sidebar */}
            <aside className="course-landing-right-col pricing-sidebar">
              <PricingCard
                {...coupon}
                isFree={course.price === 0}
                originalPrice={course.originalPrice}
                onEnrollNow={handleLoginRedirect}
                enrollment={course.enrollment}
              />
            </aside>
          </div>
        </div>
      </div>

      {/* Skills, outcomes, projects, career flow, roles, hiring */}
      <CourseDetailFlow
        courseData={course}
        onEnrollClick={() => navigateTo("/apply")}
        onCourseNavigate={(path) => navigateTo(path)}
      />

      {/* 3. Explore Other Tracks Horizontal Strip (Job Role Tracks or Google Certified Tracks) */}
      <WhenVisible key={course.slug}>
        <RelatedTracks course={course} navigateTo={navigateTo} />
      </WhenVisible>
    </div>
  );
}

function RelatedTracks({ course, navigateTo }) {
  const isJobRoleTrack = course.courseType === "jobRole";
  const tracks = useService(courseService.getCourses, course.courseType);
  const tracksScrollRef = useRef(null);
  const scrollTracks = (direction) => {
    tracksScrollRef.current?.scrollBy({ left: direction === "left" ? -340 : 340, behavior: "smooth" });
  };

  return (
    <section className="explore-other-tracks-section">
      <div className="course-landing-container">
        <div className="explore-tracks-header">
          <h2 className="explore-tracks-title">
            {isJobRoleTrack ? (
              <>
                Explore Other <span className="highlight-blue">Job Role Based Tracks</span>
              </>
            ) : (
              <>
                Explore Other <span className="highlight-blue">Google–Certified Tracks</span>
              </>
            )}
          </h2>
          <button
            type="button"
            className="explore-tracks-view-all"
            onClick={() => navigateTo("/courses")}
            aria-label={`View all ${tracks.length} ${isJobRoleTrack ? "job role" : "Google"} tracks`}
          >
            <span>View All {tracks.length} Tracks</span>
            <ArrowRight size={15} className="view-all-arrow" />
          </button>
        </div>

        <div className="explore-tracks-carousel-container">
          {/* Left Nav Button */}
          <button
            type="button"
            className="explore-tracks-nav-btn prev-btn"
            onClick={() => scrollTracks("left")}
            aria-label="Previous track"
          >
            <ChevronLeft size={18} />
          </button>

          {/* Scrollable Tracks Cards List */}
          <div className="explore-tracks-strip" ref={tracksScrollRef}>
            {tracks.map((track) => {
              const isCurrent = track.slug === course.slug;

              return (
                <div
                  key={track.slug}
                  className={`explore-track-card ${isCurrent ? "active-track-card" : ""}`}
                  onClick={() => navigateTo(track.path)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigateTo(track.path);
                    }
                  }}
                >
                  {/* Card Media Header Thumbnail Banner with Overlay & Badges */}
                  <div className="explore-track-thumb-wrapper">
                    <img
                      src={track.image}
                      alt={track.title}
                      className="explore-track-thumb-img"
                      decoding="async"
                      width="320"
                      height="160"
                      onError={(e) => {
                        e.target.src = "/assets/courses/gcp-gce.jpg";
                      }}
                    />
                    <div className="explore-track-thumb-overlay" />

                    {/* Overlaid Category & Status Badges */}
                    <div className="explore-track-thumb-top">
                      <span className="explore-track-category-pill">{track.trackLabel}</span>
                      {isCurrent ? (
                        <span className="explore-track-active-pill">CURRENT</span>
                      ) : (
                        <span className="explore-track-duration-pill">{track.duration}</span>
                      )}
                    </div>
                  </div>

                  {/* Card Content Info Body */}
                  <div className="explore-track-info-content">
                    <div className="explore-track-meta-row">
                      <span className="explore-track-verified-chip">
                        <ShieldCheck size={12} aria-hidden="true" />
                        <span>{isJobRoleTrack ? "Job Role Aligned" : "Google Certified"}</span>
                      </span>
                      <span className="explore-track-level-chip">{track.level}</span>
                    </div>

                    <h4 className="explore-track-heading" title={track.title}>
                      {track.title}
                    </h4>

                    {/* Footer Link / Action Button */}
                    <div className="explore-track-footer">
                      <span className="explore-track-cta-link">
                        {isCurrent ? "Viewing Track" : "Explore Track"}
                      </span>
                      <div className="explore-track-action-circle" aria-hidden="true">
                        <ArrowRight size={14} className="explore-track-arrow-icon" />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Nav Button */}
          <button
            type="button"
            className="explore-tracks-nav-btn next-btn"
            onClick={() => scrollTracks("right")}
            aria-label="Next track"
          >
            <ChevronRight size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
