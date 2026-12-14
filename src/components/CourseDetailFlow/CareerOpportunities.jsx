import React from "react";


// Official Tech & Role Brand SVGs
function RoleBrandLogo({ title, size = 20 }) {
  const norm = (title || "").toLowerCase();

  // 1. PCB / Hardware / Electronics / Circuit
  if (norm.includes("pcb") || norm.includes("hardware") || norm.includes("electronics") || norm.includes("circuit") || norm.includes("schematic")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Hardware & PCB Engineering">
        <rect x="3" y="3" width="18" height="18" rx="3" fill="#0284C7" fillOpacity="0.12" stroke="#0284C7" strokeWidth="1.6" />
        <circle cx="8" cy="8" r="1.6" fill="#0284C7" />
        <circle cx="16" cy="8" r="1.6" fill="#0284C7" />
        <circle cx="16" cy="16" r="1.6" fill="#0284C7" />
        <circle cx="8" cy="16" r="1.6" fill="#0284C7" />
        <path d="M8 8h4v4h4" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // 2. Robotics / Automation / PLC / Motion
  if (norm.includes("robot") || norm.includes("automation") || norm.includes("plc") || norm.includes("kinematics") || norm.includes("mechatronics")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Robotics & Automation">
        <rect x="4" y="4" width="16" height="16" rx="3" fill="#EA580C" fillOpacity="0.12" stroke="#EA580C" strokeWidth="1.6" />
        <circle cx="9" cy="10" r="1.5" fill="#EA580C" />
        <circle cx="15" cy="10" r="1.5" fill="#EA580C" />
        <path d="M9 15h6" stroke="#EA580C" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="12" y1="1" x2="12" y2="4" stroke="#EA580C" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // 3. Embedded Systems / Firmware / Microcontrollers / ARM
  if (norm.includes("embedded") || norm.includes("firmware") || norm.includes("microcontroller") || norm.includes("arm") || norm.includes("iot")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Embedded Systems & Firmware">
        <rect x="5" y="5" width="14" height="14" rx="2.5" fill="#15428F" fillOpacity="0.12" stroke="#15428F" strokeWidth="1.6" />
        <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" fill="#15428F" />
        <line x1="2" y1="9" x2="5" y2="9" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="2" y1="15" x2="5" y2="15" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="19" y1="9" x2="22" y2="9" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="19" y1="15" x2="22" y2="15" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // 4. EV / Battery / Powertrain / Energy
  if (norm.includes("ev") || norm.includes("battery") || norm.includes("bms") || norm.includes("powertrain") || norm.includes("electric vehicle")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="EV & Battery Engineering">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill="#76B82A" stroke="#5E9620" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }

  // 5. 3D Design / CAD / LiDAR / Blender / Point Cloud
  if (norm.includes("3d") || norm.includes("cad") || norm.includes("lidar") || norm.includes("modeling") || norm.includes("render")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="3D Design & CAD">
        <path d="M12 2l9 5-9 5-9-5 9-5z" fill="#7C3AED" fillOpacity="0.15" stroke="#7C3AED" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M3 7v10l9 5 9-5V7" stroke="#7C3AED" strokeWidth="1.6" strokeLinejoin="round" />
        <line x1="12" y1="12" x2="12" y2="22" stroke="#7C3AED" strokeWidth="1.6" />
      </svg>
    );
  }

  // 6. UI/UX / Product Design / Prototyping
  if (norm.includes("ui") || norm.includes("ux") || norm.includes("product designer") || norm.includes("figma")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="UI/UX Product Design">
        <rect x="3" y="3" width="8" height="8" rx="2" fill="#F43F5E" fillOpacity="0.15" stroke="#F43F5E" strokeWidth="1.6" />
        <rect x="13" y="3" width="8" height="8" rx="2" fill="#8B5CF6" fillOpacity="0.15" stroke="#8B5CF6" strokeWidth="1.6" />
        <rect x="3" y="13" width="8" height="8" rx="2" fill="#0EA5E9" fillOpacity="0.15" stroke="#0EA5E9" strokeWidth="1.6" />
        <circle cx="17" cy="17" r="4" fill="#10B981" fillOpacity="0.15" stroke="#10B981" strokeWidth="1.6" />
      </svg>
    );
  }

  // 7. Network / Security / Systems Administrator
  if (norm.includes("network") || norm.includes("security") || norm.includes("cyber") || norm.includes("infrastructure")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Network & Security">
        <path d="M12 2L4 5.5v6.2c0 5.4 3.4 10.4 8 11.8 4.6-1.4 8-6.4 8-11.8V5.5L12 2z" fill="#10B981" fillOpacity="0.15" stroke="#10B981" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M9.5 12l2 2 4-4" stroke="#10B981" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // 8. Generative AI Developer & AI Engineer
  if (norm.includes("generative ai") || norm.includes("prompt") || norm.includes("ai application") || norm.includes("machine learning")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="AI & Machine Learning">
        <defs>
          <linearGradient id={`geminiRoleGrad-${size}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1E88E5" />
            <stop offset="35%" stopColor="#7C3AED" />
            <stop offset="70%" stopColor="#C026D3" />
            <stop offset="100%" stopColor="#F43F5E" />
          </linearGradient>
        </defs>
        <path
          d="M12 2C12 7.52 7.52 12 2 12C7.52 12 12 16.48 12 22C12 16.48 16.48 12 22 12C16.48 12 12 7.52 12 2Z"
          fill={`url(#geminiRoleGrad-${size})`}
        />
        <circle cx="18.5" cy="5.5" r="1.5" fill="#38BDF8" />
      </svg>
    );
  }

  // Default clean engineering mark
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Engineering Role">
      <rect x="3" y="4" width="18" height="16" rx="3" fill="#15428F" fillOpacity="0.08" stroke="#15428F" strokeWidth="1.6" />
      <path d="M7 8h10M7 12h6M7 16h8" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export default function CareerOpportunities({ data }) {
  const rawRoles = data?.careerOpportunities?.roles || data?.careerRoles || data?.roles;
  if (!rawRoles || rawRoles.length === 0) return null;

  const heading = data?.careerOpportunities?.heading || "Target Career Opportunities";
  const subtitle = data?.careerOpportunities?.subtitle || `Explore high-demand industry roles aligned with ${data?.title || "this track"} competencies.`;
  const displayedRoles = rawRoles.slice(0, 4);

  return (
    <section className="cdf-section cdf-career-opps-section" id="career-opportunities">
      <div className="cdf-container">
        <div className="cdf-section-header">
          <span className="cdf-section-eyebrow">JOB ALIGNMENT</span>
          <h2 className="cdf-section-title">{heading}</h2>
          <p className="cdf-section-subtitle">{subtitle}</p>
        </div>

        <div className="cdf-roles-grid">
          {displayedRoles.map((role, idx) => {
            const roleTitle = role.title || role.name || `Role ${idx + 1}`;
            const roleDescription = role.description || role.focus || role.desc;
            const roleType = role.type || "In-Demand Industry Role";

            return (
              <div
                key={idx}
                className="cdf-role-card"
                style={{
                  "--role-index": idx,
                }}
              >
                <div className="cdf-role-header">
                  <div className="cdf-role-icon-box" aria-hidden="true">
                    <RoleBrandLogo title={roleTitle} size={22} />
                  </div>
                  <span className="cdf-role-type-tag">
                    {roleType}
                  </span>
                </div>

                <h3 className="cdf-role-title">{roleTitle}</h3>
                {roleDescription && <p className="cdf-role-desc">{roleDescription}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
