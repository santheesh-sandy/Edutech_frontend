// Hackathons page
import { API } from "../../api/apiEndpoints";
import { getShared } from "../../api/apiClient";

export const hackathonService = {
  // backend: collection hackathons → { active, previous }
  getHackathons: () => getShared(API.hackathons()),
};
