import React from "react";
import ReactDOM from "react-dom/client";
import "./i18n/i18n";
import App from "./App.jsx";
import "./index.css";
import { keepReferral } from "./utils/referral";

keepReferral(); // opened with an ambassador's link

// Student invite link (sent from Admin after the fee payment is verified): the backend returns here with one-time sign-in
// login cookie set and #signed_in=1&type=… in the address. Keep that for the portal's "Create your password" page (public/lms,
// student-invite.js reads sessionStorage "sf_invite"), take them out of the address and open /set-password.
(() => {
  const h = window.location.hash || "";
  if (!/signed_in=|access_token=|error_description=/.test(h)) return;
  try {
    sessionStorage.setItem("sf_invite", h.slice(1));
  } catch {
    /* storage blocked */
  }
  window.history.replaceState(null, "", "/set-password");
})();

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
