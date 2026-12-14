import React from "react";
import { FolderGit2, ArrowUpRight, Cpu } from "lucide-react";

// Official Tech & Tool Vector Logos for Portfolio Projects
function ProjectTechLogo({ name, size = 14 }) {
  const norm = (name || "").toLowerCase().trim();

  // 1. Google Gemini / Vertex AI
  if (
    norm.includes("gemini") ||
    norm.includes("vertex ai") ||
    norm.includes("multimodal")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <defs>
          <linearGradient id={`geminiProjGrad-${size}-${norm.replace(/\s+/g, "")}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E88E5" />
            <stop offset="35%" stopColor="#7C3AED" />
            <stop offset="70%" stopColor="#C026D3" />
            <stop offset="100%" stopColor="#F43F5E" />
          </linearGradient>
        </defs>
        <path
          d="M12 2C12 7.52 7.52 12 2 12C7.52 12 12 16.48 12 22C12 16.48 16.48 12 22 12C16.48 12 12 7.52 12 2Z"
          fill={`url(#geminiProjGrad-${size}-${norm.replace(/\s+/g, "")})`}
        />
        <circle cx="18.5" cy="5.5" r="1.5" fill="#38BDF8" />
      </svg>
    );
  }

  // 2. Google Cloud / VPC / Storage / Cloud Armor / Cloud NAT
  if (
    norm.includes("google cloud") ||
    norm.includes("cloud storage") ||
    norm.includes("cloud armor") ||
    norm.includes("cloud nat") ||
    norm.includes("cloud console") ||
    norm.includes("cloud shell")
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

  // 3. Python
  if (norm.includes("python")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <path d="M11.9 2c-3.1 0-2.9 1.3-2.9 1.3l.01 1.4h3v.4H6.2S4 4.8 4 8c0 3.2 1.9 3.1 1.9 3.1h1.1v-1.6c0-1.8 1.5-1.8 1.5-1.8h3v-.4H7.8s-.9 0-.9-.9c0-.9.9-.9.9-.9h4.1V2z" fill="#3776AB" />
        <circle cx="9.2" cy="4.2" r="0.6" fill="#FFFFFF" />
        <path d="M12.1 22c3.1 0 2.9-1.3 2.9-1.3l-.01-1.4h-3v-.4h5.8s2.2.3 2.2-2.9c0-3.2-1.9-3.1-1.9-3.1h-1.1v1.6c0 1.8-1.5 1.8-1.5 1.8h-3v.4h3.7s.9 0 .9.9c0 .9-.9.9-.9.9h-4.1V22z" fill="#FFD438" />
        <circle cx="14.8" cy="19.8" r="0.6" fill="#333333" />
      </svg>
    );
  }

  // 4. Kubernetes / GKE / Docker
  if (norm.includes("gke") || norm.includes("kubernetes") || norm.includes("docker")) {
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

  // 5. Terraform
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

  // 6. Looker Studio / Tableau / Dashboard Design
  if (norm.includes("looker") || norm.includes("tableau") || norm.includes("dashboard")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <rect x="3" y="13" width="4" height="8" rx="1.5" fill="#EA4335" />
        <rect x="8.5" y="9" width="4" height="12" rx="1.5" fill="#FBBC05" />
        <rect x="14" y="5" width="4" height="16" rx="1.5" fill="#34A853" />
        <rect x="19.5" y="2" width="4" height="19" rx="1.5" fill="#4285F4" />
      </svg>
    );
  }

  // 7. Google BigQuery
  if (norm.includes("bigquery")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <rect x="4" y="4" width="7" height="7" rx="1.5" fill="#4285F4" />
        <rect x="13" y="4" width="7" height="7" rx="1.5" fill="#34A853" />
        <rect x="4" y="13" width="7" height="7" rx="1.5" fill="#FBBC05" />
        <circle cx="16.5" cy="16.5" r="4" fill="#EA4335" />
        <line x1="19.5" y1="19.5" x2="22" y2="22" stroke="#EA4335" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // 8. Streamlit / FastAPI
  if (norm.includes("streamlit") || norm.includes("fastapi")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <polygon points="12 2 17 8 7 8" fill="#FF4B4B" />
        <polygon points="7 10 12 16 2 16" fill="#FF4B4B" />
        <polygon points="17 10 22 16 12 16" fill="#FF4B4B" />
        <polygon points="12 18 17 24 7 24" fill="#FF4B4B" />
      </svg>
    );
  }

  // 9. LangChain / Prompt Chains
  if (norm.includes("langchain") || norm.includes("prompt")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="4" fill="#22C55E" />
        <path d="M8 12h8M12 8v8" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 10. ChromaDB / Pinecone / Vector DBs / Embeddings
  if (norm.includes("chroma") || norm.includes("vector") || norm.includes("embeddings")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z" fill="#8B5CF6" />
        <path d="M12 3l8 4.5-8 4.5-8-4.5L12 3z" fill="#A78BFA" />
      </svg>
    );
  }

  // 11. Wireshark / TCP/IP / Packet Capture
  if (norm.includes("wireshark") || norm.includes("packet") || norm.includes("tcp")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <path d="M3 17l6-8 4 5 8-10" stroke="#0284C7" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="3" cy="17" r="2.2" fill="#0284C7" />
        <circle cx="9" cy="9" r="2.2" fill="#38BDF8" />
        <circle cx="13" cy="14" r="2.2" fill="#0284C7" />
        <circle cx="21" cy="4" r="2.2" fill="#2563EB" />
      </svg>
    );
  }

  // 12. Security / SIEM / Vulnerability / Containment / Firewalls / IAM
  if (
    norm.includes("security") ||
    norm.includes("siem") ||
    norm.includes("vulnerability") ||
    norm.includes("firewall") ||
    norm.includes("containment") ||
    norm.includes("incident") ||
    norm.includes("iam")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <path d="M12 2L4 5.5v6.2c0 5.4 3.4 10.4 8 11.8 4.6-1.4 8-6.4 8-11.8V5.5L12 2z" fill="#10B981" />
        <path d="M12 7v10c2.5-.9 4.8-3.7 5.3-7.5H12V7z" fill="#059669" />
      </svg>
    );
  }

  // 13. SQL / Relational Databases
  if (norm.includes("sql") || norm.includes("database")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
        <ellipse cx="12" cy="6" rx="8" ry="3" fill="#336791" />
        <path d="M4 6v5c0 1.66 3.58 3 8 3s8-1.34 8-3V6" stroke="#205081" strokeWidth="1.5" fill="#336791" fillOpacity="0.8" />
        <path d="M4 11v5c0 1.66 3.58 3 8 3s8-1.34 8-3v-5" stroke="#205081" strokeWidth="1.5" fill="#336791" fillOpacity="0.6" />
      </svg>
    );
  }

  // Default clean CPU / Tool Chip
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" fill="#475569" />
      <rect x="8" y="8" width="8" height="8" rx="1" fill="#94A3B8" />
    </svg>
  );
}

// Project Lead Emblem Logo
function ProjectLeadLogo({ title }) {
  const norm = (title || "").toLowerCase();

  if (norm.includes("ai") || norm.includes("assistant") || norm.includes("chatbot") || norm.includes("generative")) {
    return <ProjectTechLogo name="gemini" size={24} />;
  }
  if (norm.includes("cloud") || norm.includes("storage") || norm.includes("virtual machine") || norm.includes("infrastructure")) {
    return <ProjectTechLogo name="google cloud" size={24} />;
  }
  if (norm.includes("soc") || norm.includes("threat") || norm.includes("vulnerability") || norm.includes("incident") || norm.includes("security")) {
    return <ProjectTechLogo name="security" size={24} />;
  }
  if (norm.includes("sales") || norm.includes("dashboard") || norm.includes("analytics") || norm.includes("decision")) {
    return <ProjectTechLogo name="looker" size={24} />;
  }
  return <ProjectTechLogo name="google cloud" size={24} />;
}

// Helper to get curated, high-definition content-related project background image
function getProjectImage(proj) {
  if (proj?.image) return proj.image;

  const text = `${proj?.title || ""} ${proj?.type || ""} ${proj?.description || ""}`.toLowerCase();

  // 1. Generative AI / Resume / Career Coaching
  if (text.includes("resume") || text.includes("career")) {
    return "https://images.unsplash.com/photo-1586281380349-632531db7ed4?auto=format&fit=crop&w=800&q=80";
  }
  // 2. Document Summarization / NLP / Text Pipeline
  if (text.includes("summariz") || text.includes("nlp") || text.includes("document") || text.includes("pdf")) {
    return "https://images.unsplash.com/photo-1456324504439-367cee3b3c32?auto=format&fit=crop&w=800&q=80";
  }
  // 3. RAG System / AI Chatbot / Knowledge Retrieval
  if (text.includes("chatbot") || text.includes("rag") || text.includes("knowledge base")) {
    return "https://images.unsplash.com/photo-1677442136019-21780ecad995?auto=format&fit=crop&w=800&q=80";
  }
  // 4. Autonomous Agent / Content Automation
  if (text.includes("automation") || text.includes("agent") || text.includes("multimodal")) {
    return "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&q=80";
  }
  // 5. Cybersecurity SOC / SIEM / Threat Alerting
  if (text.includes("soc") || text.includes("siem") || text.includes("alerting")) {
    return "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?auto=format&fit=crop&w=800&q=80";
  }
  // 6. Network Threat Detection / Wireshark / Intrusion
  if (text.includes("network threat") || text.includes("wireshark") || text.includes("packet")) {
    return "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80";
  }
  // 7. Vulnerability Assessment / System Hardening
  if (text.includes("vulnerability") || text.includes("hardening") || text.includes("cve")) {
    return "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=800&q=80";
  }
  // 8. Incident Response & Containment
  if (text.includes("incident") || text.includes("containment") || text.includes("forensic")) {
    return "https://images.unsplash.com/photo-1614064641938-3bbee52942c7?auto=format&fit=crop&w=800&q=80";
  }
  // 9. Executive Sales / Business Intelligence Dashboard
  if (text.includes("sales") || text.includes("revenue") || text.includes("executive")) {
    return "https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=800&q=80";
  }
  // 10. Customer Analytics / Churn Prediction
  if (text.includes("customer") || text.includes("churn") || text.includes("cohort")) {
    return "https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=800&q=80";
  }
  // 11. Business Performance / Statistical Analysis
  if (text.includes("performance") || text.includes("statistical") || text.includes("forecast")) {
    return "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80";
  }
  // 12. Data-Driven Decision Making / BigQuery Capstone
  if (text.includes("decision") || text.includes("bigquery") || text.includes("storytelling")) {
    return "https://images.unsplash.com/photo-1504868584819-f8e8b4b6d7e3?auto=format&fit=crop&w=800&q=80";
  }
  // 13. Cloud Infrastructure / VPC / Bastion
  if (text.includes("infrastructure") || text.includes("vpc") || text.includes("bastion")) {
    return "https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=800&q=80";
  }
  // 14. Scalable Web Deployment / Kubernetes GKE
  if (text.includes("deployment") || text.includes("kubernetes") || text.includes("gke")) {
    return "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?auto=format&fit=crop&w=800&q=80";
  }
  // 15. Cloud Storage Management System
  if (text.includes("storage") || text.includes("bucket")) {
    return "https://images.unsplash.com/photo-1544197150-b99a580bb7a8?auto=format&fit=crop&w=800&q=80";
  }
  // 16. Virtual Machine Deployment
  if (text.includes("virtual machine") || text.includes("compute engine")) {
    return "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=800&q=80";
  }
  // 17. Cloud Monitoring & Observability
  if (text.includes("monitoring") || text.includes("observability") || text.includes("logging")) {
    return "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=800&q=80";
  }

  // Fallback high tech architecture
  return "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=800&q=80";
}

export default function CourseProjects({ data }) {
  if (!data?.projects || data.projects.length === 0) return null;

  return (
    <section className="cdf-section cdf-projects-section" id="portfolio-projects">
      <div className="cdf-container">
        <div className="cdf-section-header">
          <span className="cdf-section-eyebrow">PORTFOLIO ARTIFACTS</span>
          <h2 className="cdf-section-title">Portfolio Projects</h2>
          <p className="cdf-section-subtitle">
            Build and demonstrate practical projects that showcase your skills to recruiters and engineering teams.
          </p>
        </div>

        <div className="cdf-projects-grid">
          {data.projects.slice(0, 2).map((proj, idx) => {
            const bgImage = getProjectImage(proj);

            return (
              <div
                key={idx}
                className="cdf-project-card"
                style={{
                  "--proj-index": idx,
                }}
              >
                {/* Visual Project Content-Related Banner Image */}
                <div className="cdf-project-banner-wrap">
                  <img
                    src={bgImage}
                    alt={proj.title}
                    className="cdf-project-banner-img"
                    loading="lazy"
                  />
                  <div className="cdf-project-banner-overlay" />

                  {/* Header badges and action overlay on banner */}
                  <div className="cdf-project-banner-top">
                    <div className="cdf-project-header-left">
                      <div className="cdf-project-lead-logo-box" aria-hidden="true">
                        <ProjectLeadLogo title={proj.title} />
                      </div>

                      <div className="cdf-project-badges-row">
                        {proj.type && (
                          <span className="cdf-project-type-tag">
                            <FolderGit2 size={11} aria-hidden="true" />
                            <span>{proj.type}</span>
                          </span>
                        )}
                        {proj.difficulty && (
                          <span
                            className={`cdf-project-diff-tag diff-${proj.difficulty.toLowerCase()}`}
                          >
                            {proj.difficulty}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="cdf-project-arrow-wrap" aria-hidden="true">
                      <ArrowUpRight size={16} className="cdf-proj-arrow" />
                    </div>
                  </div>
                </div>

                {/* Card Content Body */}
                <div className="cdf-project-card-body">
                  <h3 className="cdf-project-title">{proj.title}</h3>
                  <p className="cdf-project-desc">{proj.description}</p>

                  {proj.tools && proj.tools.length > 0 && (
                    <div className="cdf-project-tools-wrapper">
                      <span className="cdf-project-tools-label">
                        <Cpu size={12} aria-hidden="true" />
                        <span>TECH STACK:</span>
                      </span>
                      <div className="cdf-project-tools-row">
                        {proj.tools.map((tool, tIdx) => (
                          <div key={tIdx} className="cdf-tool-pill">
                            <div className="cdf-tool-logo-box" aria-hidden="true">
                              <ProjectTechLogo name={tool} size={13} />
                            </div>
                            <span className="cdf-tool-name">{tool}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
