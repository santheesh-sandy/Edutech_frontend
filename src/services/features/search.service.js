// The website search box
import { API } from "../../api/apiEndpoints";
import { get } from "../../api/apiClient";
import content from "../../mocks/search.mock.json";

export const searchService = {
  // mock: src/mocks/search.mock.json
  quickSuggestions: content.quickSuggestions,
  // backend: collection searchEntries
  search: (q, signal) => get(API.search(), { q }, signal),
};
