import React from "react";

/**
 * InGage EduTech - 5 Vision & Ecosystem Pillar Official Logos
 * 1. Education (Blue): Mortarboard graduation cap over open radiating book
 * 2. Technology (Cyan): Laptop with </> coding brackets + digital pixel burst
 * 3. Industry (Orange): Factory building + chimney smoke + industrial gear cog
 * 4. Skills (Purple): Mind profile + idea lightbulb + mechanic gear
 * 5. Careers (Green): Professional in suit + rising bar charts + growth arrow
 */

export function PillarEducationLogo({ size = 56, className = "", standalone = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Education Pillar Logo"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id="eduRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0052cc" />
          <stop offset="100%" stopColor="#0099ff" />
        </linearGradient>
        <filter id="eduGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0072ce" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Optional Outer Ring */}
      {standalone && (
        <circle
          cx="60"
          cy="60"
          r="52"
          stroke="url(#eduRingGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="#ffffff"
          filter="url(#eduGlow)"
        />
      )}

      {/* Graduation Cap (Mortarboard) */}
      <g filter="url(#eduGlow)">
        {/* Cap Diamond Top */}
        <polygon
          points="60,26 96,39 60,52 24,39"
          fill="#0055b8"
        />
        {/* Cap Skull Cap / Base */}
        <path
          d="M38 46 L38 60 C38 68 82 68 82 60 L82 46 C76 50 68 53 60 53 C52 53 44 50 38 46 Z"
          fill="#003d82"
        />
        {/* Tassel Button & Cord */}
        <circle cx="60" cy="39" r="2.5" fill="#f59e0b" />
        <path
          d="M60 39 Q78 45 84 56"
          stroke="#f59e0b"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
        {/* Tassel Fringe */}
        <polygon points="84,56 81,67 87,67" fill="#f59e0b" />
      </g>

      {/* Open Radiating Book */}
      <g fill="#0072ce">
        {/* Book Center Binding / Spine Base */}
        <circle cx="60" cy="94" r="4.5" fill="#0055b8" />
        
        {/* Left Side Pages (Arched / Radiating) */}
        <path
          d="M57 91 C46 88 32 80 18 84 C18 78 32 72 46 75 C52 76 56 79 57 81 Z"
          fill="#0084ff"
        />
        <path
          d="M57 87 C44 83 28 72 16 75 C16 70 28 64 43 68 C50 69 55 74 57 76 Z"
          fill="#0066cc"
        />
        <path
          d="M57 82 C44 76 28 62 16 63 C16 58 30 54 44 59 C51 61 55 68 57 70 Z"
          fill="#004d99"
        />

        {/* Right Side Pages (Arched / Radiating) */}
        <path
          d="M63 91 C74 88 88 80 102 84 C102 78 88 72 74 75 C68 76 64 79 63 81 Z"
          fill="#0084ff"
        />
        <path
          d="M63 87 C76 83 92 72 104 75 C104 70 92 64 77 68 C70 69 65 74 63 76 Z"
          fill="#0066cc"
        />
        <path
          d="M63 82 C76 76 92 62 104 63 C104 58 90 54 76 59 C69 61 65 68 63 70 Z"
          fill="#004d99"
        />
      </g>
    </svg>
  );
}

export function PillarTechnologyLogo({ size = 56, className = "", standalone = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Technology Pillar Logo"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id="techRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0083b0" />
          <stop offset="100%" stopColor="#00b4d8" />
        </linearGradient>
        <filter id="techGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#00a3e0" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Optional Outer Ring */}
      {standalone && (
        <circle
          cx="60"
          cy="60"
          r="52"
          stroke="url(#techRingGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="#ffffff"
          filter="url(#techGlow)"
        />
      )}

      {/* Laptop Screen Body */}
      <rect
        x="28"
        y="34"
        width="54"
        height="40"
        rx="5"
        fill="#005b82"
      />
      {/* Screen Inner Bezel */}
      <rect
        x="33"
        y="39"
        width="44"
        height="30"
        rx="2"
        fill="#007ca8"
      />

      {/* </> Code Brackets inside Laptop Screen */}
      <g stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        {/* < left bracket */}
        <polyline points="46,49 40,54 46,59" />
        {/* / slash */}
        <line x1="57" y1="46" x2="53" y2="62" strokeWidth="2.5" />
        {/* > right bracket */}
        <polyline points="64,49 70,54 64,59" />
      </g>

      {/* Laptop Base / Keyboard Deck */}
      <path
        d="M20 76 L100 76 L93 83 L27 83 Z"
        fill="#004a6b"
      />
      {/* Laptop Trackpad Notch */}
      <rect
        x="52"
        y="77"
        width="16"
        height="2.5"
        rx="1.25"
        fill="#0099cc"
      />

      {/* Digital Floating Pixel Blocks (Bursting from top right) */}
      <g fill="#00b4d8">
        <rect x="74" y="22" width="6" height="6" rx="1.5" />
        <rect x="83" y="19" width="7" height="7" rx="1.5" fill="#0090c0" />
        <rect x="93" y="24" width="6" height="6" rx="1.5" fill="#48cae4" />
        <rect x="85" y="29" width="8" height="8" rx="2" fill="#0077b6" />
        <rect x="76" y="31" width="5" height="5" rx="1" fill="#90e0ef" />
        <rect x="96" y="33" width="7" height="7" rx="1.5" fill="#0096c7" />
        <rect x="88" y="40" width="7" height="7" rx="1.5" fill="#00b4d8" />
      </g>
    </svg>
  );
}

export function PillarIndustryLogo({ size = 56, className = "", standalone = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Industry Pillar Logo"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id="indRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <filter id="indGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#f59e0b" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Optional Outer Ring */}
      {standalone && (
        <circle
          cx="60"
          cy="60"
          r="52"
          stroke="url(#indRingGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="#ffffff"
          filter="url(#indGlow)"
        />
      )}

      {/* Smoke Cloud Billboard from Chimney */}
      <path
        d="M48 24 Q56 16 64 21 Q70 20 74 24 Q68 28 58 27 Q52 28 48 24 Z"
        fill="#f59e0b"
        opacity="0.9"
      />

      {/* Industrial Factory Silhouette */}
      <path
        d="M26 84 L26 42 L42 42 L42 56 L58 42 L58 56 L74 42 L74 65 L70 65 C68 60 64 57 60 57 L26 84 Z"
        fill="#0f375a"
      />
      {/* Factory Base & Windows */}
      <rect x="26" y="58" width="46" height="26" fill="#13436d" />
      <g fill="#ffffff" opacity="0.95">
        <rect x="32" y="66" width="5" height="7" rx="1" />
        <rect x="42" y="66" width="5" height="7" rx="1" />
        <rect x="52" y="66" width="5" height="7" rx="1" />
      </g>

      {/* Foreground Golden Cogwheel / Gear */}
      <g transform="translate(80, 72)">
        {/* 8-Tooth Gear */}
        <circle cx="0" cy="0" r="18" fill="#f59e0b" />
        <rect x="-3.5" y="-22" width="7" height="44" rx="2" fill="#f59e0b" />
        <rect x="-22" y="-3.5" width="44" height="7" rx="2" fill="#f59e0b" />
        <rect x="-3.5" y="-22" width="7" height="44" rx="2" transform="rotate(45)" fill="#f59e0b" />
        <rect x="-3.5" y="-22" width="7" height="44" rx="2" transform="rotate(-45)" fill="#f59e0b" />
        {/* Center Hole */}
        <circle cx="0" cy="0" r="7.5" fill="#ffffff" />
      </g>
    </svg>
  );
}

export function PillarSkillsLogo({ size = 56, className = "", standalone = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Skills Pillar Logo"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id="skillsRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#6b21a8" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
        <filter id="skillsGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#7c3aed" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Optional Outer Ring */}
      {standalone && (
        <circle
          cx="60"
          cy="60"
          r="52"
          stroke="url(#skillsRingGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="#ffffff"
          filter="url(#skillsGlow)"
        />
      )}

      {/* Human Head Silhouette (Facing Right) */}
      <path
        d="M32 86 C32 86 36 78 40 76 C40 72 38 68 37 60 C36 50 38 30 58 26 C76 22 88 34 88 48 C88 56 84 62 84 65 C85 68 88 71 88 75 C85 76 83 78 81 80 C81 83 83 86 84 87 L68 87 C68 82 66 78 62 76 C55 76 48 82 48 87 L32 86 Z"
        fill="#3b1b68"
      />

      {/* Glowing Lightbulb in the Mind */}
      <g transform="translate(62, 44)">
        {/* Glow halo rays */}
        <g stroke="#f59e0b" strokeWidth="2" strokeLinecap="round">
          <line x1="0" y1="-17" x2="0" y2="-13" />
          <line x1="-12" y1="-12" x2="-9" y2="-9" />
          <line x1="12" y1="-12" x2="9" y2="-9" />
          <line x1="-16" y1="0" x2="-12" y2="0" />
          <line x1="16" y1="0" x2="12" y2="0" />
        </g>
        {/* Bulb Glass */}
        <path
          d="M-8 -4 C-10 -8 -6 -14 0 -14 C6 -14 10 -8 8 -4 C6 -1 5 1 4 4 L-4 4 C-5 1 -6 -1 -8 -4 Z"
          fill="#ffffff"
        />
        {/* Bulb Screw Base */}
        <rect x="-3" y="5" width="6" height="2" rx="0.5" fill="#e2e8f0" />
        <rect x="-2" y="7.5" width="4" height="2" rx="0.5" fill="#e2e8f0" />
      </g>

      {/* Skill Cogwheel at Base / Neck */}
      <g transform="translate(74, 76)">
        <circle cx="0" cy="0" r="12" fill="#ffffff" />
        <circle cx="0" cy="0" r="10" fill="#a855f7" />
        <rect x="-2" y="-14" width="4" height="28" rx="1" fill="#a855f7" />
        <rect x="-14" y="-2" width="28" height="4" rx="1" fill="#a855f7" />
        <rect x="-2" y="-14" width="4" height="28" rx="1" transform="rotate(45)" fill="#a855f7" />
        <rect x="-2" y="-14" width="4" height="28" rx="1" transform="rotate(-45)" fill="#a855f7" />
        <circle cx="0" cy="0" r="4" fill="#ffffff" />
      </g>
    </svg>
  );
}

export function PillarCareersLogo({ size = 56, className = "", standalone = false }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Careers Pillar Logo"
      style={{ overflow: "visible" }}
    >
      <defs>
        <linearGradient id="careerRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#22c55e" />
        </linearGradient>
        <filter id="careerGlow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#22c55e" floodOpacity="0.25" />
        </filter>
      </defs>

      {/* Optional Outer Ring */}
      {standalone && (
        <circle
          cx="60"
          cy="60"
          r="52"
          stroke="url(#careerRingGrad)"
          strokeWidth="6"
          strokeLinecap="round"
          fill="#ffffff"
          filter="url(#careerGlow)"
        />
      )}

      {/* Professional in Suit / Executive Avatar (Left Side) */}
      <g>
        {/* Head */}
        <circle cx="40" cy="38" r="10" fill="#0f375a" />
        {/* Suit & Collar */}
        <path
          d="M22 84 C22 66 28 54 40 54 C52 54 58 66 58 84 Z"
          fill="#0f375a"
        />
        {/* White Shirt Triangle */}
        <polygon points="40,54 34,66 46,66" fill="#ffffff" />
        {/* Green / Navy Tie */}
        <polygon points="40,60 38,78 40,82 42,78" fill="#15803d" />
      </g>

      {/* Rising Bar Chart (Right Side) */}
      <g fill="#0284c7">
        {/* Bar 1 */}
        <rect x="68" y="68" width="8" height="16" rx="2" />
        {/* Bar 2 */}
        <rect x="80" y="56" width="8" height="28" rx="2" fill="#0090c0" />
        {/* Bar 3 */}
        <rect x="92" y="44" width="8" height="40" rx="2" fill="#00a3e0" />
      </g>

      {/* Rising Growth Arrow Curving Upwards */}
      <g>
        <path
          d="M66 60 Q82 42 98 28"
          stroke="#22c55e"
          strokeWidth="4.5"
          strokeLinecap="round"
          fill="none"
        />
        <polygon points="104,24 92,26 99,35" fill="#22c55e" />
      </g>
    </svg>
  );
}

/**
 * Connected Chain Ribbon Graphic (Interconnected horizontal loop matching user illustration)
 */
export function PillarsConnectedChainIllustration({ className = "" }) {
  const pillars = [
    { id: "edu", name: "Education", color: "#0066cc", Logo: PillarEducationLogo },
    { id: "tech", name: "Technology", color: "#00a3e0", Logo: PillarTechnologyLogo },
    { id: "ind", name: "Industry", color: "#f59e0b", Logo: PillarIndustryLogo },
    { id: "skills", name: "Skills", color: "#7c3aed", Logo: PillarSkillsLogo },
    { id: "careers", name: "Careers", color: "#16a34a", Logo: PillarCareersLogo },
  ];

  return (
    <div className={`pillars-connected-chain-wrap ${className}`}>
      <div className="pillars-chain-grid">
        {pillars.map((pillar) => {
          const LogoComp = pillar.Logo;
          return (
            <div key={pillar.id} className="pillar-chain-node">
              <div
                className="pillar-chain-emblem"
                style={{
                  borderColor: pillar.color,
                  boxShadow: `0 8px 24px -4px ${pillar.color}33`,
                }}
              >
                <LogoComp size={54} />
              </div>
              <span className="pillar-chain-label" style={{ color: pillar.color }}>
                {pillar.name}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
