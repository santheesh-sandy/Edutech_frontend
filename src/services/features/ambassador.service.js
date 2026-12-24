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
  // the learner who is logged in on this browser: the same answers as google (join: also phone and college)
  learner: async (ambassadorType) => {
    const open = () => send("POST", API.ambassador("learner-login"), { ambassadorType });
    try {
      return await open();
    } catch (error) {
      if (error.status !== 401) throw error;
    }
    // the short login token ran out: renewed while the login itself is still good
    try {
      await send("POST", API.refreshSession);
    } catch (error) {
      if (error.status === 401) error.message = "Your learner login has ended. Please log in to your dashboard, then come back here.";
      throw error;
    }
    return open();
  },
  logout: () => send("POST", API.ambassador("logout")),
  forgotPassword: (email) => send("POST", API.ambassador("forgot-password"), { email, pageUrl: pageUrl() }),
  resetPassword: (token, password) => send("POST", API.ambassador("reset-password"), { token, password }),
};
