// Home page
import { loadMock } from "../loadMock";
import hero from "../../mocks/hero.mock.json";

export const homeService = {
  // mock: src/mocks/hero.mock.json, ready at once because the hero is the first thing on screen
  hero,
  // mock: src/mocks/home.mock.json
  getContent: () => loadMock("home", () => import("../../mocks/home.mock.json")),
};
