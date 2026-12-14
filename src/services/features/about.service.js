// About page
import { loadMock } from "../loadMock";

export const aboutService = {
  // mock: src/mocks/about.mock.json
  getContent: () => loadMock("about", () => import("../../mocks/about.mock.json")),
};
