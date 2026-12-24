// "Continue with Google" on the website: Google's own popup, which gives an access token for the backend to check.
// (The learning portal has its own copy of this step in portal/public/api-client.js: it is a separate page without modules.)
import { get } from "../api/apiClient";
import { API } from "../api/apiEndpoints";

const SCRIPT = "https://accounts.google.com/gsi/client";
let ready = null;

const loadScript = () => new Promise((done, failed) => {
  if (window.google?.accounts?.oauth2) return done();
  const script = Object.assign(document.createElement("script"), { src: SCRIPT, async: true, onload: done });
  script.onerror = () => { script.remove(); failed(new Error("Google could not be loaded")); };
  document.head.append(script);
  return undefined;
});

// Google's client ID once its script is loaded, or null when Google sign-in is off or cannot be reached.
// Called before the click, so that the browser lets the popup open.
export function prepareGoogle() {
  ready ||= get(API.loginOptions())
    .then(async ({ googleClientId }) => {
      if (googleClientId) await loadScript();
      return googleClientId || null;
    })
    .catch(() => {
      ready = null; // asked again next time
      return null;
    });
  return ready;
}

// opens the popup; resolves to the access token, or null when the person closes it
export const googleAccessToken = (clientId) => new Promise((done, failed) => {
  window.google.accounts.oauth2.initTokenClient({
    client_id: clientId,
    scope: "openid email profile",
    prompt: "select_account",
    callback: (answer) => done(answer?.access_token || null),
    error_callback: (error) => (error?.type === "popup_closed" ? done(null) : failed(new Error("Google could not open. Please allow pop-ups for this site and try again."))),
  }).requestAccessToken();
});
