import { useState, useEffect, useLayoutEffect, useMemo, useRef, Fragment } from "react";
import { useTranslation } from "react-i18next";
import {
  Search,
  ArrowRight,
  ChevronDown,
  Briefcase,
  GraduationCap,
  Home,
  Award,
  Users,
  Mail,
  Factory,
} from "lucide-react";
import BrandLogo from "./common/BrandLogo";
import { useSearch } from "../context/SearchContext";
import { startPage } from "../utils/portalStart";
import { CoursesHoverMenu, CoursesMobileList } from "./CoursesHoverMenu";
import "./Navbar.css";

// 1. Official Career Track Logo (Stepping-Up Career Icon)
export function CareerOfficialLogo({ size = 26, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Career Official Logo"
    >
      <defs>
        <clipPath id="careerCircleClip">
          <circle cx="50" cy="50" r="48" />
        </clipPath>
      </defs>

      {/* Main Circular Background */}
      <circle cx="50" cy="50" r="48" fill="#0088CC" />

      {/* Clipped Content (Shadow, Stepping Path & Character) */}
      <g clipPath="url(#careerCircleClip)">
        {/* Soft Diagonal Shadow */}
        <path
          d="M46 10L102 66V100H22L36 46Z"
          fill="#006FA8"
          opacity="0.5"
        />

        {/* Stepping Path Dots (3 Solid Circles + 2 Outline Ring Circles) */}
        <circle cx="35" cy="92" r="5.8" fill="#FFFFFF" />
        <circle cx="49" cy="85" r="5.8" fill="#FFFFFF" />
        <circle cx="63" cy="78" r="5.8" fill="#FFFFFF" />
        <circle cx="77" cy="70" r="5.8" stroke="#FFFFFF" strokeWidth="2.6" fill="none" />
        <circle cx="91" cy="62" r="5.8" stroke="#FFFFFF" strokeWidth="2.6" fill="none" />

        {/* Character Head */}
        <circle cx="46.5" cy="10" r="7.5" fill="#FFFFFF" />

        {/* Character Torso & Stepping Body */}
        <path
          d="M38 19C36 19 33 21.5 31.5 25L24 40.5C23.2 42 24.2 44 26 44C27.5 44 28.5 43 29.2 41.5L34.5 30H37L31 75C30.8 77 32.2 78.5 34.2 78.5C36 78.5 37.2 77.2 37.5 75.5L42 47.5L52 51.5L52.5 70C52.6 72 54.2 73.5 56.2 73.5C58.2 73.5 59.8 72 59.8 70V48C59.8 45.8 58.5 44.2 56.5 43.5L46.5 39V25C46.5 21.5 43 19 38 19Z"
          fill="#FFFFFF"
        />

        {/* Front Leg Stepping Up onto Platform */}
        <path
          d="M44 44L58 48C61.5 49.2 64 52 64 55.5V69.5C64 71.5 62.4 73 60.4 73C58.4 73 56.8 71.5 56.8 69.5V56.5L46 52.8L38.5 76C38 77.5 36.5 78.5 34.8 78.5C33 78.5 31.5 77 32 75L39.5 42.5C40.2 39 43 37.5 46.5 37.5L44 44Z"
          fill="#FFFFFF"
        />

        {/* Dark Blue Tie */}
        <path
          d="M43.5 18L45.5 18L47 28.5L45 34L42.5 28.5L43.5 18Z"
          fill="#0D3558"
        />

        {/* Forward Reaching Arm */}
        <path
          d="M44 21.5L56 26.5C58 27.5 60.5 29.5 63 29.5C64.6 29.5 65.8 30.8 65.8 32.2C65.8 33.8 64.5 35 62.8 35C59.8 35 56.5 33 54 31.5L44 27.5V21.5Z"
          fill="#FFFFFF"
        />

        {/* Left Arm Holding Briefcase */}
        <path
          d="M37 21C34 22 30 25.5 27 30L21 41.5C20.2 43 18.5 43.5 17 42.5C15.5 41.5 15 39.8 16 38.2L22 27C26 21 31 17.5 37 18.5V21Z"
          fill="#FFFFFF"
        />

        {/* Briefcase */}
        <g transform="translate(17, 53) rotate(-14)">
          <rect x="-13" y="-9.5" width="26" height="19" rx="3" fill="#FFFFFF" />
          <path d="M-5 -9.5V-12.5C-5 -14 -3.5 -15.5 -2 -15.5H2C3.5 -15.5 5 -14 5 -12.5V-9.5" stroke="#FFFFFF" strokeWidth="2" fill="none" />
          <line x1="-13" y1="-1" x2="13" y2="-1" stroke="#CCE4F5" strokeWidth="1.2" />
          <rect x="-2" y="-3" width="4" height="3.5" rx="0.8" fill="#0D3558" />
        </g>
      </g>
    </svg>
  );
}

// 2. Official Internship Track Logo (Graduation Cap + Globe Emblem)
export function InternshipOfficialLogo({ size = 26, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Internship Official Logo"
    >
      {/* Tassel Cord & Pom-pom */}
      <path
        d="M53 20C65 19 78 23 85 27C87.5 28.5 89 30.5 89 33.5V38.5"
        stroke="#1877F2"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <circle cx="89" cy="42" r="4.8" fill="#1877F2" />

      {/* Graduation Cap Top Diamond Plane */}
      <path
        d="M52 12L94.5 27.5L49 45.5L8.5 28.5L52 12Z"
        fill="#1877F2"
      />

      {/* Cap Button / Stud */}
      <circle cx="53" cy="20" r="4.2" fill="#1877F2" stroke="#FFFFFF" strokeWidth="1.8" />

      {/* Cap Skull Base / Lower Band */}
      <path
        d="M30 40C30 40 37 47 50 47C63 47 75 40 75 40V46C75 48.5 64 51 50 51C36 51 30 48.5 30 46V40Z"
        fill="#1877F2"
      />

      {/* 3 Accent Slits on Cap Base (Right Side) */}
      <line x1="64" y1="41" x2="72" y2="39.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="64" y1="43.8" x2="70" y2="42.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
      <line x1="66" y1="46.5" x2="71" y2="45.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />

      {/* Outer Orbit / Swoop Ring (Left to Bottom) */}
      <path
        d="M26.5 39C21 44 15.5 53.5 15.5 65C15.5 80.5 28 93 47 94C58 94.5 68 91.5 73.5 87.5L71 85C66 88.5 57 90.8 47 90.5C30.5 89.8 19.5 78.5 19.5 65C19.5 55 24 46.5 29 42.5L26.5 39Z"
        fill="#1877F2"
      />

      {/* Inner Globe Rim / Left Crescent Echo */}
      <path
        d="M24 49C21.5 53.5 20 59 20 65C20 78 28.5 88 41 89.8C30.5 87.5 23.5 77.5 23.5 65C23.5 59 25 53.5 27.5 48.5L24 49Z"
        fill="#1877F2"
      />

      {/* Globe Structure Group */}
      <g transform="translate(50, 67)">
        {/* Globe Circular Base Fill */}
        <circle cx="0" cy="0" r="24.5" fill="#1877F2" />

        {/* Latitudinal Gaps (White Cutout Lines) */}
        <rect x="-24.5" y="-1.8" width="49" height="3.6" fill="#FFFFFF" />
        <path
          d="M -21 -10 C -12 -5 12 -5 21 -10 L 22.5 -7 C 13 -2 -13 -2 -22.5 -7 Z"
          fill="#FFFFFF"
        />
        <path
          d="M -21 10 C -12 5 12 5 21 10 L 22.5 7 C 13 2 -13 2 -22.5 7 Z"
          fill="#FFFFFF"
        />

        {/* Longitudinal Meridians (White Grid Openings) */}
        <rect x="-1.8" y="-24.5" width="3.6" height="49" fill="#FFFFFF" />
        <path
          d="M -1 -24 C -12 -14 -12 14 -1 24 C -15 14 -15 -14 -1 -24"
          fill="#FFFFFF"
        />
        <path
          d="M 1 -24 C 12 -14 12 14 1 24 C 15 14 15 -14 1 -24"
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
}

// 3. Official Hackathon Track Logo (Electric Blue Microchip Circuit Emblem with Transparent Background)
export function HackathonOfficialLogo({ size = 26, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Hackathon Official Logo"
    >
      {/* Circuit Traces (Electric Blue PCB Leads) */}
      <g stroke="#0080FF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none">
        {/* Top & Bottom Central Traces */}
        <line x1="50" y1="38" x2="50" y2="18" />
        <line x1="50" y1="62" x2="50" y2="82" />

        {/* Top-Left & Bottom-Left Arms */}
        <path d="M46 38 V25 H22 V36" />
        <path d="M46 62 V75 H22 V64" />

        {/* Mid-Left Lateral Arms */}
        <path d="M38 46 H27 V37 H16" />
        <path d="M38 54 H27 V63 H16" />

        {/* Top-Right & Bottom-Right Arms */}
        <path d="M54 38 V25 H78 V36" />
        <path d="M54 62 V75 H78 V64" />

        {/* Mid-Right Lateral Arms */}
        <path d="M62 46 H73 V37 H84" />
        <path d="M62 54 H73 V63 H84" />

        {/* Inner Branch Links */}
        <path d="M38 50 H31 V43" />
        <path d="M38 50 H31 V57" />
        <path d="M62 50 H69 V43" />
        <path d="M62 50 H69 V57" />
      </g>

      {/* Circuit Nodes (Rings with Clean White Centers) */}
      <g fill="#FFFFFF" stroke="#0080FF" strokeWidth="2.5">
        <circle cx="50" cy="16" r="3.4" />
        <circle cx="50" cy="84" r="3.4" />

        <circle cx="22" cy="38" r="3.2" />
        <circle cx="22" cy="62" r="3.2" />

        <circle cx="14" cy="37" r="3.2" />
        <circle cx="14" cy="63" r="3.2" />

        <circle cx="31" cy="41" r="2.8" />
        <circle cx="31" cy="59" r="2.8" />

        <circle cx="78" cy="38" r="3.2" />
        <circle cx="78" cy="62" r="3.2" />

        <circle cx="86" cy="37" r="3.2" />
        <circle cx="86" cy="63" r="3.2" />

        <circle cx="69" cy="41" r="2.8" />
        <circle cx="69" cy="59" r="2.8" />
      </g>

      {/* Central Microchip Badge (Vibrant Blue Square) */}
      <rect x="37" y="37" width="26" height="26" rx="5" fill="#0080FF" />

      {/* Bold White Letter "H" */}
      <path
        d="M43.5 43 H47 V48.5 H53 V43 H56.5 V57 H53 V51.5 H47 V57 H43.5 V43 Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

// 4. Official Webinar Track Logo (Live Laptop Presenter + Broadcast Waves Emblem)
export function WebinarOfficialLogo({ size = 26, className = "" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Webinar Official Logo"
    >
      {/* 3 Radiating Wi-Fi / Live Broadcast Waves (Top Right) */}
      <g stroke="#007AFF" strokeWidth="4.8" strokeLinecap="round" fill="none">
        <path d="M68.5 28.5C74 28 79.5 32 82.5 38" />
        <path d="M69 19C78.5 18 87 23.5 91.5 32" />
        <path d="M69.5 9.5C83 8.5 94.5 16 98.5 26" />
      </g>

      {/* Laptop Base Lip (Deep Navy) */}
      <path
        d="M5 91C5 90 7 89 9 89H83C85 89 87 90 87 91V93C87 95.5 84.5 96.5 82 96.5H9.5C7 96.5 5 95.5 5 93V91Z"
        fill="#003870"
      />

      {/* Laptop Trackpad Notch (White Accent) */}
      <rect x="38" y="91" width="16" height="3" rx="1.5" fill="#FFFFFF" />

      {/* Laptop Display Frame (Deep Navy) */}
      <rect x="10" y="30" width="70" height="60" rx="9" fill="#003870" />

      {/* Laptop Inner Screen Display (Crisp White) */}
      <rect x="14.5" y="34.5" width="61" height="51" rx="4.5" fill="#FFFFFF" />

      {/* Presenter Silhouette (Left Inside Screen) */}
      <g fill="#003870">
        {/* Presenter Head */}
        <circle cx="32.5" cy="50" r="7.8" />

        {/* Presenter Suit Torso & Shoulders */}
        <path
          d="M16.5 84C17 71 22.5 63 32.5 63C42.5 63 48 71 48.5 84H16.5Z"
        />

        {/* Presenting Extended Right Arm & Hand */}
        <path
          d="M44.5 73.5L56 80.5C57.8 81.5 60.5 80.8 61.5 79L65.2 71.5C65.8 70.2 65 68.5 63.5 68.5C62.5 68.5 61.5 69.2 60.8 70.2L58 74.5L48 68.5L44.5 73.5Z"
        />
      </g>

      {/* White Shirt Collar & Dark Tie Details */}
      <path d="M29.5 63L32.5 73L35.5 63H29.5Z" fill="#FFFFFF" />
      <path d="M31.2 63.5H33.8L34.3 71.5L32.5 76L30.7 71.5L31.2 63.5Z" fill="#003870" />

      {/* 3 Presentation Content Slide Lines (Right Side of Screen) */}
      <g fill="#007AFF">
        <rect x="47.5" y="42.5" width="25.5" height="4.2" rx="2.1" />
        <rect x="47.5" y="49.5" width="25.5" height="4.2" rx="2.1" />
        <rect x="47.5" y="56.5" width="22" height="4.2" rx="2.1" />
      </g>
    </svg>
  );
}

// Portal menu shown before the Courses page has been opened in this browser
const LMS_MENU_DEFAULT = {
  links: [],
  auth: "Log in",
};
function readLmsMenu() {
  try {
    const m = JSON.parse(localStorage.getItem("lms-menu") || "null");
    return m && Array.isArray(m.links) ? m : null;
  } catch {
    return null;
  }
}

// Public forms (LearningPortal.jsx PATH_HASH) shown without the site header and footer. College Registration keeps them:
// it is a page of the website (hero, steps College Registration → Fee Payment → Career Readiness).
const FORM_PATHS = ["/career-readiness", "/fee-payment", "/set-password"];
const FORM_HASHES = ["#career-readiness", "#register", "#set-password"];


export default function Navbar({ currentPath = "/", onNavigate }) {
  const { t } = useTranslation();
  const { triggerScrollToMainSearch } = useSearch();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [opportunitiesDropdownOpen, setOpportunitiesDropdownOpen] = useState(false);
  const [mobileOpportunitiesOpen, setMobileOpportunitiesOpen] = useState(false);

  const opportunitiesDropdownRef = useRef(null);
  const opportunitiesDropdownTimeoutRef = useRef(null);
  const headerRef = useRef(null);

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 15) {
        setScrolled(true);
      } else {
        setScrolled(false);
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isCoEPage = currentPath === "/center-of-excellence";
  const isCareersPage = currentPath === "/careers";
  const isInternshipsPage = currentPath === "/internships" || currentPath === "/internship";
  const isHackathonsPage = currentPath === "/hackathons" || currentPath === "/hackathon";
  const isWebinarPage = currentPath === "/webinar" || currentPath === "/webinars" || currentPath === "/workshop";
  const isMirpPage = currentPath === "/mirp" || currentPath === "/manufacturing-industry-readiness-program";
  const isCoursesPage =
    currentPath === "/courses" ||
    currentPath === "/course" ||
    currentPath === "/fee-payment" ||
    currentPath.startsWith("/courses/") ||
    currentPath.startsWith("/course/") ||
    currentPath === "/google-courses";
  const isAboutPage = currentPath === "/about-us" || currentPath === "/about";
  const isContactPage = currentPath === "/contact-us" || currentPath === "/contact";
  const isApplyPage = currentPath === "/apply";

  const isAnyOpportunityActive = isCareersPage || isInternshipsPage || isHackathonsPage || isWebinarPage || isMirpPage;

  // Learning portal menu (public/lms, see LearningPortal.jsx): Internships, My Learning, Admin and
  // Log in / Log out sit next to COURSES on every page. On the Courses page the portal reports its live menu; on other
  // pages the last menu it reported is shown (saved by LearningPortal.jsx) and clicks open that part of /courses.
  const onPortal = currentPath === "/courses" || currentPath === "/course";
  const [lms, setLms] = useState(() => (typeof window !== "undefined" && window.__lmsState) || null);
  const saved = readLmsMenu();
  const menu = (onPortal && lms) || saved || LMS_MENU_DEFAULT;
  useEffect(() => {
    const onState = (e) => setLms(e.detail || null);
    window.addEventListener("lms-state", onState);
    return () => window.removeEventListener("lms-state", onState);
  }, []);
  const lmsCmd = (detail) => window.dispatchEvent(new CustomEvent("lms-cmd", { detail }));
  const portalLinks =
    Array.isArray(menu.links)
      ? menu.links
          // COURSES itself opens the portal (its landing page links to the full list), so no separate ALL COURSES
          // Internships is the site's own INTERNSHIP link (it opens the student dashboard), not a second portal link;
          // older saved menus still list the portal's
          .filter((l) => l.href !== "#landing" && l.href !== "#courses" && !/^#internships?$/.test(l.href))
          .map((l) => ({
            ...l,
            label: String(l.label).toUpperCase(),
            icon: { "#internship": Briefcase, "#internships": Briefcase, "#learn": Award, "#admin": Users }[l.href],
          }))
      : [];
  // Until the portal reports its page (a refresh, a first visit), the page it is going to open counts: the header is
  // hidden from the start for a dashboard, instead of showing the Courses page first. Not for ever, if the portal fails.
  const showsPortal = onPortal || currentPath === "/admin";
  const opening = useMemo(() => (showsPortal && !lms ? startPage() : ""), [showsPortal, lms]);
  const [waited, setWaited] = useState(false);
  useEffect(() => {
    setWaited(false);
    if (!showsPortal || lms) return undefined;
    const t = setTimeout(() => setWaited(true), 10000);
    return () => clearTimeout(t);
  }, [showsPortal, lms]);
  const portalHash = !showsPortal ? "" : lms ? lms.hash : waited ? "" : opening;
  // Student / admin dashboard open on /courses: the site header and footer are hidden (Navbar.css) and the portal fills
  // the screen; the dashboard has its own sidebar with Log out, which returns to the website
  const dashMode = (portalHash === "#learn" || portalHash === "#admin") && (!lms || /out/i.test(lms.auth || ""));
  // College registration, Career Readiness and Fee payment are shared as stand-alone form links: no site header or
  // footer around them (each form has its own small logo that links back to the website)
  const formPage = FORM_PATHS.includes(currentPath) || FORM_HASHES.includes(portalHash);
  const bare = dashMode || formPage;
  // (before the browser paints, so the header never flashes)
  useLayoutEffect(() => {
    document.body.classList.toggle("lms-dash", bare);
    return () => document.body.classList.remove("lms-dash");
  }, [bare]);
  const portalActive = portalLinks.some((l) => l.href === portalHash);
  const authLabel = menu.auth || "Log in";
  const goPortal = (e, href) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    if (onPortal) lmsCmd({ go: href });
    else if (onNavigate) onNavigate(href === "#landing" ? "/courses" : `/courses${href}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  // Log in / Log out: on other pages, open the Courses page and run it there
  const portalAuth = () => {
    setMobileMenuOpen(false);
    if (onPortal) return lmsCmd({ auth: true });
    try {
      sessionStorage.setItem("lms-auth-pending", "1");
    } catch {
      /* storage blocked */
    }
    if (onNavigate) onNavigate("/courses");
  };

  // Auto-expand mobile accordions if on corresponding pages
  useEffect(() => {
    if (isAnyOpportunityActive) {
      setMobileOpportunitiesOpen(true);
    }
  }, [isAnyOpportunityActive]);

  // Main Desktop Navigation Link Structure
  const navLinks = [
    { key: "home", label: t("navbar.home", { defaultValue: "HOME" }), path: "/", targetId: "home", icon: Home },
    {
      key: "courses",
      label: t("navbar.courses", { defaultValue: "COURSES" }),
      path: "/courses",
      hasDropdown: true,
      targetId: "courses",
      icon: GraduationCap,
    },
    {
      key: "opportunities",
      label: t("navbar.opportunities", { defaultValue: "OPPORTUNITIES" }),
      path: "/careers",
      hasDropdown: true,
      icon: Briefcase,
    },
    { key: "coe", label: t("navbar.centerOfExcellence", { defaultValue: "CENTER OF EXCELLENCE" }), path: "/center-of-excellence", targetId: "coe", icon: Award },
    { key: "about", label: t("navbar.aboutUs", { defaultValue: "ABOUT US" }), path: "/about-us", targetId: "about", icon: Users },
    { key: "contact", label: t("navbar.contactUs", { defaultValue: "CONTACT US" }), path: "/contact-us", targetId: "contact", icon: Mail },
  ];

  // 2. Opportunities Dropdown Sub-Items (4 Attractive Official Track Logos)
  const opportunitiesDropdownItems = [
    {
      key: "career",
      label: "Career",
      path: "/careers",
      icon: CareerOfficialLogo,
      isActive: isCareersPage,
    },
    {
      key: "internship",
      label: "Internship",
      path: "/internships",
      icon: InternshipOfficialLogo,
      isActive: isInternshipsPage,
    },
    {
      key: "hackathon",
      label: "Hackathon",
      path: "/hackathons",
      icon: HackathonOfficialLogo,
      isActive: isHackathonsPage,
    },
    {
      key: "webinar",
      label: "Webinar",
      path: "/webinar",
      icon: WebinarOfficialLogo,
      isActive: isWebinarPage,
    },
    {
      key: "mirp",
      label: "MIRP · Manufacturing",
      path: "/mirp",
      icon: Factory,
      isActive: isMirpPage,
    },
  ];

  const handleMouseEnterOpportunities = () => {
    if (opportunitiesDropdownTimeoutRef.current) {
      clearTimeout(opportunitiesDropdownTimeoutRef.current);
    }
    setOpportunitiesDropdownOpen(true);
  };

  const handleMouseLeaveOpportunities = () => {
    opportunitiesDropdownTimeoutRef.current = setTimeout(() => {
      setOpportunitiesDropdownOpen(false);
    }, 180);
  };

  const handleSubItemClick = (e, path) => {
    e.preventDefault();
    setOpportunitiesDropdownOpen(false);
    setMobileMenuOpen(false);
    if (onNavigate) {
      onNavigate(path);
    }
  };

  // Close dropdowns on outside click or escape key
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (opportunitiesDropdownRef.current && !opportunitiesDropdownRef.current.contains(e.target)) {
        setOpportunitiesDropdownOpen(false);
      }
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setMobileMenuOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setOpportunitiesDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      if (opportunitiesDropdownTimeoutRef.current) clearTimeout(opportunitiesDropdownTimeoutRef.current);
    };
  }, []);

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const handleNavbarSearchClick = (e) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setOpportunitiesDropdownOpen(false);
    triggerScrollToMainSearch({ focus: true, onNavigate, currentPath });
  };

  const handleLinkClick = (e, link) => {
    e.preventDefault();
    setMobileMenuOpen(false);
    setOpportunitiesDropdownOpen(false);

    if (link.path === "/courses") {
      // already on the Courses page: back to the portal landing page
      if (onPortal) goPortal(e, "#landing");
      else if (onNavigate) onNavigate("/courses");
    } else if (link.path === "/center-of-excellence") {
      if (onNavigate) onNavigate("/center-of-excellence");
    } else if (link.path === "/careers") {
      if (onNavigate) onNavigate("/careers");
    } else if (link.path === "/about-us") {
      if (onNavigate) onNavigate("/about-us");
    } else if (link.path === "/contact-us") {
      if (onNavigate) onNavigate("/contact-us");
    } else {
      if (isCoEPage || isCareersPage || isInternshipsPage || isHackathonsPage || isWebinarPage || isCoursesPage || isAboutPage || isContactPage || isApplyPage) {
        if (onNavigate) {
          onNavigate("/");
          if (link.targetId && link.targetId !== "home") {
            setTimeout(() => {
              const target = document.getElementById(link.targetId);
              if (target) {
                target.scrollIntoView({ behavior: "smooth" });
              }
            }, 80);
          }
        }
      } else {
        const target = document.getElementById(link.targetId);
        if (target) {
          target.scrollIntoView({ behavior: "smooth" });
        } else {
          window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
        }
      }
    }
  };

  return (
    <header ref={headerRef} className={`navbar-floating-wrapper ${scrolled ? "scrolled" : ""} ${portalLinks.length ? "navbar-on-portal" : ""} ${dashMode ? "navbar-dash" : ""}`}>
      <div className="navbar-pill-container">
        {/* Left: InGage EduTech Brand Lockup */}
        <a
          href="/"
          className="navbar-brand"
          aria-label="InGage EduTech Home"
          onClick={(e) => {
            e.preventDefault();
            if (onNavigate) onNavigate("/");
            else window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        >
          <BrandLogo />
        </a>

        {/* Center: Desktop Navigation Links */}
        <nav className="navbar-nav-center" aria-label="Main Navigation">
          {navLinks.map((link) => {
            // Dropdown Menu Item (Opportunities)
            if (link.key === "opportunities") {
              return (
                <div
                  key={link.key}
                  className="nav-dropdown-wrapper"
                  ref={opportunitiesDropdownRef}
                  onMouseEnter={handleMouseEnterOpportunities}
                  onMouseLeave={handleMouseLeaveOpportunities}
                >
                  <button
                    type="button"
                    className={`nav-pill-link nav-dropdown-trigger ${isAnyOpportunityActive ? "nav-pill-active" : ""} ${opportunitiesDropdownOpen ? "dropdown-open" : ""}`}
                    onClick={() => setOpportunitiesDropdownOpen((prev) => !prev)}
                    aria-expanded={opportunitiesDropdownOpen}
                    aria-haspopup="true"
                    aria-label={`${link.label} menu`}
                  >
                    <span className="nav-link-dropdown-label">
                      <span>{link.label}</span>
                      <ChevronDown
                        size={13}
                        className={`nav-dropdown-chevron ${opportunitiesDropdownOpen ? "chevron-rotated" : ""}`}
                        aria-hidden="true"
                      />
                    </span>
                    {isAnyOpportunityActive && <span className="nav-active-bar" aria-hidden="true" />}
                  </button>

                  {/* Clean Opportunities Dropdown Menu */}
                  <div
                    className={`nav-dropdown-menu ${opportunitiesDropdownOpen ? "dropdown-visible" : ""}`}
                    role="menu"
                    aria-label="Opportunities Dropdown"
                  >
                    <div className="nav-dropdown-items-stack">
                      {opportunitiesDropdownItems.map((item) => {
                        const IconComp = item.icon;
                        return (
                          <a
                            key={item.key}
                            href={item.path}
                            className={`nav-dropdown-item ${item.isActive ? "item-active" : ""}`}
                            onClick={(e) => handleSubItemClick(e, item.path)}
                            role="menuitem"
                          >
                            <div className={`nav-dropdown-icon-box icon-box-${item.key}`}>
                              <IconComp size={26} className="nav-item-icon" />
                            </div>
                            <span className="nav-dropdown-item-title">{item.label}</span>
                            <div className="nav-dropdown-arrow-wrap" aria-hidden="true">
                              <ArrowRight size={13} className="nav-dropdown-arrow" />
                            </div>
                          </a>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            }

            const isActive =
              (link.path === "/courses" && isCoursesPage && !portalActive) ||
              (link.path === "/center-of-excellence" && isCoEPage) ||
              (link.path === "/about-us" && isAboutPage) ||
              (link.path === "/contact-us" && isContactPage) ||
              (link.path === "/" && !isCoEPage && !isCareersPage && !isInternshipsPage && !isHackathonsPage && !isWebinarPage && !isCoursesPage && !isAboutPage && !isContactPage && !isApplyPage && link.targetId === "home");

            return (
              <Fragment key={link.key}>
                {link.key === "courses" ? (
                  <CoursesHoverMenu
                    label={link.label}
                    active={isActive}
                    onPortal={onPortal}
                    onNavigate={onNavigate}
                    onCoursesClick={(e) => handleLinkClick(e, link)}
                  />
                ) : (
                  <a
                    href={link.path}
                    className={`nav-pill-link ${isActive ? "nav-pill-active" : ""}`}
                    onClick={(e) => handleLinkClick(e, link)}
                  >
                    <span className="nav-link-text">{link.label}</span>
                    {isActive && <span className="nav-active-bar" aria-hidden="true" />}
                  </a>
                )}
                {link.key === "courses" &&
                  portalLinks.map((l) => (
                    <a
                      key={l.href}
                      href={`/courses${l.href}`}
                      className={`nav-pill-link nav-portal-link ${portalHash === l.href ? "nav-pill-active" : ""}`}
                      onClick={(e) => goPortal(e, l.href)}
                    >
                      <span className="nav-link-text">{l.label}</span>
                      {portalHash === l.href && <span className="nav-active-bar" aria-hidden="true" />}
                    </a>
                  ))}
              </Fragment>
            );
          })}
        </nav>

        {/* Right: Search Action + Static Login Button */}
        <div className="navbar-right-actions">
          <button
            type="button"
            className="nav-search-icon-btn"
            onClick={handleNavbarSearchClick}
            aria-label="Search InGage EduTech"
            title="Search courses, careers, opportunities..."
          >
            <Search size={18} className="navbar-search-icon" />
          </button>

          <button type="button" className="nav-login-btn nav-login-portal" onClick={portalAuth}>
            <span>{authLabel}</span>
          </button>

          {/* Mobile Hamburger Button */}
          <button
            type="button"
            className={`hamburger-btn ${mobileMenuOpen ? "open" : ""}`}
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
          >
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
            <span className="hamburger-line"></span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <div id="mobile-nav-drawer" className={`mobile-nav-drawer ${mobileMenuOpen ? "drawer-open" : ""}`}>
        <div className="mobile-nav-inner">
          <nav className="mobile-nav-links" aria-label="Mobile Navigation">
            {navLinks.map((link) => {
              const IconComponent = link.icon;

              // Mobile Opportunities Accordion
              if (link.key === "opportunities") {
                return (
                  <div key={link.key} className="mobile-nav-accordion-group">
                    <button
                      type="button"
                      className={`mobile-nav-link mobile-nav-accordion-btn ${isAnyOpportunityActive ? "nav-link-active" : ""}`}
                      onClick={() => setMobileOpportunitiesOpen((prev) => !prev)}
                      aria-expanded={mobileOpportunitiesOpen}
                    >
                      <span className="mobile-nav-btn-text">
                        {IconComponent && <IconComponent size={17} className="mobile-nav-prefix-icon" />}
                        <span className="mobile-nav-label-text">{link.label}</span>
                      </span>
                      <ChevronDown
                        size={16}
                        className={`mobile-accordion-chevron ${mobileOpportunitiesOpen ? "chevron-open" : ""}`}
                      />
                    </button>

                    <div className={`mobile-subnav-panel ${mobileOpportunitiesOpen ? "panel-expanded" : ""}`}>
                      <div className="mobile-opportunities-items-list">
                        {opportunitiesDropdownItems.map((item) => {
                          const ItemIcon = item.icon;
                          return (
                            <a
                              key={item.key}
                              href={item.path}
                              className={`mobile-subnav-item ${item.isActive ? "subnav-item-active" : ""}`}
                              onClick={(e) => handleSubItemClick(e, item.path)}
                            >
                              <div className="mobile-subnav-icon-badge">
                                <ItemIcon size={16} />
                              </div>
                              <span className="mobile-subnav-title">{item.label}</span>
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              }

              const isActive =
                (link.path === "/courses" && isCoursesPage && !portalActive) ||
                (link.path === "/center-of-excellence" && isCoEPage) ||
                (link.path === "/about-us" && isAboutPage) ||
                (link.path === "/contact-us" && isContactPage) ||
                (link.path === "/" && !isCoEPage && !isCareersPage && !isInternshipsPage && !isHackathonsPage && !isWebinarPage && !isCoursesPage && !isAboutPage && !isContactPage && !isApplyPage && link.targetId === "home");

              return (
                <Fragment key={link.key}>
                  <a
                    href={link.path}
                    className={`mobile-nav-link ${isActive ? "nav-link-active" : ""}`}
                    onClick={(e) => handleLinkClick(e, link)}
                  >
                    <span className="mobile-nav-btn-text">
                      {IconComponent && <IconComponent size={17} className="mobile-nav-prefix-icon" />}
                      <span className="mobile-nav-label-text">{link.label}</span>
                    </span>
                  </a>
                  {link.key === "courses" && (
                    <CoursesMobileList onPortal={onPortal} onNavigate={onNavigate} onDone={() => setMobileMenuOpen(false)} />
                  )}
                  {link.key === "courses" &&
                    portalLinks.map((l) => (
                      <a
                        key={l.href}
                        href={`/courses${l.href}`}
                        className={`mobile-nav-link mobile-nav-portal-link ${portalHash === l.href ? "nav-link-active" : ""}`}
                        onClick={(e) => goPortal(e, l.href)}
                      >
                        <span className="mobile-nav-btn-text">
                          {l.icon && <l.icon size={17} className="mobile-nav-prefix-icon" />}
                          <span className="mobile-nav-label-text">{l.label}</span>
                        </span>
                      </a>
                    ))}
                </Fragment>
              );
            })}
          </nav>

          {/* Bottom Bar: Compact Premium Login CTA */}
          <div className="mobile-nav-bottom-cta">
            <button type="button" className="mobile-nav-login-btn nav-login-portal" onClick={portalAuth}>
              <span>{authLabel.toUpperCase()}</span>
              <ArrowRight size={14} className="login-arrow-icon" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
