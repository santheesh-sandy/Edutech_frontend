// Contact page (its form is sent by src/utils/formSubmit.js)
import { loadMock } from "../loadMock";

export const contactService = {
  // mock: src/mocks/contact.mock.json
  getContent: () => loadMock("contact", () => import("../../mocks/contact.mock.json")),
};
