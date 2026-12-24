// Course cards, course pages, the header's course menu and the coupon box
import { API } from "../../api/apiEndpoints";
import { get, getShared, KEEP_MS } from "../../api/apiClient";
import { share } from "../../utils/sharedCache";
import { loadMock } from "../loadMock";
import { layoutService } from "./layout.service";

// Portal courses under the menu headings. A course whose category has no heading goes under "More courses".
function groupCourses(courses, headings) {
  const open = courses.filter((c) => !c.comingSoon);
  const known = new Set(headings.flatMap((h) => h.categories));
  return [
    ...headings.map((h) => ({ title: h.title, courses: open.filter((c) => h.categories.includes(c.category)) })),
    { title: "More courses", courses: open.filter((c) => !known.has(c.category)) },
  ].filter((group) => group.courses.length);
}

async function loadPortalMenu() {
  const [courses, { courseMenuGroups }] = await Promise.all([getShared(API.portalCourses()), layoutService.getContent()]);
  return { courseGroups: groupCourses(courses, courseMenuGroups), comingSoon: courses.filter((c) => c.comingSoon) };
}

export const courseService = {
  // mock: src/mocks/course.mock.json, the parts every course page shares
  getContent: () => loadMock("course", () => import("../../mocks/course.mock.json")),
  // backend: collection courses. type: portal (project-based) | google | jobRole
  getCourses: (type) => getShared(API.courses(), { params: { type } }),
  // the learning portal's courses: { courseNumber, title, category, comingSoon?, learningStartsOn? }
  getPortalCourses: () => getShared(API.portalCourses()),
  // null when there is no such course
  getCourse: (slug) => getShared(API.course(slug), { missingAsNull: true }),
  // header menu: the learning portal's courses (collection courses) under the headings of src/mocks/layout.mock.json.
  // Its Google list is getCourses("google"), the same answer the Google pages use.
  getPortalMenu: () => share("portalMenu", loadPortalMenu, KEEP_MS),
  // backend: collection coupons
  checkCoupon: (code, course) => get(API.coupon(code, course)),
};
