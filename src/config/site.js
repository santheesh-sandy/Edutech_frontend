// Site-wide constants shared by the React app and the static program pages.
export const CONTACT_EMAIL = "noreply@ingageedutech.com";
// Log in happens on this website (the learning portal on /courses), never on another site.
export const PORTAL_LOGIN_URL = "/login";
export const PROGRAMS_PATH = "/google-certified-career-programs/";
export const PROGRAMS_LABEL = "Google Certified Career Programs";

// Business identity shown on the Contact page, legal policies and footers.
// Payment gateways check that these match the KYC documents submitted to them,
// so keep them identical to the company's registration details.
export const COMPANY = {
  brandName: "InGage EduTech",
  // Registered company name exactly as on the Certificate of Incorporation / GST certificate
  legalName: "Ingage Technologies Private Limited",
  address: "KG360 Degree, 7th Floor, A-1 Block, Plot No. 231/1, MGR Salai, Perungudi, Chennai, Tamil Nadu 600096, India",
  city: "Chennai",
  jurisdiction: "Chennai, Tamil Nadu",
  email: CONTACT_EMAIL,
  phone: "+919941656492",
  phoneDisplay: "+91 99416 56492",
  supportHours: "Monday – Saturday, 9:00 AM – 6:30 PM IST",
  // Optional: shown in the footer and policies when filled in
  gstin: "33AACCI7183F1ZN",
  cin: "",
  // Grievance Officer (IT Rules 2011 and Consumer Protection (E-Commerce) Rules 2020)
  grievanceOfficer: {
    name: "",
    designation: "Grievance Officer",
    email: CONTACT_EMAIL,
    phoneDisplay: "+91 99416 56492",
  },
};

// Legal and policy pages (payment gateways review these before approving a merchant)
export const POLICY_LINKS = [
  { key: "privacy", label: "Privacy Policy", shortLabel: "Privacy", path: "/privacy-policy" },
  { key: "terms", label: "Terms & Conditions", shortLabel: "Terms", path: "/terms-and-conditions" },
  { key: "refund", label: "Cancellation & Refund Policy", shortLabel: "Refunds", path: "/cancellation-and-refund-policy" },
  { key: "delivery", label: "Shipping & Delivery Policy", shortLabel: "Delivery", path: "/shipping-and-delivery-policy" },
];
