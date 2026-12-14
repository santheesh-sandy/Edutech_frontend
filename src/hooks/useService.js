// Gives a component the answer of a service, from a mock file or from the backend alike:
//   const { hero } = useService(aboutService.getContent);
//   const jobs = useService(careersService.getJobs);
//   const course = useService(courseService.getCourse, slug);
// While it loads, the nearest <Suspense> shows its loader; when it fails, the nearest <ErrorBoundary> shows "Try again".
import { use, useMemo } from "react";

export const useService = (load, arg) => use(useMemo(() => load(arg), [load, arg]));
