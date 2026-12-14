// What every page shares: the footer and the headings of the header menu
import { loadMock } from "../loadMock";

export const layoutService = {
  // mock: src/mocks/layout.mock.json
  getContent: () => loadMock("layout", () => import("../../mocks/layout.mock.json")),
};
