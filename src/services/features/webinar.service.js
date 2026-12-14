// Webinar page
import { loadMock } from "../loadMock";

export const webinarService = {
  // mock: src/mocks/webinar.mock.json
  getContent: () => loadMock("webinar", () => import("../../mocks/webinar.mock.json")),
};
