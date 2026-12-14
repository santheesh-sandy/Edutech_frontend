import { Suspense, useEffect, useRef, useState } from "react";
import { ChevronDown, ArrowRight, GraduationCap, Cloud } from "lucide-react";
import ErrorBoundary from "./common/ErrorBoundary";
import { useService } from "../hooks/useService";
import { courseService } from "../services";
import "./CoursesHoverMenu.css";

// COURSES in the header: a click opens the Courses page (learning portal landing); hovering shows two lists — the
// learning portal's courses by category and the Google programs. Each list is loaded the first time it is opened.
const LoadMenu = ({ children }) => (
  <ErrorBoundary fallback={<div className="chm-cat">The course list could not be loaded.</div>}>
    <Suspense fallback={<div className="chm-cat">Loading courses…</div>}>{children}</Suspense>
  </ErrorBoundary>
);

// Open one InGage course: on /courses tell the portal, elsewhere go to /courses and open it there
export function openLmsCourse(id, onPortal, onNavigate) {
  if (onPortal) {
    window.dispatchEvent(new CustomEvent("lms-cmd", { detail: { show: id } }));
    return;
  }
  try {
    sessionStorage.setItem("lms-show", String(id));
  } catch {
    /* storage blocked */
  }
  if (onNavigate) onNavigate("/courses");
}

export function CoursesHoverMenu({ label, active, onPortal, onNavigate, onCoursesClick }) {
  const [open, setOpen] = useState(false);
  const timer = useRef(null);

  const show = () => {
    clearTimeout(timer.current);
    setOpen(true);
  };
  const hover = () => {
    clearTimeout(timer.current);
    if (!open) timer.current = setTimeout(show, 150);
  };
  const hide = () => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(false), 160);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const pick = (e, fn) => {
    e.preventDefault();
    setOpen(false);
    fn();
  };

  return (
    <div className="chm-wrap" onMouseEnter={hover} onMouseLeave={hide} onFocus={(e) => { if (e.target.matches(":focus-visible")) show(); }} onBlur={hide}>
      <a
        href="/courses"
        className={`nav-pill-link nav-dropdown-trigger ${active ? "nav-pill-active" : ""} ${open ? "dropdown-open" : ""}`}
        onClick={(e) => {
          clearTimeout(timer.current);
          setOpen(false);
          onCoursesClick(e);
        }}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <span className="nav-link-dropdown-label">
          <span>{label}</span>
          <ChevronDown size={13} className={`nav-dropdown-chevron ${open ? "chevron-rotated" : ""}`} aria-hidden="true" />
        </span>
        {active && <span className="nav-active-bar" aria-hidden="true" />}
      </a>

      <div className={`chm-panel ${open ? "chm-open" : ""}`} role="menu" aria-label="Courses">
        {open && (
          <>
            <LoadMenu>
              <PortalList pick={pick} onPortal={onPortal} onNavigate={onNavigate} />
            </LoadMenu>
            <LoadMenu>
              <GoogleList pick={pick} onNavigate={onNavigate} />
            </LoadMenu>
          </>
        )}
      </div>
    </div>
  );
}

const getGoogleCourses = () => courseService.getCourses("google");

function PortalList({ pick, onPortal, onNavigate }) {
  const { courseGroups, comingSoon } = useService(courseService.getPortalMenu);
  const total = courseGroups.reduce((n, g) => n + g.courses.length, comingSoon.length);
  return (
    <div className="chm-col chm-lms">
      <div className="chm-head">
        <GraduationCap size={18} aria-hidden="true" />
        <b>InGage courses</b>
        <span>{total}</span>
      </div>
      <div className="chm-scroll">
        {courseGroups.map((g) => (
          <div key={g.title} className="chm-group">
            <div className="chm-cat">{g.title}</div>
            {g.courses.map((c) => (
              <a
                key={c.courseNumber}
                href="/courses#course"
                role="menuitem"
                className="chm-item"
                onClick={(e) => pick(e, () => openLmsCourse(c.courseNumber, onPortal, onNavigate))}
              >
                {c.title}
              </a>
            ))}
          </div>
        ))}
        {comingSoon.length > 0 && (
          <div className="chm-group">
            <div className="chm-cat">Coming soon</div>
            {comingSoon.map((c) => (
              <a key={c.courseNumber} href="/courses#course" role="menuitem" className="chm-item chm-soon" onClick={(e) => pick(e, () => openLmsCourse(c.courseNumber, onPortal, onNavigate))}>
                {c.title}
              </a>
            ))}
          </div>
        )}
      </div>
      <a href="/courses#courses" className="chm-all" onClick={(e) => pick(e, () => (onPortal ? window.dispatchEvent(new CustomEvent("lms-cmd", { detail: { go: "#courses" } })) : onNavigate && onNavigate("/courses#courses")))}>
        All InGage courses <ArrowRight size={14} aria-hidden="true" />
      </a>
    </div>
  );
}

function GoogleList({ pick, onNavigate }) {
  const googleCourses = useService(getGoogleCourses);
  return (
    <div className="chm-col chm-google">
      <div className="chm-head">
        <Cloud size={18} aria-hidden="true" />
        <b>InGage + Google courses</b>
        <span>{googleCourses.length}</span>
      </div>
      <div className="chm-group">
        <div className="chm-cat">Google Cloud &amp; AI</div>
        {googleCourses.map((g) => (
          <a key={g.slug} href={`/courses/${g.slug}`} role="menuitem" className="chm-item" onClick={(e) => pick(e, () => onNavigate && onNavigate(`/courses/${g.slug}`))}>
            {g.programTitle || g.title}
          </a>
        ))}
      </div>
      <a href="/google-courses" className="chm-all" onClick={(e) => pick(e, () => onNavigate && onNavigate("/google-courses"))}>
        All Google courses <ArrowRight size={14} aria-hidden="true" />
      </a>
    </div>
  );
}

// Phone menu: two short lists under COURSES
export function CoursesMobileList({ onPortal, onNavigate, onDone }) {
  const [open, setOpen] = useState("");
  const go = (e, fn) => {
    e.preventDefault();
    onDone();
    fn();
  };
  return (
    <div className="chm-mobile">
      <button type="button" className="chm-mbtn" onClick={() => setOpen(open === "lms" ? "" : "lms")} aria-expanded={open === "lms"}>
        InGage courses <ChevronDown size={14} className={open === "lms" ? "chm-rot" : ""} />
      </button>
      {open === "lms" && (
        <LoadMenu>
          <MobileLmsList go={go} onPortal={onPortal} onNavigate={onNavigate} />
        </LoadMenu>
      )}
      <button type="button" className="chm-mbtn" onClick={() => setOpen(open === "g" ? "" : "g")} aria-expanded={open === "g"}>
        InGage + Google courses <ChevronDown size={14} className={open === "g" ? "chm-rot" : ""} />
      </button>
      {open === "g" && (
        <a href="/google-courses" className="chm-mitem chm-mall" onClick={(e) => go(e, () => onNavigate && onNavigate("/google-courses"))}>
          All Google courses →
        </a>
      )}
      {open === "g" && (
        <LoadMenu>
          <MobileGoogleList go={go} onNavigate={onNavigate} />
        </LoadMenu>
      )}
    </div>
  );
}

function MobileLmsList({ go, onPortal, onNavigate }) {
  const { courseGroups, comingSoon } = useService(courseService.getPortalMenu);
  const item = (c, soon) => (
    <a key={c.courseNumber} href="/courses#course" className={`chm-mitem ${soon ? "chm-soon" : ""}`} onClick={(e) => go(e, () => openLmsCourse(c.courseNumber, onPortal, onNavigate))}>
      {c.title}
    </a>
  );
  return (
    <>
      {courseGroups.flatMap((g) => g.courses).map((c) => item(c, false))}
      {comingSoon.map((c) => item(c, true))}
    </>
  );
}

function MobileGoogleList({ go, onNavigate }) {
  return useService(getGoogleCourses).map((g) => (
    <a key={g.slug} href={`/courses/${g.slug}`} className="chm-mitem" onClick={(e) => go(e, () => onNavigate && onNavigate(`/courses/${g.slug}`))}>
      {g.programTitle || g.title}
    </a>
  ));
}
