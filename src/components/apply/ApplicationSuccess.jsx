import { CheckCircle2, ArrowRight, Home, Mail } from "lucide-react";
import "./ApplicationSuccess.css";

export default function ApplicationSuccess({
  submissionData,
  onExploreMore,
  onNavigateHome,
}) {
  const oppTitle = submissionData?.opportunity?.title || "Career Opportunity";
  const candidateName = submissionData?.candidate?.fullName || "Candidate";
  const viaEmail = submissionData?.via === "email";

  return (
    <div className="application-modal-overlay" role="dialog" aria-modal="true">
      <div className="application-success-dialog">
        <div className="success-badge-top">
          <div className="success-icon-halo">
            <CheckCircle2 size={36} className="text-green success-checkmark" />
          </div>
        </div>

        <span className="success-eyebrow">
          {viaEmail ? "ONE LAST STEP" : "SUBMISSION CONFIRMED"}
        </span>

        <h2 className="success-main-title">{viaEmail ? "SEND THE EMAIL" : "APPLICATION RECEIVED"}</h2>

        {viaEmail ? (
          <p className="success-lead-text">
            Thank you, <strong>{candidateName}</strong>. Your email app has opened with your application for{" "}
            <strong>{oppTitle}</strong>. Attach your resume and press <strong>Send</strong> to complete it.
          </p>
        ) : (
          <p className="success-lead-text">
            Thank you, <strong>{candidateName}</strong>. Your application for <strong>{oppTitle}</strong> has been submitted successfully.
          </p>
        )}

        {/* Status Checkpoints */}
        {viaEmail ? (
          <div className="success-checklist-box">
            <div className="success-check-row">
              <Mail size={16} className="text-green" />
              <span>Nothing opened? Email your resume to us directly from the Contact page.</span>
            </div>
          </div>
        ) : (
        <div className="success-checklist-box">
          <div className="success-check-row">
            <CheckCircle2 size={16} className="text-green" />
            <span>Application sent to our recruiting team</span>
          </div>
          <div className="success-check-row">
            <CheckCircle2 size={16} className="text-green" />
            <span>Our technical recruiting team will review your profile</span>
          </div>
        </div>
        )}

        {/* Action Buttons */}
        <div className="success-actions-row">
          <button
            type="button"
            className="btn btn-primary btn-success-primary"
            onClick={onExploreMore}
            aria-label="Explore more opportunities"
          >
            <span>Explore More Opportunities</span>
            <ArrowRight size={15} />
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-success-secondary"
            onClick={onNavigateHome}
            aria-label="Return to homepage"
          >
            <Home size={15} />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
}
