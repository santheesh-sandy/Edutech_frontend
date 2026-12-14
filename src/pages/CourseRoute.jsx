import { useEffect } from "react";
import { useService } from "../hooks/useService";
import { courseService } from "../services";
import { setPageMeta } from "../utils/pageMeta";
import CourseDetailPage from "./CourseDetailPage";
import ProjectBasedCourseDetailPage from "./ProjectBasedCourseDetailPage";
import NotFound from "./NotFound";

// /courses/<slug> and /courses/project-based/<slug>: load the course, then show the page for its type
export default function CourseRoute({ slug, onNavigate }) {
  const course = useService(courseService.getCourse, slug.replace(/^project-based\//, ""));

  useEffect(() => {
    setPageMeta(`${course ? course.programTitle || course.title : "Page Not Found"} | InGage EduTech`, !course);
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [course]);

  if (!course) return <NotFound onNavigate={onNavigate} />;
  const Page = course.courseType === "portal" ? ProjectBasedCourseDetailPage : CourseDetailPage;
  return <Page key={course.slug} course={course} onNavigate={onNavigate} />;
}
