// Shared behaviour for every Google program registration page (vanilla JS).
// Each page sets <body data-program-name="…"> and marks its free-course options with data attributes.
import { submitForm, isValidEmail, SUBMIT_ERROR_MESSAGE, USE_API } from "../utils/formSubmit";

// Online payment (CCAvenue) is off: no payment link after registering; payment details follow by WhatsApp/email.
// VITE_ONLINE_PAY=true switches it back on (the visitor then goes on to pay).
const ONLINE_PAY = String(import.meta.env.VITE_ONLINE_PAY || "").trim() === "true";

// Optional: an online payment page (e.g. a CCAvenue payment link) visitors go to after registering
const PAYMENT_URL = (() => {
  const raw = (import.meta.env.VITE_PROGRAM_PAYMENT_URL || "").trim();
  try {
    return raw && new URL(raw).protocol === "https:" ? raw : "";
  } catch {
    return "";
  }
})();

const COURSE_NAMES = {
  "generative-ai": "Google Generative AI Program",
  "cloud-foundations": "Google Cloud Computing Foundations",
  "cloud-engineering": "Google Cloud Engineering Program",
  "data-analytics": "Google Data Analytics Program",
  "cyber-security": "Google Cyber Security Program",
};

const programName = document.body.dataset.programName || "Google Certified Career Program";
const courseName = (id) => COURSE_NAMES[id] || id;

// ---------------------------------------------------------------------------
// Toast
// ---------------------------------------------------------------------------
let toastTimer;
function showToast(message) {
  const toast = document.getElementById("course-toast");
  const toastMsg = document.getElementById("toast-message");
  if (!toast || !toastMsg) return;
  toastMsg.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

// ---------------------------------------------------------------------------
// Free course picker modal
// ---------------------------------------------------------------------------
const modal = document.getElementById("course-details-modal");
let lastFocused = null;

function openCourseModal() {
  if (!modal) return;
  lastFocused = document.activeElement;
  modal.classList.remove("hidden");
  document.body.style.overflow = "hidden";
  modal.querySelector("button")?.focus();
}

function closeCourseModal() {
  if (!modal || modal.classList.contains("hidden")) return;
  modal.classList.add("hidden");
  document.body.style.overflow = "";
  lastFocused?.focus?.();
}

// ---------------------------------------------------------------------------
// Free course selection (select box, cards and modal buttons stay in sync)
// ---------------------------------------------------------------------------
function selectCourse(courseId) {
  const selectElem = document.getElementById("free-course");
  if (selectElem) selectElem.value = courseId;

  document.querySelectorAll("[data-select-course]").forEach((card) => {
    const isSelected = card.dataset.selectCourse === courseId;
    card.classList.toggle("selected", isSelected);
    card.setAttribute("aria-pressed", String(isSelected));
    const actionBtn = card.querySelector(".action-btn");
    if (actionBtn) actionBtn.textContent = isSelected ? "Selected" : "Select Course";
  });

  const pill = document.getElementById("selected-confirmation-pill");
  const titleSpan = document.getElementById("selected-course-title");
  if (pill && titleSpan) {
    titleSpan.textContent = courseName(courseId);
    pill.classList.remove("hidden");
  }

  clearFormError();
  showToast(`Added: ${courseName(courseId)} (Complimentary Course)`);
}

// ---------------------------------------------------------------------------
// Registration form
// ---------------------------------------------------------------------------
const form = document.getElementById("registration-form");
const errorBox = document.querySelector("[data-form-error]");
const submitBtn = form?.querySelector('button[type="submit"]');
const submitLabel = submitBtn?.querySelector("[data-submit-label]");

function showFormError(message) {
  if (!errorBox) return;
  errorBox.textContent = message;
  errorBox.hidden = false;
}

function clearFormError() {
  if (errorBox) errorBox.hidden = true;
}

function setSubmitting(isSubmitting) {
  if (!submitBtn) return;
  submitBtn.disabled = isSubmitting;
  submitBtn.setAttribute("aria-busy", String(isSubmitting));
  if (submitLabel) {
    submitLabel.textContent = isSubmitting ? "Submitting..." : submitLabel.dataset.idleText;
  }
}

function field(name) {
  return (form?.elements[name]?.value || "").trim();
}

// the fee: what the server charges for this program, else the one printed on the page's button
const pageFee = document.querySelector(".submit-fee-chip")?.textContent.trim() || "";
const feeText = (amount) => (amount > 0 ? `₹${Number(amount).toLocaleString("en-IN")}` : pageFee);

function showSuccess({ via, name, freeCourse, payUrl = "", amount = 0 }) {
  const fee = feeText(amount);
  // the backend's CCAvenue link for this registration wins over a fixed payment page
  const PAY = ONLINE_PAY ? payUrl || PAYMENT_URL : "";
  const panel = document.createElement("div");
  panel.className = "reg-success-panel";
  panel.setAttribute("role", "status");
  panel.tabIndex = -1;

  const icon = document.createElement("div");
  icon.className = "reg-success-icon";
  icon.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

  const title = document.createElement("h3");
  title.className = "reg-success-title";

  const text = document.createElement("p");
  text.className = "reg-success-text";

  if (via === "email") {
    title.textContent = "Almost done – send the email";
    text.textContent = `Your email app has opened with your registration for ${programName} + ${freeCourse}. Press Send to complete your registration.`;
  } else {
    title.textContent = `Registration received, ${name}!`;
    text.textContent = PAY
      ? `Your seat in ${programName} with complimentary ${freeCourse} is reserved. Taking you to the secure ${fee} payment page…`
      : `Your seat in ${programName} with complimentary ${freeCourse} is reserved. Our team will contact you on WhatsApp and email with the ${fee} payment details and next steps.`;
  }
  panel.append(icon, title, text);

  if (PAY) {
    const payLink = document.createElement("a");
    payLink.className = "btn-submit-main reg-success-pay";
    payLink.href = PAY;
    payLink.rel = "noopener";
    payLink.textContent = `Continue to payment – ${fee}`;
    panel.append(payLink);
  }

  form.replaceWith(panel);
  panel.scrollIntoView({ behavior: "smooth", block: "center" });
  panel.focus({ preventScroll: true });

  if (PAY && via !== "email") {
    setTimeout(() => window.location.assign(PAY), 2500);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  if (!form || submitBtn?.disabled) return;
  clearFormError();

  const freeCourseId = field("freeCourse");
  if (!freeCourseId) {
    showFormError("Please select your free course to complete your registration.");
    openCourseModal();
    return;
  }
  if (!isValidEmail(field("email"))) {
    showFormError("Please enter a valid email address.");
    form.elements.email?.focus();
    return;
  }
  if (!/^[6-9]\d{9}$/.test(field("phone"))) {
    showFormError("Please enter a valid 10-digit Indian mobile number.");
    form.elements.phone?.focus();
    return;
  }

  const name = field("fullName");
  const freeCourse = courseName(freeCourseId);
  setSubmitting(true);
  try {
    const { via, payUrl, amount } = await submitForm({
      type: "program_registration",
      subject: `Program Registration – ${programName} – ${name}`,
      honeypot: field("company_website"),
      fields: {
        "Program": programName,
        "Complimentary course": freeCourse,
        "Full name": name,
        "Email": field("email"),
        "WhatsApp number": field("phone"),
        "College / Institution": field("collegeName"),
        "University registration no.": field("regNumber"),
        "Year of study": field("yearOfStudy"),
        "Department": field("department"),
      },
    });
    showSuccess({ via, name, freeCourse, payUrl, amount });
  } catch {
    showFormError(SUBMIT_ERROR_MESSAGE);
    setSubmitting(false);
  }
}

// ---------------------------------------------------------------------------
// Scroll-reveal animations
// ---------------------------------------------------------------------------
function initScrollAnimations() {
  const items = document.querySelectorAll(".scroll-reveal");
  if (!items.length) return;
  const revealAll = () => items.forEach((el) => el.classList.add("is-revealed"));
  if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    revealAll();
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -30px 0px" }
  );
  items.forEach((el) => observer.observe(el));
  setTimeout(revealAll, 1000);
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
function init() {
  initScrollAnimations();

  // Deep link from the programs page: /…/cloud-engineering/#registration-section
  const hashTarget = window.location.hash ? document.getElementById(window.location.hash.slice(1)) : null;
  if (hashTarget) {
    hashTarget.classList.add("is-revealed");
    hashTarget.querySelectorAll(".scroll-reveal").forEach((el) => el.classList.add("is-revealed"));
    setTimeout(() => hashTarget.scrollIntoView({ behavior: "smooth", block: "start" }), 150);
  }

  if (submitLabel) {
    // Without an online payment link the button only registers; payment details follow by WhatsApp/email
    // (with the backend, VITE_API_URL, the payment link comes back with the registration when CCAvenue is set up)
    if (!ONLINE_PAY || (!PAYMENT_URL && !USE_API)) submitLabel.textContent = "Submit Registration";
    submitLabel.dataset.idleText = submitLabel.textContent;
  }

  form?.addEventListener("submit", handleSubmit);
  document.getElementById("free-course")?.addEventListener("change", (e) => {
    if (e.target.value) selectCourse(e.target.value);
  });

  document.querySelectorAll("[data-select-course]").forEach((card) => {
    card.addEventListener("click", (e) => {
      selectCourse(card.dataset.selectCourse);
      // Touch laptops/tablets have no hover, so a tap on the card body also flips it
      if (window.innerWidth > 768 && window.matchMedia("(pointer: coarse)").matches && !e.target.closest(".card-fixed-buttons")) {
        card.classList.toggle("is-swapped");
      }
    });
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectCourse(card.dataset.selectCourse);
      }
    });
  });

  document.querySelectorAll("[data-select-course-close]").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectCourse(btn.dataset.selectCourseClose);
      closeCourseModal();
    });
  });

  document.querySelectorAll("[data-close-modal]").forEach((btn) => btn.addEventListener("click", closeCourseModal));
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) closeCourseModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeCourseModal();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
