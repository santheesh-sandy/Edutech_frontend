import { share } from "../utils/sharedCache";

// The content of one src/mocks file. It is its own small download, made once, when a page first needs it:
//   loadMock("about", () => import("../../mocks/about.mock.json"))
export const loadMock = (name, load) => share(`mock:${name}`, () => load().then((file) => file.default), Infinity);
