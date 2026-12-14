// Careers page
import { API } from "../../api/apiEndpoints";
import { getShared } from "../../api/apiClient";
import { loadMock } from "../loadMock";

export const careersService = {
  // mock: src/mocks/careers.mock.json
  getContent: () => loadMock("careers", () => import("../../mocks/careers.mock.json")),
  // backend: collection jobOpenings
  getJobs: () => getShared(API.jobs(), { params: { listingType: "career", size: 100 } }),
};
