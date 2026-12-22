// Shared delivery for every enquiry / application form on the site.
//
// With VITE_API_URL (the InGage backend, e.g. https://api.ingageedutech.com) every form is saved on the backend
// (POST /api/forms → MongoDB, staff get an email; a program registration also gets a CCAvenue payment link).
//
// Set VITE_FORM_ENDPOINT (and VITE_FORM_ACCESS_KEY if your provider needs one) at build
// time to POST submissions to a form backend such as Formspree, Getform or Web3Forms.
// Without an endpoint the form falls back to opening the visitor's email app with a
// pre-filled message, so enquiries are never silently dropped.
import { CONTACT_EMAIL } from "../config/site";
import { API, API_URL } from "../api/apiEndpoints";

const ENDPOINT = (import.meta.env.VITE_FORM_ENDPOINT || "").trim();
const ACCESS_KEY = (import.meta.env.VITE_FORM_ACCESS_KEY || "").trim();
// forms are saved on the InGage backend (MongoDB): VITE_API_URL, or the site's own address (nginx passes /api on)
export const USE_API = Boolean(API_URL || !ENDPOINT);

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ""));
    r.onerror = () => reject(r.error || new Error("Could not read the file"));
    r.readAsDataURL(file);
  });
}

async function submitToApi({ type, subject, fields, file }) {
  const clean = {};
  for (const [label, value] of Object.entries(fields)) {
    const text = String(value ?? "").trim();
    if (text) clean[label] = text;
  }
  const body = { type, subject, page: window.location.pathname, fields: clean };
  if (file) body.attachment = { name: file.name, type: file.type, data: await fileToBase64(file) };
  const res = await fetch(API_URL + API.forms(), {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(json.message || `Submission failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return { via: "endpoint", id: json.id, payUrl: json.payment?.payUrl || "", amount: json.payment?.amount };
}

export { CONTACT_EMAIL };
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const DOCUMENT_EXTENSIONS = [".pdf", ".doc", ".docx"];
export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const PHONE_PATTERN = /^\+?[0-9\s\-()]{7,20}$/;

// Keeps mailto: links under the length most mail clients accept.
const MAILTO_BODY_LIMIT = 1800;

export function isValidEmail(value) {
  return EMAIL_PATTERN.test(String(value || "").trim());
}

export function isValidPhone(value) {
  const v = String(value || "").trim();
  return PHONE_PATTERN.test(v) && v.replace(/\D/g, "").length >= 7;
}

// Only plain http(s) links are accepted for portfolio / LinkedIn fields.
export function isSafeHttpUrl(value) {
  const v = String(value || "").trim();
  if (!v) return true;
  try {
    const url = new URL(/^https?:\/\//i.test(v) ? v : `https://${v}`);
    return (url.protocol === "https:" || url.protocol === "http:") && url.hostname.includes(".");
  } catch {
    return false;
  }
}

// Returns an error message, or "" when the file is acceptable.
export function validateUpload(file, { extensions = DOCUMENT_EXTENSIONS, maxBytes = MAX_UPLOAD_BYTES } = {}) {
  if (!file) return "";
  const name = file.name.toLowerCase();
  if (!extensions.some((ext) => name.endsWith(ext))) {
    return `Please upload a ${extensions.map((e) => e.slice(1).toUpperCase()).join(", ")} file.`;
  }
  if (file.size > maxBytes) {
    return `File must be under ${Math.round(maxBytes / (1024 * 1024))}MB.`;
  }
  return "";
}

function buildMailto(subject, fields, file) {
  const lines = Object.entries(fields)
    .filter(([, v]) => String(v ?? "").trim())
    .map(([label, v]) => `${label}: ${String(v).trim()}`);
  if (file) lines.push(`Attachment: ${file.name} (please attach this file before sending)`);
  let body = lines.join("\n");
  if (body.length > MAILTO_BODY_LIMIT) body = `${body.slice(0, MAILTO_BODY_LIMIT)}…`;
  return `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/**
 * Deliver a form submission.
 * @param {object} opts
 * @param {string} [opts.type]  contact | apply | career | internship | course_enquiry | coe | program_registration
 * @param {string} opts.subject  Email / notification subject line
 * @param {Record<string, string>} opts.fields  Human-readable label -> value
 * @param {File|null} [opts.file]  Optional attachment
 * @param {string} [opts.honeypot]  Value of the hidden anti-spam field
 * @returns {Promise<{ via: "endpoint" | "email", payUrl?: string, amount?: number }>}
 */
export async function submitForm({ type = "other", subject, fields, file = null, honeypot = "" }) {
  // Bots fill every field, including the hidden one. Pretend success and drop it.
  if (honeypot) return { via: "endpoint" };

  if (USE_API) return submitToApi({ type, subject, fields, file });

  if (!ENDPOINT) {
    window.location.href = buildMailto(subject, fields, file);
    return { via: "email" };
  }

  const body = new FormData();
  if (ACCESS_KEY) body.append("access_key", ACCESS_KEY);
  body.append("subject", subject);
  body.append("_subject", subject);
  for (const [label, value] of Object.entries(fields)) {
    const text = String(value ?? "").trim();
    if (text) body.append(label, text);
  }
  if (file) body.append("attachment", file, file.name);

  const res = await fetch(ENDPOINT, {
    method: "POST",
    body,
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Submission failed (${res.status})`);
  }
  return { via: "endpoint" };
}

export const SUBMIT_ERROR_MESSAGE = `We couldn't send your details right now. Please try again, or email us at ${CONTACT_EMAIL}.`;
