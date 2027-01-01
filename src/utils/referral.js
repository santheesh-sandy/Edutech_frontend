// An ambassador's link (…/courses?ref=SA-XXXXXX): keep the code for 30 days and take it out of the address. The sign-up on
// this site sends the cookie along, and the server saves who brought the new learner (backend: auth.controller.js REFERRAL).
const DAYS = 30;

export const referralLink = (code) => `${window.location.origin}/courses?ref=${encodeURIComponent(code)}`;

// the invitation an ambassador sends on WhatsApp, in their own name (the dashboard sends the same words: portal/public/ambassador-tab.js)
export function referralMessage({ fullName, ambassadorType, referralCode }) {
  const faculty = ambassadorType === "faculty", role = faculty ? "Faculty Ambassador" : "Student Ambassador";
  return [
    "🎯 Discover Your Career Path with InGage EduTech!",
    faculty ? "Dear Student," : "Dear Friend,",
    `I'm ${fullName}, ${role} of InGage EduTech.`,
    "Kickstart your Industry-Ready Career Today!",
    "Explore Emerging Career Domains, follow a Structured Career Readiness Pathway, build the skills you need to become industry ready, and avail Internship and Placement Opportunities.",
    "InGage EduTech invites you to take the first step towards your career development!",
    `How to get started:\n1️⃣ Sign up using the link below:\n${referralLink(referralCode)}`,
    "2️⃣ Complete the skill assessment to understand your current strengths and skill gaps.",
    "3️⃣ Based on your assessment results, explore a suitable career guidance and skill-development pathway.",
    "4️⃣ Get personalised guidance from a dedicated InGage career counsellor!",
    "Don't just choose a course. Discover the skills and career pathway that match your potential.",
    "Your next career step starts here! 🚀",
    `Referral Code: ${referralCode}`,
    `Regards,\n${fullName}\n${role} – InGage EduTech`,
  ].join("\n\n");
}

// not wa.me: it turns emojis into question marks
export const referralShareUrl = (me) => `https://api.whatsapp.com/send?text=${encodeURIComponent(referralMessage(me))}`;

export function keepReferral() {
  const url = new URL(window.location.href);
  const code = (url.searchParams.get("ref") || "").trim().toUpperCase();
  if (!/^[SFC]A-[A-Z0-9]{6}$/.test(code)) return;
  const secure = url.protocol === "https:" ? "; Secure" : "";
  document.cookie = `ig_ref=${code}; Path=/; Max-Age=${DAYS * 86400}; SameSite=Lax${secure}`;
  url.searchParams.delete("ref");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
}
