// Privacy, Terms, Refund and Delivery pages
import { loadMock } from "../loadMock";

const FILES = {
  privacy: () => import("../../mocks/policies/privacy.mock.json"),
  terms: () => import("../../mocks/policies/terms.mock.json"),
  refund: () => import("../../mocks/policies/refund.mock.json"),
  delivery: () => import("../../mocks/policies/delivery.mock.json"),
};

export const policyService = {
  // mock: src/mocks/policies/<policyKey>.mock.json
  getPolicy: (policyKey) => loadMock(`policies/${policyKey}`, FILES[policyKey]),
};
