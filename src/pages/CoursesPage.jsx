import LearningPortal from "../components/Courses/LearningPortal";
import "./CoursesPage.css";

// Courses page: the InGage learning portal (same app as skillingwithingage.com) — landing, courses, course details,
// student log in / sign up, My Learning, Admin, internships & jobs and the AI chatbot. Its menu and Log in / Log out
// are shown in the site header (Navbar.jsx), so the page has one header.
export default function CoursesPage() {
  return (
    <div className="courses-page-root">
      <LearningPortal />
    </div>
  );
}
