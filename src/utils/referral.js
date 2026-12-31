// An ambassador's link (…/courses?ref=SA-XXXXXX): keep the code for 30 days and take it out of the address. The sign-up on
// this site sends the cookie along, and the server saves who brought the new learner (backend: auth.controller.js REFERRAL).
const DAYS = 30;

export const referralLink = (code) => `${window.location.origin}/courses?ref=${encodeURIComponent(code)}`;

// the invitation an ambassador sends on WhatsApp (*…* is bold there)
export function referralMessage({ fullName, ambassadorType, college, referralCode }) {
  const faculty = ambassadorType === "faculty", role = faculty ? "Faculty Ambassador" : "Student Ambassador";
  return [
    "*Invitation to learn with InGage EduTech*",
    faculty ? "Dear Student," : "Dear Friend,",
    `I am ${fullName}, ${role} of InGage EduTech${college ? ` at ${college}` : ""}. I would like to invite you to explore the career-focused courses offered by InGage EduTech.`,
    ["*How to join*", `1. Open this link: ${referralLink(referralCode)}`, "2. Create your account and choose a course.", `3. Enter the referral code *${referralCode}* when you register for the course.`].join("\n"),
    "Please feel free to contact me if you need any help.",
    `Regards,\n${fullName}\n${role}, InGage EduTech`,
  ].join("\n\n");
}

export function keepReferral() {
  const url = new URL(window.location.href);
  const code = (url.searchParams.get("ref") || "").trim().toUpperCase();
  if (!/^[SFC]A-[A-Z0-9]{6}$/.test(code)) return;
  const secure = url.protocol === "https:" ? "; Secure" : "";
  document.cookie = `ig_ref=${code}; Path=/; Max-Age=${DAYS * 86400}; SameSite=Lax${secure}`;
  url.searchParams.delete("ref");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}
