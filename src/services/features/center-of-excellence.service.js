// Center of Excellence page
import { loadMock } from "../loadMock";

export const centerOfExcellenceService = {
  // mock: src/mocks/center-of-excellence.mock.json
  getContent: () => loadMock("center-of-excellence", () => import("../../mocks/center-of-excellence.mock.json")),
};
