import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Stats from "./components/Stats";
import About from "./components/About";
import Courses from "./components/Courses";
import WhenVisible from "./components/common/WhenVisible";
import EnterprisePartners from "./components/EnterprisePartners";
import CenterOfExcellence from "./components/CenterOfExcellence";
import Ecosystem from "./components/Ecosystem";
import InternshipsHackathonsGallery from "./components/InternshipsHackathonsGallery";
import Testimonials from "./components/Testimonials";
import Footer from "./components/Footer/Footer";
import ScrollToTop from "./components/ScrollToTop";
import ErrorBoundary from "./components/common/ErrorBoundary";
import { normalizePath, scrollToId } from "./utils/navigation";
import { PROGRAMS_PATH, PORTAL_LOGIN_URL } from "./config/site";
import { opensPortal, portalForLogin } from "./utils/openPortal";
import { setPageMeta } from "./utils/pageMeta";
import { clearFailedRequests } from "./utils/sharedCache";
import { SearchProvider } from "./context/SearchContext";
import "./App.css";

// Secondary pages are split into their own chunks so the homepage loads faster
const pageImports = {
  coe: () => import("./pages/CenterOfExcellence"),
  careers: () => import("./pages/CareersPage"),
  courses: () => import("./pages/CoursesPage"),
  courseDetail: () => import("./pages/CourseRoute"),
  about: () => import("./pages/AboutUs"),
  apply: () => import("./pages/Apply"),
  legal: () => import("./pages/LegalDocumentPage"),
  payment: () => import("./pages/PaymentStatus"),
  hackathons: () => import("./pages/Hackathons"),
  contact: () => import("./pages/ContactUs"),
  webinar: () => import("./pages/WebinarPage"),
  mirp: () => import("./pages/MirpPage"),
  ambassador: () => import("./pages/AmbassadorPage"),
  notFound: () => import("./pages/NotFound"),
};

const CenterOfExcellencePage = lazy(pageImports.coe);
const CareersPage = lazy(pageImports.careers);
const CoursesPage = lazy(pageImports.courses);
const CourseRoute = lazy(pageImports.courseDetail);
const AboutUs = lazy(pageImports.about);
const Apply = lazy(pageImports.apply);
const LegalDocumentPage = lazy(pageImports.legal);
const PaymentStatus = lazy(pageImports.payment);
const Hackathons = lazy(pageImports.hackathons);
const ContactUs = lazy(pageImports.contact);
const WebinarPage = lazy(pageImports.webinar);
const MirpPage = lazy(pageImports.mirp);
const AmbassadorPage = lazy(pageImports.ambassador);
const NotFound = lazy(pageImports.notFound);

// Path aliases -> route key
const ROUTE_KEYS = {
  "/": "home",
  "/login": "login",
  "/center-of-excellence": "coe",
  "/careers": "careers",
  // Internship details are for signed-in students: these open the Internships & Jobs tab of the student dashboard
  // (the learning portal asks visitors to log in first; see LearningPortal.jsx PATH_HASH)
  "/internships": "courses",
  "/internship": "courses",
  "/hackathons": "hackathons",
  "/hackathon": "hackathons",
  "/webinar": "webinar",
  "/webinars": "webinar",
  "/workshop": "webinar",
  "/mirp": "mirp",
  "/manufacturing-industry-readiness-program": "mirp",
  "/student-ambassador": "studentAmbassador",
  "/faculty-ambassador": "facultyAmbassador",
  "/courses": "courses",
  "/google-courses": "googleCourses",
  "/college-registration": "courses",
  "/fee-payment": "courses",
  "/set-password": "courses",
  "/admin": "courses",
  "/course": "courses",
  "/about-us": "about",
  "/about": "about",
  "/contact-us": "contact",
  "/contact": "contact",
  "/apply": "apply",
  "/privacy": "privacy",
  "/privacy-policy": "privacy",
  "/terms": "terms",
  "/terms-conditions": "terms",
  "/terms-and-conditions": "terms",
  "/cancellation-and-refund-policy": "refund",
  "/refund-policy": "refund",
  "/cancellation-policy": "refund",
  "/refunds": "refund",
  "/shipping-and-delivery-policy": "delivery",
  "/shipping-policy": "delivery",
  "/delivery-policy": "delivery",
  "/payment-success": "paymentSuccess",
  "/payment-failed": "paymentFailed",
};

// Legal policy routes share one page component
const LEGAL_ROUTES = new Set(["privacy", "terms", "refund", "delivery"]);
// Pages search engines should not index
const NOINDEX_ROUTES = new Set(["paymentSuccess", "paymentFailed", "notFound"]);

const PAGE_TITLES = {
  home: "InGage EduTech – Build Skills. Get Certified. Get Hired.",
  login: "Login",
  coe: "Centre of Excellence Labs",
  careers: "Careers",
  internships: "Internships",
  hackathons: "Hackathons",
  webinar: "Career Readiness Webinar",
  mirp: "Manufacturing Industry Readiness Program (MIRP)",
  studentAmbassador: "Student Ambassador",
  facultyAmbassador: "Faculty Ambassador",
  courses: "Courses & Certifications",
  googleCourses: "InGage + Google Courses",
  about: "About Us",
  contact: "Contact Us",
  apply: "Apply Now",
  privacy: "Privacy Policy",
  terms: "Terms & Conditions",
  refund: "Cancellation & Refund Policy",
  delivery: "Shipping & Delivery Policy",
  paymentSuccess: "Payment Successful",
  paymentFailed: "Payment Not Completed",
  notFound: "Page Not Found",
};

// /internships (links, bookmarks, Back): shown as /courses#internship, so the Courses page header and the student
// dashboard behave exactly as for any other dashboard page
function currentSitePath() {
  if (typeof window === "undefined") return "/";
  const p = normalizePath(window.location.pathname);
  if (p === "/internships" || p === "/internship") {
    window.history.replaceState(window.history.state, "", "/courses#internship");
    return "/courses";
  }
  return p;
}

function PageLoader() {
  return (
    <div className="page-loader" role="status" aria-label="Loading page">
      <div className="page-loader-spinner" />
    </div>
  );
}

function App() {
  const [currentPath, setCurrentPath] = useState(currentSitePath);
  const [checkingLogin, setCheckingLogin] = useState(opensPortal);

  // The website opened by someone who is already logged in: straight to the portal of their role (utils/openPortal.js)
  useEffect(() => {
    if (!checkingLogin) return undefined;
    let left = false;
    portalForLogin().then((dashboard) => {
      if (left) return;
      if (dashboard) {
        window.history.replaceState({}, "", "/courses" + dashboard);
        setCurrentPath("/courses");
      }
      setCheckingLogin(false);
    });
    return () => {
      left = true;
    };
  }, [checkingLogin]);

  // Configure manual browser scroll restoration to prevent unwanted scroll-up animations on route transitions
  useEffect(() => {
    if (typeof window !== "undefined" && "scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  const handleNavigate = useCallback((path) => {
    if (typeof window === "undefined") return;
    window.__siteNavigated = true; // no longer the page the browser loaded (see LearningPortal.jsx)
    // Log in: open the Courses page and its login on this website
    if (path === PORTAL_LOGIN_URL || path === "/login") {
      try {
        sessionStorage.setItem("lms-auth-pending", "login");
      } catch {
        /* storage blocked */
      }
      path = "/courses";
    } else if (path.startsWith("http://") || path.startsWith("https://")) {
      window.location.assign(path);
      return;
    }
    // Internships: the student dashboard on the Courses page (log in first). Already on the Courses page, the portal
    // there is told directly (its address does not change the frame).
    if (/^\/internships?\/?$/.test(path)) {
      path = "/courses#internship";
      if (normalizePath(window.location.pathname) === "/courses") {
        window.dispatchEvent(new CustomEvent("lms-cmd", { detail: { go: "#internship" } }));
      }
    }
    if (path.startsWith(PROGRAMS_PATH.replace(/\/$/, ""))) {
      window.location.assign(path);
      return;
    }
    const hashPart = path.includes("#") ? path.slice(path.indexOf("#") + 1) : "";
    window.history.pushState({}, "", path);
    clearFailedRequests(); // a page that failed to load is asked for again
    setCurrentPath(normalizePath(path));

    // Instant top positioning for route transitions, then glide to the anchor if any
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
    if (hashPart) scrollToId(hashPart);
  }, []);

  useEffect(() => {
    const onPopState = () => {
      window.__siteNavigated = true;
      clearFailedRequests();
      setCurrentPath(currentSitePath());
      window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      if (window.location.hash) scrollToId(window.location.hash.slice(1));
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const isCourseDetailPage =
    currentPath.startsWith("/courses/") || currentPath.startsWith("/course/");
  const courseSlug = isCourseDetailPage
    ? currentPath.replace(/^\/(courses|course)\//, "")
    : null;

  const routeKey = isCourseDetailPage
    ? "courseDetail"
    : ROUTE_KEYS[currentPath] || "notFound";

  // Per-page browser tab titles, and keep payment/404 pages out of search results (CourseRoute sets the course's own)
  useEffect(() => {
    if (isCourseDetailPage) return;
    const title = PAGE_TITLES[routeKey];
    setPageMeta(routeKey === "home" ? title : `${title} | InGage EduTech`, NOINDEX_ROUTES.has(routeKey));
  }, [routeKey, isCourseDetailPage]);

  // /login opened directly: show the Courses page with its login (on this website)
  useEffect(() => {
    if (routeKey === "login") {
      try {
        sessionStorage.setItem("lms-auth-pending", "login");
      } catch {
        /* storage blocked */
      }
      window.history.replaceState({}, "", "/courses");
      setCurrentPath(normalizePath("/courses"));
    }
  }, [routeKey]);

  // Warm up the other page chunks once the browser is idle (skipped on data-saver / slow networks)
  useEffect(() => {
    const conn = navigator.connection;
    if (conn && (conn.saveData || /2g/.test(conn.effectiveType || ""))) return;
    const prefetch = () => {
      Object.values(pageImports).forEach((load) => load().catch(() => {}));
      // the learning portal on /courses is one large page (public/lms/index.html): fetch it into the browser cache
      // ahead of time so Courses / Log in / Admin show it right away instead of a long "Loading courses…"
      if (!document.querySelector("link[data-lms-prefetch]")) {
        const link = document.createElement("link");
        link.rel = "prefetch";
        link.href = "/lms/index.html";
        link.setAttribute("data-lms-prefetch", "");
        document.head.appendChild(link);
      }
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(prefetch, { timeout: 5000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(prefetch, 3000);
    return () => clearTimeout(timer);
  }, []);

  if (checkingLogin) return <PageLoader />;

  // Dedicated full-screen legal policy pages
  if (LEGAL_ROUTES.has(routeKey)) {
    return (
      <>
        <ScrollToTop currentPath={currentPath} />
        <ErrorBoundary resetKey={currentPath}>
          <Suspense fallback={<PageLoader />}>
            <LegalDocumentPage key={routeKey} docKey={routeKey} onNavigate={handleNavigate} />
          </Suspense>
        </ErrorBoundary>
      </>
    );
  }

  const renderPage = () => {
    if (isCourseDetailPage && courseSlug) {
      return <CourseRoute slug={courseSlug} onNavigate={handleNavigate} />;
    }

    switch (routeKey) {
      case "login":
        return <PageLoader />;
      case "apply":
        return <Apply onNavigate={handleNavigate} />;
      case "about":
        return <AboutUs onNavigate={handleNavigate} />;
      case "courses":
        return <CoursesPage onNavigate={handleNavigate} />;
      case "googleCourses":
        // InGage + Google programs on their own page (the same catalog as on Home)
        return (
          <main className="google-courses-page">
            <Courses onNavigate={handleNavigate} />
          </main>
        );
      case "coe":
        return <CenterOfExcellencePage />;
      case "careers":
        return <CareersPage onNavigate={handleNavigate} />;
      case "hackathons":
        return <Hackathons onNavigate={handleNavigate} />;
      case "webinar":
        return <WebinarPage onNavigate={handleNavigate} />;
      case "mirp":
        return <MirpPage onNavigate={handleNavigate} />;
      case "studentAmbassador":
        return <AmbassadorPage key="student" type="student" onNavigate={handleNavigate} />;
      case "facultyAmbassador":
        return <AmbassadorPage key="faculty" type="faculty" onNavigate={handleNavigate} />;
      case "contact":
        return <ContactUs />;
      case "paymentSuccess":
        return <PaymentStatus outcome="success" onNavigate={handleNavigate} />;
      case "paymentFailed":
        return <PaymentStatus outcome="failed" onNavigate={handleNavigate} />;
      case "notFound":
        return <NotFound onNavigate={handleNavigate} />;
      default:
        return (
          /* Main Website Homepage */
          <main>
            {/* 2. Hero Section */}
            <Hero onNavigate={handleNavigate} />

            {/* The hero shows at once; the sections below load on their own (text: src/mocks/home.mock.json, courses: API) */}
            <ErrorBoundary>
              <Suspense fallback={<PageLoader />}>
                {/* 3. Trusted By & Statistics Strip */}
                <Stats />

                {/* 4. About InGage (CII Honor & 3 Features) */}
                <About onNavigate={handleNavigate} />

                {/* 5. Google-Certified Tracks & Catalog */}
                <WhenVisible id="courses">
                  <Courses onNavigate={handleNavigate} />
                </WhenVisible>

                {/* 6. Enterprise Partners (Oracle & IBM) */}
                <EnterprisePartners />

                {/* 7. Complete Center of Excellence (6 CoE Tiles) */}
                <CenterOfExcellence onNavigate={handleNavigate} />

                {/* 8. Partner / Ecosystem (TN Skill & Pan-India) */}
                <Ecosystem />

                {/* 9. Structured Internships & Hackathons */}
                <InternshipsHackathonsGallery onNavigate={handleNavigate} />

                {/* 10. Student Testimonials */}
                <Testimonials onNavigate={handleNavigate} />
              </Suspense>
            </ErrorBoundary>
          </main>
        );
    }
  };

  return (
    <SearchProvider>
      <div className="app-layout">
        {/* Route Scroll Restoration */}
        <ScrollToTop currentPath={currentPath} />

        {/* 1. Sticky Navigation */}
        <Navbar currentPath={currentPath} onNavigate={handleNavigate} />

        <ErrorBoundary resetKey={currentPath}>
          <Suspense fallback={<PageLoader />}>{renderPage()}</Suspense>
        </ErrorBoundary>

        {/* 11. Official Corporate Reusable Footer */}
        <ErrorBoundary resetKey={currentPath} fallback={null}>
          <Suspense fallback={null}>
            <Footer onNavigate={handleNavigate} />
          </Suspense>
        </ErrorBoundary>
      </div>
    </SearchProvider>
  );
}

export default App;
