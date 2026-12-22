import React, { useRef } from "react";
import WhenVisible from "../components/common/WhenVisible";
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Award,
  Layers,
  CheckCircle2,
  Sparkles,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { useService } from "../hooks/useService";
import { courseService } from "../services";
import { useCoupon } from "../hooks/useCoupon";
import CourseHeroLanding from "../components/CourseHeroLanding";
import CourseDetailFlow from "../components/CourseDetailFlow/CourseDetailFlow";
import PricingCard from "../components/PricingCard";
import { PORTAL_LOGIN_URL } from "../config/site";
import "./CourseDetailPage.css";
import "./ProjectBasedCourseDetailPage.css";

const DEFAULT_IMAGE = "/assets/coe/coe-flagship-hero.jpg"; // a course without a picture

// The portal's courses on the public website (/courses/project-based/<slug>): price, length, modules and projects are the portal's.
// CourseRoute loads the course and gives it to this page.
export default function ProjectBasedCourseDetailPage({ course, onNavigate }) {
  const { hiringCompanies, projectBased } = useService(courseService.getContent);
  const coupon = useCoupon(course.price);

  const navigateTo = (path) => {
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.location.assign(path);
    }
  };

  const handleScrollToCurriculum = () => {
    const el = document.getElementById("curriculum-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  // Hero Data for CourseHeroLanding
  const heroData = {
    badges: [
      course.level?.toUpperCase() || "INTERMEDIATE",
      projectBased.category,
      course.comingSoon ? "COMING SOON" : "FEATURED",
    ],
    title: `${course.title} Program`,
    titleParts: {
      primary: course.title,
      accent: "Program",
    },
    category: projectBased.category,
    level: course.level,
    duration: course.duration,
    description: course.description,
    infoItems: [
      { icon: "Clock", label: course.duration },
      { icon: "Layers", label: course.skills?.[0] || "Hands-on Labs" },
      ...(course.projects.length ? [{ icon: "CheckCircle2", label: `${course.projects.length} Projects` }] : []),
      { icon: "Award", label: projectBased.certificateType },
    ],
    image: course.image || DEFAULT_IMAGE,
    stats: {
      rating: "4.8",
      students: "12K+",
      placement: "95%",
    },
    themeColor: "#15428f",
  };

  // Data for the shared sections under the modules (CourseDetailFlow)
  const courseFlowData = {
    skills: course.skills,
    responsibilitiesSection: {
      heading: "Key Responsibilities & Outcomes",
      subtitle: `What you will practice and deliver as a working ${course.title} practitioner:`,
      items: course.outcomes,
    },
    projects: course.projects.map((project) => ({ ...project, type: "Portfolio Project" })),
    careerOpportunities: {
      heading: "Target Career Opportunities",
      subtitle: `Explore high-demand career pathways and engineering positions aligned with ${course.title} competencies.`,
      roles: course.careerRoles,
    },
    hiringCompanies: {
      heading: "Companies Hiring for Related Skills",
      subtitle: `Explore top global organizations and industry leaders actively recruiting for ${course.title} skillsets.`,
      companies: hiringCompanies.companies,
    },
  };

  // Price card heading: the title over two lines
  const titleWords = course.title.split(" ");
  const half = Math.ceil(titleWords.length / 2);
  const enrollment = {
    eyebrow: projectBased.category,
    titleLine1: titleWords.slice(0, half).join(" "),
    titleLine2: titleWords.slice(half).join(" "),
    duration: course.duration,
  };

  // 4 Feature Chips for Marquee
  const spotlightChips = [
    {
      icon: <CheckCircle2 size={15} />,
      iconClass: "icon-blue",
      chipClass: "chip-modules",
      title: `${course.modules.length} Structured Modules`,
      subtitle: "Step-by-step roadmap",
    },
    {
      icon: <Zap size={15} />,
      iconClass: "icon-emerald",
      chipClass: "chip-labs",
      title: "100% Practical Labs",
      subtitle: "Industry toolchains",
    },
    {
      icon: <Award size={15} />,
      iconClass: "icon-purple",
      chipClass: "chip-cert",
      title: "Verifiable Certificate",
      subtitle: "Career recognition",
    },
    {
      icon: <Layers size={15} />,
      iconClass: "icon-amber",
      chipClass: "chip-capstone",
      title: "Capstone Included",
      subtitle: "Real-world project",
    },
  ];

  return (
    <div className="course-landing-page pbl-detail-page">
      {/* =====================================================================
          1. BREADCRUMB NAVIGATION BAR
          ===================================================================== */}
      <div className="course-landing-breadcrumb-bar">
        <div className="course-landing-container">
          <div className="breadcrumb-nav-wrapper">
            <button
              type="button"
              className="breadcrumb-back-btn"
              onClick={() => navigateTo("/courses")}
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
              <span
                className="breadcrumb-link"
                onClick={() => navigateTo("/courses")}
                role="button"
                tabIndex={0}
              >
                Project-Based Learning
              </span>
              <span className="breadcrumb-divider">/</span>
              <span className="breadcrumb-current-page" aria-current="page">
                {course.title}
              </span>
            </nav>
          </div>
        </div>
      </div>

      {/* =====================================================================
          2. COURSE HERO / LANDING SECTION (MATCHING GOOGLE & JOB READY FLOW)
          ===================================================================== */}
      <CourseHeroLanding
        courseData={heroData}
        onSignUp={() => navigateTo(PORTAL_LOGIN_URL)}
        onPreviewCurriculum={handleScrollToCurriculum}
      />

      {/* =====================================================================
          3. MAIN 2-COLUMN SECTION (LEFT CURRICULUM + RIGHT STICKY PRICING)
          ===================================================================== */}
      <div className="course-landing-main-section">
        <div className="course-landing-container">
          <div className="course-landing-grid page-layout">
            {/* LEFT COLUMN: Main Program Content & Learning Modules */}
            <main className="course-landing-left-col main-content">
              <div className="programs-curriculum-section" id="curriculum-section">
                <div className="program-detail-dedicated-container">
                  
                  {/* Top Header Bar */}
                  <div className="program-detail-header-bar">
                    <div className="program-detail-pills-row">
                      <span
                        className="module-badge-pill"
                        style={{
                          color: "#15428f",
                          backgroundColor: "rgba(21, 66, 143, 0.08)",
                          borderColor: "rgba(21, 66, 143, 0.25)",
                        }}
                      >
                        {course.title.slice(0, 4).trim().toUpperCase()}
                      </span>
                      <span className="module-category-pill">
                        {projectBased.category}
                      </span>
                      <span className="program-total-modules-pill">
                        {course.modules.length} Modules
                      </span>
                    </div>
                  </div>

                  {/* Continuous Infinite Feature Chips Marquee Strip */}
                  <div className="spotlight-highlights-marquee-wrapper modules-top-marquee" aria-label="Program Highlights">
                    <div className="spotlight-highlights-marquee-track">
                      {[...spotlightChips, ...spotlightChips, ...spotlightChips].map((chip, idx) => (
                        <div key={idx} className={`spotlight-feature-chip ${chip.chipClass}`}>
                          <div className={`feature-chip-icon-box ${chip.iconClass}`}>
                            {chip.icon}
                          </div>
                          <div className="feature-chip-text-col">
                            <span className="feature-chip-title">{chip.title}</span>
                            <span className="feature-chip-subtitle">{chip.subtitle}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Dedicated Course-Specific Modules List */}
                  <div className="dedicated-modules-grid">
                    {course.modules.map((mod, mIdx) => {
                      const isLast = mIdx === course.modules.length - 1;
                      return (
                        <div
                          key={mIdx}
                          className={`dedicated-module-card ${isLast ? "capstone-card" : ""}`}
                          style={{
                            "--card-theme-color": "#15428f",
                          }}
                        >
                          {/* Left Number Pillar */}
                          <div
                            className="dedicated-module-pillar"
                            style={{
                              backgroundColor: "rgba(21, 66, 143, 0.08)",
                              borderColor: "rgba(21, 66, 143, 0.25)",
                            }}
                          >
                            <span className="module-pillar-label" style={{ color: "#15428f" }}>
                              MODULE
                            </span>
                            <span className="module-pillar-num" style={{ color: "#15428f" }}>
                              {mod.number}
                            </span>
                          </div>

                          {/* Right Content */}
                          <div className="dedicated-module-content">
                            <div className="dedicated-module-header">
                              <h3 className="dedicated-module-title">
                                {mod.title}
                              </h3>

                              {isLast ? (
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

                            {mod.description && <p className="dedicated-module-desc">{mod.description}</p>}

                            {/* Topic Chips */}
                            {mod.topics?.length > 0 && (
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
                      );
                    })}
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
                comingSoon={course.comingSoon}
                onEnrollNow={() => navigateTo(PORTAL_LOGIN_URL)}
                enrollment={enrollment}
              />
            </aside>
          </div>
        </div>
      </div>

      {/* =====================================================================
          4. INFORMATIVE COURSE DETAIL CONTENT FLOW (SHARED 6-STAGE ENGINE)
          (Skills, Outcomes, Projects, Career Flow, Roles, Hiring)
          ===================================================================== */}
      <CourseDetailFlow
        courseData={courseFlowData}
        onEnrollClick={() => navigateTo("/apply")}
        onCourseNavigate={(path) => navigateTo(path)}
      />

      {/* =====================================================================
          5. EXPLORE OTHER PROJECT-BASED TRACKS HORIZONTAL STRIP
          ===================================================================== */}
      <WhenVisible key={course.slug}>
        <RelatedTracks course={course} navigateTo={navigateTo} />
      </WhenVisible>
    </div>
  );
}

function RelatedTracks({ course, navigateTo }) {
  const tracks = useService(courseService.getCourses, "portal");
  const tracksScrollRef = useRef(null);
  const scrollTracks = (direction) => {
    tracksScrollRef.current?.scrollBy({ left: direction === "left" ? -340 : 340, behavior: "smooth" });
  };

  return (
    <section className="explore-other-tracks-section">
      <div className="course-landing-container">
        <div className="explore-tracks-header">
          <h2 className="explore-tracks-title">
            Explore Other <span className="highlight-blue">Project-Based Learning Tracks</span>
          </h2>
          <button
            type="button"
            className="explore-tracks-view-all"
            onClick={() => navigateTo("/courses")}
            aria-label={`View all ${tracks.length} project-based courses`}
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

          {/* Scrollable Tracks Cards Strip */}
          <div className="explore-tracks-strip" ref={tracksScrollRef}>
            {tracks.map((track) => {
              const isCurrent = track.slug === course.slug;
              const cleanDuration = track.duration;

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
                  {/* Card Thumbnail Box */}
                  <div className="explore-track-thumb-wrapper">
                    <img
                      src={track.image || DEFAULT_IMAGE}
                      alt={track.title}
                      className="explore-track-thumb-img"
                      decoding="async"
                      width="320"
                      height="160"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_IMAGE;
                      }}
                    />
                    <div className="explore-track-thumb-overlay" />
                    <div className="explore-track-thumb-top">
                      <span className="explore-track-category-pill">
                        <Sparkles size={11} className="track-sparkle-icon" />
                        <span>Hands-On Project</span>
                      </span>
                      {isCurrent ? (
                        <span className="explore-track-active-pill">CURRENT</span>
                      ) : (
                        <span className="explore-track-duration-pill">
                          <Clock size={11} className="track-clock-icon" />
                          <span>{cleanDuration}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Card Body Content */}
                  <div className="explore-track-info-content">
                    <div className="explore-track-meta-row">
                      <div className="explore-track-tag-group">
                        <span className="explore-track-verified-chip">
                          <ShieldCheck size={13} className="track-shield-icon" />
                          <span>Project-Based</span>
                        </span>
                        <span className="explore-track-level-chip">{track.level}</span>
                      </div>
                    </div>

                    <h4 className="explore-track-heading" title={track.title}>
                      {track.title}
                    </h4>

                    {/* Course Skills Micro-Tags */}
                    {track.skills && track.skills.length > 0 && (
                      <div className="explore-track-skills-preview">
                        {track.skills.map((s, idx) => (
                          <span key={idx} className="explore-track-skill-pill">
                            {s}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Card Footer */}
                    <div className="explore-track-footer">
                      <div className="explore-track-footer-pricing">
                        <span className="explore-track-price-text">
                          {track.price === 0 ? "Free" : `₹${track.price.toLocaleString("en-IN")}`}{" "}
                          {track.originalPrice > track.price && (
                            <span className="explore-track-original-price">₹{track.originalPrice.toLocaleString("en-IN")}</span>
                          )}
                        </span>
                      </div>
                      <div className="explore-track-footer-cta">
                        <span className="explore-track-cta-link">
                          {isCurrent ? "Viewing Track" : "Explore Track"}
                        </span>
                        <div className="explore-track-action-circle" aria-hidden="true">
                          <ArrowRight size={14} />
                        </div>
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
