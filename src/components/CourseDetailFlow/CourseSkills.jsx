import React from "react";
import { CheckCircle2 } from "lucide-react";

// Exact Skill-Specific SVG Logos
function SkillBrandLogo({ name, size = 20 }) {
  const norm = (name || "").toLowerCase().trim();

  // 1. Schematic Design
  if (norm.includes("schematic")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Schematic Design">
        <rect x="2" y="3" width="20" height="18" rx="3" fill="#0284C7" fillOpacity="0.08" stroke="#0284C7" strokeWidth="1.5" />
        <circle cx="6" cy="8" r="1.8" fill="#0284C7" />
        <circle cx="18" cy="8" r="1.8" fill="#0284C7" />
        <circle cx="12" cy="16" r="1.8" fill="#0284C7" />
        <path d="M6 8h4l2 4 2-4h4" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M12 12v4" stroke="#0284C7" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // 2. PCB Layout & Routing
  if (norm.includes("routing") || norm.includes("layout")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="PCB Layout & Routing">
        <rect x="2.5" y="2.5" width="19" height="19" rx="3" fill="#0F766E" fillOpacity="0.1" stroke="#0F766E" strokeWidth="1.5" />
        <circle cx="6" cy="6" r="1.5" fill="#0F766E" />
        <circle cx="18" cy="6" r="1.5" fill="#0F766E" />
        <circle cx="18" cy="18" r="1.5" fill="#0F766E" />
        <circle cx="6" cy="18" r="1.5" fill="#0F766E" />
        <path d="M6 6h6v6h6" stroke="#0F766E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M6 18v-5h6v5" stroke="#0D9488" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // 3. Component Selection
  if (norm.includes("component") || norm.includes("package") || norm.includes("smd") || norm.includes("tht")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Component Selection">
        <rect x="6" y="6" width="12" height="12" rx="2" fill="#1E40AF" fillOpacity="0.12" stroke="#1E40AF" strokeWidth="1.6" />
        <circle cx="9" cy="9" r="1" fill="#1E40AF" />
        <line x1="2" y1="9" x2="6" y2="9" stroke="#1E40AF" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="2" y1="15" x2="6" y2="15" stroke="#1E40AF" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="18" y1="9" x2="22" y2="9" stroke="#1E40AF" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="18" y1="15" x2="22" y2="15" stroke="#1E40AF" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="9" y1="2" x2="9" y2="6" stroke="#1E40AF" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="15" y1="2" x2="15" y2="6" stroke="#1E40AF" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="9" y1="18" x2="9" y2="22" stroke="#1E40AF" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="15" y1="18" x2="15" y2="22" stroke="#1E40AF" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // 4. Design Rule Checking (DRC)
  if (norm.includes("drc") || norm.includes("design rule") || norm.includes("erc") || norm.includes("validation")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Design Rule Checking">
        <path d="M12 2L4 5.5v6c0 5.2 3.4 10.1 8 11.5 4.6-1.4 8-6.3 8-11.5v-6L12 2z" fill="#059669" fillOpacity="0.12" stroke="#059669" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M8.5 12l2.5 2.5 4.5-5" stroke="#059669" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // 5. Gerber File Preparation
  if (norm.includes("gerber") || norm.includes("dfm") || norm.includes("cam") || norm.includes("fabrication")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Gerber File Preparation">
        <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" fill="#7C3AED" fillOpacity="0.1" stroke="#7C3AED" strokeWidth="1.5" />
        <path d="M14 2v6h6" stroke="#7C3AED" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M8 13h8M8 17h5" stroke="#7C3AED" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // 6. High-Speed Signal Integrity
  if (norm.includes("signal") || norm.includes("speed") || norm.includes("differential") || norm.includes("impedance")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="High-Speed Signal Integrity">
        <rect x="2" y="3" width="20" height="18" rx="3" fill="#D97706" fillOpacity="0.08" stroke="#D97706" strokeWidth="1.5" />
        <path d="M3 12h3l3-7 4 14 3-7h5" stroke="#D97706" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  // 7. Power Plane Distribution
  if (norm.includes("power plane") || norm.includes("power") || norm.includes("ground") || norm.includes("plane") || norm.includes("voltage")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Power Plane Distribution">
        <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" fill="#EA580C" fillOpacity="0.15" stroke="#EA580C" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
    );
  }

  // 8. BOM Generation
  if (norm.includes("bom") || norm.includes("bill of materials") || norm.includes("inventory")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="BOM Generation">
        <rect x="3" y="3" width="18" height="18" rx="2" fill="#2563EB" fillOpacity="0.08" stroke="#2563EB" strokeWidth="1.5" />
        <line x1="3" y1="8" x2="21" y2="8" stroke="#2563EB" strokeWidth="1.5" />
        <line x1="9" y1="3" x2="9" y2="21" stroke="#2563EB" strokeWidth="1.5" />
        <path d="M5.5 12l1 1 2-2" stroke="#16A34A" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M5.5 17l1 1 2-2" stroke="#16A34A" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="12" y1="12" x2="18" y2="12" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="12" y1="17" x2="18" y2="17" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 9. Robotics / RAPID / KRL / URScript / Kinematics / TCP
  if (
    norm.includes("robot") ||
    norm.includes("kinematics") ||
    norm.includes("tcp") ||
    norm.includes("rapid") ||
    norm.includes("krl") ||
    norm.includes("urscript") ||
    norm.includes("pallet")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Robotics & Kinematics">
        <rect x="4" y="4" width="16" height="16" rx="3" fill="#EA580C" fillOpacity="0.12" stroke="#EA580C" strokeWidth="1.6" />
        <circle cx="9" cy="10" r="1.5" fill="#EA580C" />
        <circle cx="15" cy="10" r="1.5" fill="#EA580C" />
        <path d="M9 15h6" stroke="#EA580C" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="12" y1="1" x2="12" y2="4" stroke="#EA580C" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="12" cy="1" r="1" fill="#EA580C" />
      </svg>
    );
  }

  // 10. Embedded Systems / C/C++ / Microcontrollers / ARM / ESP32 / FreeRTOS
  if (
    norm.includes("embedded") ||
    norm.includes("microcontroller") ||
    norm.includes("arm") ||
    norm.includes("c++") ||
    norm.includes("freertos") ||
    norm.includes("esp32") ||
    norm.includes("arduino") ||
    norm.includes("gpio") ||
    norm.includes("firmware")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Embedded Systems & Microcontrollers">
        <rect x="5" y="5" width="14" height="14" rx="2.5" fill="#15428F" fillOpacity="0.12" stroke="#15428F" strokeWidth="1.6" />
        <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" fill="#15428F" />
        <line x1="2" y1="9" x2="5" y2="9" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="2" y1="15" x2="5" y2="15" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="19" y1="9" x2="22" y2="9" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="19" y1="15" x2="22" y2="15" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="9" y1="2" x2="9" y2="5" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="15" y1="2" x2="15" y2="5" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="9" y1="19" x2="9" y2="22" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="15" y1="19" x2="15" y2="22" stroke="#15428F" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }

  // 11. EV / Battery / BMS / Inverter / Powertrain
  if (
    norm.includes("ev") ||
    norm.includes("battery") ||
    norm.includes("bms") ||
    norm.includes("inverter") ||
    norm.includes("powertrain") ||
    norm.includes("motor") ||
    norm.includes("charging")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="EV Technology & Battery Systems">
        <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" fill="#76B82A" stroke="#5E9620" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
    );
  }

  // 12. 3D Modeling / LiDAR / Point Cloud / CAD / Blender
  if (
    norm.includes("3d") ||
    norm.includes("lidar") ||
    norm.includes("point cloud") ||
    norm.includes("mesh") ||
    norm.includes("cad") ||
    norm.includes("blender") ||
    norm.includes("render")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="3D Modeling & LiDAR">
        <path d="M12 2l9 5-9 5-9-5 9-5z" fill="#7C3AED" fillOpacity="0.15" stroke="#7C3AED" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M3 7v10l9 5 9-5V7" stroke="#7C3AED" strokeWidth="1.6" strokeLinejoin="round" />
        <line x1="12" y1="12" x2="12" y2="22" stroke="#7C3AED" strokeWidth="1.6" />
      </svg>
    );
  }

  // 13. UI/UX / Figma / Wireframe / Prototyping
  if (
    norm.includes("ui") ||
    norm.includes("ux") ||
    norm.includes("figma") ||
    norm.includes("wirefram") ||
    norm.includes("prototyp") ||
    norm.includes("graphic") ||
    norm.includes("design")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="UI/UX & Prototyping">
        <rect x="3" y="3" width="8" height="8" rx="2" fill="#F43F5E" fillOpacity="0.15" stroke="#F43F5E" strokeWidth="1.6" />
        <rect x="13" y="3" width="8" height="8" rx="2" fill="#8B5CF6" fillOpacity="0.15" stroke="#8B5CF6" strokeWidth="1.6" />
        <rect x="3" y="13" width="8" height="8" rx="2" fill="#0EA5E9" fillOpacity="0.15" stroke="#0EA5E9" strokeWidth="1.6" />
        <circle cx="17" cy="17" r="4" fill="#10B981" fillOpacity="0.15" stroke="#10B981" strokeWidth="1.6" />
      </svg>
    );
  }

  // 14. Network / TCP/IP / Subnetting / Routing / Cisco / Wireshark
  if (
    norm.includes("network") ||
    norm.includes("tcp") ||
    norm.includes("ip") ||
    norm.includes("subnet") ||
    norm.includes("cabling") ||
    norm.includes("switch") ||
    norm.includes("router") ||
    norm.includes("fiber")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Computer Networking">
        <rect x="2" y="3" width="7" height="6" rx="1.5" fill="#0284C7" />
        <rect x="15" y="3" width="7" height="6" rx="1.5" fill="#0284C7" />
        <rect x="8.5" y="15" width="7" height="6" rx="1.5" fill="#15428F" />
        <path d="M5.5 9v3h13V9" stroke="#64748B" strokeWidth="1.6" fill="none" />
        <line x1="12" y1="12" x2="12" y2="15" stroke="#64748B" strokeWidth="1.6" />
      </svg>
    );
  }

  // 15. Google Cloud / GCP
  if (
    norm.includes("google") ||
    norm.includes("cloud") ||
    norm.includes("gcp")
  ) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Google Cloud">
        <path d="M14.75 7.8c-.4-.2-.8-.3-1.3-.3-1.4 0-2.6.9-2.9 2.2-.6.1-1.1.4-1.5.8-.4.5-.6 1.1-.6 1.7 0 1.5 1.2 2.7 2.7 2.7h6.6c1.4 0 2.5-1.1 2.5-2.5 0-1.3-1-2.4-2.3-2.5-.3-1.2-1.4-2.1-2.6-2.1h-.6z" fill="#4285F4" />
        <path d="M14.75 7.8c-.4-.2-.8-.3-1.3-.3-.8 0-1.5.3-2.1.7l2.2 2.2c.2 0 .3 0 .5 0 1 0 1.8.8 1.8 1.8 0 .2 0 .3 0 .5l1.5 1.5c.6-.4 1-1.2 1-2 0-1.3-1-2.4-2.3-2.5-.4-1-1.3-1.9-2.6-1.9z" fill="#EA4335" />
        <path d="M7.7 10.7c-.6 1.2-.6 2.6 0 3.8l2.2-2.2c-.2-.3-.4-.7-.6-1.1l-1.6-.5z" fill="#FBBC05" />
        <path d="M7.7 14.5c.4.8 1 1.3 1.8 1.6l1.8-1.8c-.2-.1-.5-.2-.7-.4l-2.9.6z" fill="#34A853" />
      </svg>
    );
  }

  // 16. Python
  if (norm.includes("python")) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" role="img" aria-label="Python">
        <path d="M11.9 2c-3.1 0-2.9 1.3-2.9 1.3l.01 1.4h3v.4H6.2S4 4.8 4 8c0 3.2 1.9 3.1 1.9 3.1h1.1v-1.6c0-1.8 1.5-1.8 1.5-1.8h3v-.4H7.8s-.9 0-.9-.9c0-.9.9-.9.9-.9h4.1V2z" fill="#3776AB" />
        <circle cx="9.2" cy="4.2" r="0.6" fill="#FFFFFF" />
        <path d="M12.1 22c3.1 0 2.9-1.3 2.9-1.3l-.01-1.4h-3v-.4h5.8s2.2.3 2.2-2.9c0-3.2-1.9-3.1-1.9-3.1h-1.1v1.6c0 1.8-1.5 1.8-1.5 1.8h-3v.4h3.7s.9 0 .9.9c0 .9-.9.9-.9.9h-4.1V22z" fill="#FFD438" />
        <circle cx="14.8" cy="19.8" r="0.6" fill="#333333" />
      </svg>
    );
  }

  // Fallback Verified Brand Token
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "6px",
        backgroundColor: "#f0fdf4",
        border: "1px solid #bbf7d0",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#16a34a",
      }}
    >
      <CheckCircle2 size={size * 0.75} />
    </div>
  );
}

export default function CourseSkills({ data }) {
  if (!data?.skills || data.skills.length === 0) return null;

  const skills = data.skills;
  const mid = Math.ceil(skills.length / 2);
  const row1 = skills.slice(0, mid);
  const row2 = skills.slice(mid);

  // Triple items for continuous, unbroken marquee loop
  const row1Items = [...row1, ...row1, ...row1, ...row1];
  const row2Items = [...row2, ...row2, ...row2, ...row2];

  return (
    <section className="cdf-section cdf-skills-section" id="skills-gain">
      <div className="cdf-container">
        <div className="cdf-section-header">
          <span className="cdf-section-eyebrow">INDUSTRY COMPETENCIES</span>
          <h2 className="cdf-section-title">Skills You&apos;ll Gain</h2>
          <p className="cdf-section-subtitle">
            Acquire high-demand practical capabilities, professional workflows, and industry-standard toolchains.
          </p>
        </div>

        {/* Continuous Infinite Marquee with Dedicated Skill Logos */}
        <div className="cdf-skills-marquee-wrapper" aria-label="Skills marquee list">
          {/* Row 1: Leftward Moving Marquee */}
          <div className="cdf-skills-marquee-row cdf-marquee-left">
            <div className="cdf-skills-marquee-track">
              {row1Items.map((skill, idx) => (
                <div key={`r1-${idx}`} className="cdf-skill-chip">
                  <div className="cdf-skill-logo-wrap" aria-hidden="true">
                    <SkillBrandLogo name={skill} size={20} />
                  </div>
                  <span className="cdf-skill-text">{skill}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Row 2: Rightward Moving Marquee */}
          <div className="cdf-skills-marquee-row cdf-marquee-right">
            <div className="cdf-skills-marquee-track">
              {row2Items.map((skill, idx) => (
                <div key={`r2-${idx}`} className="cdf-skill-chip">
                  <div className="cdf-skill-logo-wrap" aria-hidden="true">
                    <SkillBrandLogo name={skill} size={20} />
                  </div>
                  <span className="cdf-skill-text">{skill}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
