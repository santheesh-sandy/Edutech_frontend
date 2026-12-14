// Apply page
import { API } from "../../api/apiEndpoints";
import { getShared } from "../../api/apiClient";
import { loadMock } from "../loadMock";

export const applyService = {
  // mock: src/mocks/apply.mock.json
  getContent: () => loadMock("apply", () => import("../../mocks/apply.mock.json")),
  // backend: collection jobOpenings
  getJobs: () => getShared(API.jobs(), { params: { listingType: "apply", size: 100 } }),
};
