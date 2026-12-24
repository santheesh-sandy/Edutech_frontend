// Every backend address the website calls, in one place. Pages never write a URL: they use the services in src/services.
export const API_URL = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, ""); // empty = this site's own address

const part = encodeURIComponent;

export const API = {
  portalCourses: () => "/api/courses",
  courses: () => "/api/website/courses",
  course: (slug) => `/api/website/courses/${part(slug)}`,
  jobs: () => "/api/website/jobs",
  hackathons: () => "/api/website/hackathons",
  search: () => "/api/website/search",
  coupon: (code, course) => `/api/website/coupons/${part(code)}${course ? `?course=${encodeURIComponent(course)}` : ""}`,
  forms: () => "/api/forms",
  loginOptions: () => "/auth/v1/login-options",
  refreshSession: "/auth/v1/refresh-session",
  ambassador: (action) => `/api/ambassador/${action}`,
};
