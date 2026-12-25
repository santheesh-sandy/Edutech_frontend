import { useState, useEffect } from "react";
import { X, MapPin, Briefcase, Clock, CheckCircle2, Send, User, Mail, Phone, Link2, Upload } from "lucide-react";
import Honeypot from "../common/Honeypot";
import {
  submitForm,
  validateUpload,
  isValidEmail,
  isValidPhone,
  isSafeHttpUrl,
  SUBMIT_ERROR_MESSAGE,
} from "../../utils/formSubmit";
import "./JobDetailModal.css";

export default function JobDetailModal({ job, onClose }) {
  const [showApplyForm, setShowApplyForm] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    portfolio: "",
    note: "",
    resumeFile: null,
  });
  const [submitVia, setSubmitVia] = useState("endpoint");
  const [submitError, setSubmitError] = useState("");
  const [honeypot, setHoneypot] = useState("");

  // Handle escape key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    // Prevent body scroll when modal is open
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [onClose]);

  if (!job) return null;

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const fileError = validateUpload(file);
    setSubmitError(fileError);
    if (fileError) {
      e.target.value = "";
      setFormData((prev) => ({ ...prev, resumeFile: null }));
      return;
    }
    setFormData((prev) => ({ ...prev, resumeFile: file }));
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setSubmitError("");
    if (!isValidEmail(formData.email)) return setSubmitError("Please enter a valid email address.");
    if (!isValidPhone(formData.phone)) return setSubmitError("Please enter a valid phone number.");
    if (!isSafeHttpUrl(formData.portfolio)) return setSubmitError("Please enter a valid https:// portfolio link.");
    setIsSubmitting(true);
    try {
      const { via } = await submitForm({
        type: "career",
        subject: `Job Application – ${job.title} – ${formData.fullName}`,
        honeypot,
        file: formData.resumeFile,
        fields: {
          "Role": job.title,
          "Department": job.department,
          "Name": formData.fullName,
          "Email": formData.email,
          "Phone": formData.phone,
          "Portfolio / LinkedIn": formData.portfolio,
          "Note": formData.note,
        },
      });
      setSubmitVia(via);
      setFormSubmitted(true);
    } catch {
      setSubmitError(SUBMIT_ERROR_MESSAGE);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="job-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-job-title"
    >
      <div
        className="job-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="job-modal-header">
          <div className="modal-header-text">
            <div className="modal-badge-row">
              <span className="modal-dept-pill">{job.department}</span>
              <span className="modal-level-pill">{job.level}</span>
            </div>
            <h2 id="modal-job-title" className="modal-job-title">
              {job.title}
            </h2>
            <div className="modal-meta-row">
              <span className="modal-meta-item">
                <MapPin size={15} /> {job.location}
              </span>
              <span className="modal-meta-item">
                <Briefcase size={15} /> {job.type}
              </span>
              <span className="modal-meta-item">
                <Clock size={15} /> {job.experience}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close job details modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="job-modal-body">
          {!showApplyForm ? (
            <div className="job-modal-details-view">
              {/* About the role */}
              <div className="job-detail-block">
                <h3 className="job-detail-section-title">About the Role</h3>
                <p className="job-detail-text">{job.about}</p>
              </div>

              {/* Responsibilities */}
              <div className="job-detail-block">
                <h3 className="job-detail-section-title">Key Responsibilities</h3>
                <ul className="job-detail-bullets">
                  {job.responsibilities.map((resp, idx) => (
                    <li key={idx}>
                      <CheckCircle2 size={16} className="bullet-icon text-green" />
                      <span>{resp}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Requirements */}
              <div className="job-detail-block">
                <h3 className="job-detail-section-title">Requirements & Qualifications</h3>
                <ul className="job-detail-bullets">
                  {job.requirements.map((req, idx) => (
                    <li key={idx}>
                      <CheckCircle2 size={16} className="bullet-icon text-navy" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Skills Tags */}
              <div className="job-detail-block">
                <h3 className="job-detail-section-title">Required Skills & Technologies</h3>
                <div className="job-skills-tags-wrap">
                  {job.skills.map((skill, idx) => (
                    <span key={idx} className="job-skill-chip">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : formSubmitted ? (
            /* Application Success State */
            <div className="job-apply-success">
              <div className="success-icon-wrap">
                <CheckCircle2 size={36} className="text-green" />
              </div>
              <h3 className="success-title">{submitVia === "email" ? "Almost Done!" : "Application Submitted!"}</h3>
              {submitVia === "email" ? (
                <p className="success-desc">
                  Your email app has opened with your application for <strong>{job.title}</strong>. Attach your resume and press <strong>Send</strong> to complete it.
                </p>
              ) : (
                <p className="success-desc">
                  Thank you for applying for <strong>{job.title}</strong> at InGage. Our talent team will review your profile and reach out within 2–3 business days.
                </p>
              )}
              <button
                type="button"
                className="btn btn-navy"
                onClick={onClose}
              >
                Close Window
              </button>
            </div>
          ) : (
            /* Application Form */
            <form className="job-apply-form" onSubmit={handleApplySubmit}>
              <Honeypot value={honeypot} onChange={setHoneypot} />
              <h3 className="apply-form-title">Apply for {job.title}</h3>
              <p className="apply-form-sub">
                Fill in your details below to express your interest directly to our engineering hiring team.
              </p>

              <div className="apply-grid">
                <div className="apply-field">
                  <label htmlFor="apply-name">Full Name *</label>
                  <div className="apply-input-wrap">
                    <User size={16} className="apply-icon" />
                    <input
                      id="apply-name"
                      name="fullName"
                      type="text"
                      required
                      placeholder="e.g. Arun Kumar"
                      maxLength={120}
                      autoComplete="name"
                      value={formData.fullName}
                      onChange={handleFormChange}
                    />
                  </div>
                </div>

                <div className="apply-field">
                  <label htmlFor="apply-email">Email Address *</label>
                  <div className="apply-input-wrap">
                    <Mail size={16} className="apply-icon" />
                    <input
                      id="apply-email"
                      name="email"
                      type="email"
                      required
                      placeholder="arun@example.com"
                      maxLength={254}
                      autoComplete="email"
                      value={formData.email}
                      onChange={handleFormChange}
                    />
                  </div>
                </div>

                <div className="apply-field">
                  <label htmlFor="apply-phone">Phone Number *</label>
                  <div className="apply-input-wrap">
                    <Phone size={16} className="apply-icon" />
                    <input
                      id="apply-phone"
                      name="phone"
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      maxLength={20}
                      autoComplete="tel"
                      value={formData.phone}
                      onChange={handleFormChange}
                    />
                  </div>
                </div>

                <div className="apply-field">
                  <label htmlFor="apply-portfolio">LinkedIn / GitHub / Portfolio URL</label>
                  <div className="apply-input-wrap">
                    <Link2 size={16} className="apply-icon" />
                    <input
                      id="apply-portfolio"
                      name="portfolio"
                      type="url"
                      placeholder="https://linkedin.com/in/..."
                      maxLength={300}
                      value={formData.portfolio}
                      onChange={handleFormChange}
                    />
                  </div>
                </div>

                <div className="apply-field full-width">
                  <label htmlFor="apply-resume">Attach Resume / CV (PDF, DOCX up to 10MB)</label>
                  <div className="apply-input-wrap" style={{ padding: "8px 12px", background: "#f8fafc", border: "1px dashed #cbd5e1", borderRadius: "8px" }}>
                    <Upload size={16} className="apply-icon" style={{ color: "#15428F" }} />
                    <input
                      id="apply-resume"
                      type="file"
                      accept=".pdf,.doc,.docx"
                      onChange={handleFileChange}
                      style={{ fontSize: "13px", cursor: "pointer", width: "100%" }}
                    />
                  </div>
                  {formData.resumeFile && (
                    <span style={{ fontSize: "12px", color: "#059669", fontWeight: 600, display: "inline-flex", alignItems: "center", gap: "4px", marginTop: "4px" }}>
                      <CheckCircle2 size={13} /> Selected: {formData.resumeFile.name} ({(formData.resumeFile.size / 1024).toFixed(1)} KB)
                    </span>
                  )}
                </div>

                <div className="apply-field full-width">
                  <label htmlFor="apply-note">Brief Note / Experience Summary</label>
                  <textarea
                    id="apply-note"
                    name="note"
                    rows="3"
                    placeholder="Tell us briefly why you're interested in this role and your key technical highlights..."
                    maxLength={2000}
                    value={formData.note}
                    onChange={handleFormChange}
                  />
                </div>
              </div>

              {submitError && (
                <p role="alert" style={{ color: "#b91c1c", fontSize: 13, fontWeight: 600, margin: "4px 0 10px" }}>
                  {submitError}
                </p>
              )}

              <div className="apply-form-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowApplyForm(false)}
                >
                  ← Back to Details
                </button>
                <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                  {isSubmitting ? "Submitting Application..." : "Submit Application"} <Send size={15} />
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Modal Footer (when in detail view) */}
        {!showApplyForm && (
          <div className="job-modal-footer">
            <div className="modal-footer-info">
              <span>Looking to join immediately? Reach out directly to <strong>noreply@ingageedutech.com</strong></span>
            </div>
            <div className="modal-footer-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={onClose}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary modal-apply-btn"
                onClick={() => setShowApplyForm(true)}
              >
                Apply for this Position →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
