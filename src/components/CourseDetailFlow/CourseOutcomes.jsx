import React from "react";
import { CheckCircle2 } from "lucide-react";

// Official Brand & Capability Vector Logos for Outcomes
function OutcomeBrandLogo({ text, size = 22 }) {
  const norm = (text || "").toLowerCase();

  // 1. Google Gemini / Vertex AI / Generative AI SDKs
  if (
    norm.includes("gemini") ||
    norm.includes("vertex ai") ||
    norm.includes("generative ai")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <defs>
          <linearGradient id={`geminiOutcomeGrad-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E88E5" />
            <stop offset="35%" stopColor="#7C3AED" />
            <stop offset="70%" stopColor="#C026D3" />
            <stop offset="100%" stopColor="#F43F5E" />
          </linearGradient>
        </defs>
        <path
          d="M12 2C12 7.52 7.52 12 2 12C7.52 12 12 16.48 12 22C12 16.48 16.48 12 22 12C16.48 12 12 7.52 12 2Z"
          fill={`url(#geminiOutcomeGrad-${size})`}
        />
        <circle cx="18.5" cy="5.5" r="1.5" fill="#38BDF8" />
      </svg>
    );
  }

  // 2. Google Cloud / GCP / Compute Engine
  if (
    norm.includes("google cloud") ||
    norm.includes("cloud computing") ||
    norm.includes("provision") ||
    norm.includes("cloud console")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <path d="M14.75 7.8c-.4-.2-.8-.3-1.3-.3-1.4 0-2.6.9-2.9 2.2-.6.1-1.1.4-1.5.8-.4.5-.6 1.1-.6 1.7 0 1.5 1.2 2.7 2.7 2.7h6.6c1.4 0 2.5-1.1 2.5-2.5 0-1.3-1-2.4-2.3-2.5-.3-1.2-1.4-2.1-2.6-2.1h-.6z" fill="#4285F4" />
        <path d="M14.75 7.8c-.4-.2-.8-.3-1.3-.3-.8 0-1.5.3-2.1.7l2.2 2.2c.2 0 .3 0 .5 0 1 0 1.8.8 1.8 1.8 0 .2 0 .3 0 .5l1.5 1.5c.6-.4 1-1.2 1-2 0-1.3-1-2.4-2.3-2.5-.4-1-1.3-1.9-2.6-1.9z" fill="#EA4335" />
        <path d="M7.7 10.7c-.6 1.2-.6 2.6 0 3.8l2.2-2.2c-.2-.3-.4-.7-.6-1.1l-1.6-.5z" fill="#FBBC05" />
        <path d="M7.7 14.5c.4.8 1 1.3 1.8 1.6l1.8-1.8c-.2-.1-.5-.2-.7-.4l-2.9.6z" fill="#34A853" />
      </svg>
    );
  }

  // 3. Terraform IaC
  if (norm.includes("terraform")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <polygon points="14.7 9 20 12 20 6 14.7 3" fill="#844FBA" />
        <polygon points="8.7 12.5 14 15.5 14 9.5 8.7 6.5" fill="#5C4EE5" />
        <polygon points="8.7 19.5 14 22.5 14 16.5 8.7 13.5" fill="#5C4EE5" />
        <polygon points="2.7 9 8 12 8 6 2.7 3" fill="#00BC7F" />
      </svg>
    );
  }

  // 4. Kubernetes / Containers / Workloads
  if (norm.includes("kubernetes") || norm.includes("workload") || norm.includes("cluster")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <polygon points="12 2 21 7.2 21 16.8 12 22 3 16.8 3 7.2" fill="#326CE5" />
        <circle cx="12" cy="12" r="3.2" fill="#FFFFFF" />
        <line x1="12" y1="5.5" x2="12" y2="8.8" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="12" y1="15.2" x2="12" y2="18.5" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="6.5" y1="8.8" x2="9.3" y2="10.4" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="14.7" y1="13.6" x2="17.5" y2="15.2" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="6.5" y1="15.2" x2="9.3" y2="13.6" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="14.7" y1="10.4" x2="17.5" y2="8.8" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 5. RAG Pipelines / Vector Search / Retrieval
  if (norm.includes("rag") || norm.includes("vector search") || norm.includes("retrieval")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <rect x="4" y="3" width="12" height="16" rx="2" fill="#6366F1" />
        <rect x="8" y="7" width="12" height="14" rx="2" fill="#818CF8" fillOpacity="0.8" />
        <circle cx="16" cy="16" r="3.5" fill="#F59E0B" />
        <line x1="18.5" y1="18.5" x2="21" y2="21" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  }

  // 6. AI Agents / Function Calling / Tool Use / Prompting
  if (
    norm.includes("agent") ||
    norm.includes("function calling") ||
    norm.includes("prompt")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <rect x="3" y="4" width="18" height="16" rx="3" fill="#7C3AED" />
        <circle cx="8.5" cy="10" r="1.8" fill="#FFFFFF" />
        <circle cx="15.5" cy="10" r="1.8" fill="#FFFFFF" />
        <path d="M8 15h8" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        <line x1="12" y1="1" x2="12" y2="4" stroke="#7C3AED" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // 7. Security / Zero Trust / IAM / Firewall / Attack Vectors
  if (
    norm.includes("security") ||
    norm.includes("iam") ||
    norm.includes("zero trust") ||
    norm.includes("firewall") ||
    norm.includes("attack") ||
    norm.includes("vulnerability")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <path
          d="M12 2L4 5.5v6.2c0 5.4 3.4 10.4 8 11.8 4.6-1.4 8-6.4 8-11.8V5.5L12 2z"
          fill="#10B981"
        />
        <path d="M12 7v10c2.5-.9 4.8-3.7 5.3-7.5H12V7z" fill="#059669" />
        <circle cx="12" cy="11.5" r="2" fill="#FFFFFF" />
      </svg>
    );
  }

  // 8. SIEM / Alerts / Incident Response / SOC
  if (
    norm.includes("siem") ||
    norm.includes("incident") ||
    norm.includes("alert") ||
    norm.includes("monitoring")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="#DC2626" strokeWidth="2" fill="#FEF2F2" />
        <circle cx="12" cy="12" r="4.5" stroke="#DC2626" strokeWidth="1.5" strokeDasharray="2 2" />
        <circle cx="12" cy="12" r="2" fill="#DC2626" />
        <line x1="12" y1="3" x2="12" y2="6" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // 9. SQL / Relational Databases / BigQuery / Datasets
  if (
    norm.includes("sql") ||
    norm.includes("database") ||
    norm.includes("dataset") ||
    norm.includes("bigquery")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <ellipse cx="12" cy="6" rx="8" ry="3" fill="#0284C7" />
        <path d="M4 6v5c0 1.66 3.58 3 8 3s8-1.34 8-3V6" stroke="#0369A1" strokeWidth="1.5" fill="#0284C7" fillOpacity="0.8" />
        <path d="M4 11v5c0 1.66 3.58 3 8 3s8-1.34 8-3v-5" stroke="#0369A1" strokeWidth="1.5" fill="#0284C7" fillOpacity="0.6" />
      </svg>
    );
  }

  // 10. Dashboards / Looker / Visualizations / Insights
  if (
    norm.includes("dashboard") ||
    norm.includes("visualization") ||
    norm.includes("insights") ||
    norm.includes("reports")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <rect x="3" y="13" width="4" height="8" rx="1.5" fill="#EA4335" />
        <rect x="8.5" y="9" width="4" height="12" rx="1.5" fill="#FBBC05" />
        <rect x="14" y="5" width="4" height="16" rx="1.5" fill="#34A853" />
        <rect x="19.5" y="2" width="4" height="19" rx="1.5" fill="#4285F4" />
      </svg>
    );
  }

  // 11. Clean / Validate / Evaluate / Optimize
  if (
    norm.includes("clean") ||
    norm.includes("evaluate") ||
    norm.includes("validation") ||
    norm.includes("troubleshoot") ||
    norm.includes("optimize")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <circle cx="12" cy="12" r="9" stroke="#059669" strokeWidth="2" fill="#ECFDF5" />
        <path d="M7.5 12l3 3 6-6" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // Default Verified Outcome Icon
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="#F0FDF4" stroke="#16A34A" strokeWidth="1.8" />
      <path d="M8.5 12l2.5 2.5 4.5-5" stroke="#16A34A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function CourseOutcomes({ data }) {
  if (!data?.responsibilitiesSection?.items) return null;
  const { heading, subtitle, items } = data.responsibilitiesSection;

  return (
    <section className="cdf-section cdf-outcomes-section" id="outcomes-section">
      <div className="cdf-container">
        <div className="cdf-section-header">
          <span className="cdf-section-eyebrow">PRACTICAL MASTERY</span>
          <h2 className="cdf-section-title">{heading || "Key Responsibilities & Outcomes"}</h2>
          <p className="cdf-section-subtitle">
            {subtitle || "What you will practice and deliver as a working professional:"}
          </p>
        </div>

        <div className="cdf-outcomes-grid">
          {items.map((item, idx) => (
            <div
              key={idx}
              className="cdf-outcome-card"
              style={{
                "--outcome-index": idx,
              }}
            >
              <div className="cdf-outcome-logo-box" aria-hidden="true">
                <OutcomeBrandLogo text={item} size={22} />
              </div>

              <div className="cdf-outcome-content-wrap">
                <p className="cdf-outcome-text">{item}</p>
                <span className="cdf-outcome-badge-verified">
                  <CheckCircle2 size={12} className="cdf-verified-mini-icon" aria-hidden="true" />
                  <span>Hands-on Capability</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
