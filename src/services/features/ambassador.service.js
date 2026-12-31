// Student and Faculty Ambassadors: their own login, the referral link and the members who joined with it
import { get, send } from "../../api/apiClient";
import { API } from "../../api/apiEndpoints";

const pageUrl = () => window.location.origin + window.location.pathname;

export const ambassadorService = {
  // the ambassador who is logged in, or null
  me: () => get(API.ambassador("me")).catch((error) => {
    if (error.status === 401) return null;
    throw error;
  }),
  members: () => get(API.ambassador("members")),
  join: (form) => send("POST", API.ambassador("join"), form),
  login: (form) => send("POST", API.ambassador("login"), form),
  // logged in, or { join: { email, fullName, joinToken } } when there is no account yet
  google: (form) => send("POST", API.ambassador("google-login"), form),
  logout: () => send("POST", API.ambassador("logout")),
  forgotPassword: (email) => send("POST", API.ambassador("forgot-password"), { email, pageUrl: pageUrl() }),
  resetPassword: (token, password) => send("POST", API.ambassador("reset-password"), { token, password }),
};
