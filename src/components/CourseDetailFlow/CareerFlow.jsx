import React from "react";
import { ArrowRight } from "lucide-react";

export default function CareerFlow({ data, onEnrollClick }) {
  if (!data?.careerFlow?.steps) return null;
  const { heading, subtitle, steps, ctaText } = data.careerFlow;

  const handleCtaClick = () => {
    if (onEnrollClick) {
      onEnrollClick();
    } else {
      const el = document.getElementById("pricing-section") || document.querySelector(".pricing-sidebar");
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  };

  return (
    <section className="cdf-section cdf-career-flow-dark" id="career-flow">
      <div className="cdf-container">
        <div className="cdf-section-header cdf-header-light">
          <span className="cdf-section-eyebrow cdf-eyebrow-accent">STRUCTURED PATHWAY</span>
          <h2 className="cdf-section-title">{heading || "COMPLETE YOUR CAREER FLOW"}</h2>
          <p className="cdf-section-subtitle">
            {subtitle || "Move from learning to practical skills, portfolio projects, credentials, and career opportunities."}
          </p>
        </div>

        <div className="cdf-flow-steps-grid">
          {steps.map((step, idx) => (
            <div key={idx} className="cdf-flow-step-card">
              <div className="cdf-step-top-row">
                <span className="cdf-step-number">{step.number}</span>
                {idx < steps.length - 1 && (
                  <div className="cdf-step-connector-line" aria-hidden="true" />
                )}
              </div>

              <span className="cdf-step-label">{step.label}</span>
              <h3 className="cdf-step-title">{step.title}</h3>
              <p className="cdf-step-desc">{step.description}</p>
            </div>
          ))}
        </div>

        <div className="cdf-flow-cta-wrapper">
          <button
            type="button"
            className="cdf-flow-cta-btn"
            onClick={handleCtaClick}
            aria-label={`${ctaText || "Continue Your Journey"} - Enroll now`}
          >
            <span>{ctaText || "Continue Your Journey"}</span>
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
