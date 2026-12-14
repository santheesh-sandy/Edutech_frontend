import React from "react";
import { CheckCircle2 } from "lucide-react";

// Official Enterprise Brand Vector SVGs (Authentic Corporate Marks)
function CompanyOfficialLogo({ name, size = 36, initials = "" }) {
  const norm = (name || "").toLowerCase();

  // 1. Google Cloud / Google
  if (norm.includes("google") || norm.includes("gcp")) {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" fill="none" role="img" aria-label="Google">
        <path
          fill="#4285F4"
          d="M44.5 20H24v8.5h11.8C34.7 33.9 30.1 37 24 37c-7.2 0-13-5.8-13-13s5.8-13 13-13c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 4.1 29.6 2 24 2 11.8 2 2 11.8 2 24s9.8 22 22 22c11 0 21-8 21-22 0-1.3-.2-2.7-.5-4z"
        />
        <path
          fill="#34A853"
          d="M6.3 14.7l6.6 4.8C14.7 16.1 19 13.5 24 13.5c3.1 0 5.9 1.1 8.1 2.9l6.4-6.4C34.6 4.1 29.6 2 24 2 16.7 2 10.4 7.2 6.3 14.7z"
        />
        <path
          fill="#FBBC05"
          d="M24 46c5.5 0 10.4-2 14.2-5.4l-6.6-5.4c-2.1 1.4-4.7 2.3-7.6 2.3-5.2 0-9.6-3.3-11.2-8l-6.6 5.1C10.3 41.2 16.6 46 24 46z"
        />
        <path
          fill="#EA4335"
          d="M44.5 20H24v8.5h11.8c-.8 2.5-2.3 4.6-4.2 6.1l6.6 5.4C42.2 36.3 45 30.6 45 24c0-1.3-.2-2.7-.5-4z"
        />
      </svg>
    );
  }

  // 2. IBM (Authentic 8-bar striped mark)
  if (norm.includes("ibm")) {
    return (
      <svg width={size + 6} height={size - 8} viewBox="0 0 64 28" fill="none" role="img" aria-label="IBM">
        <path
          fill="#052FAD"
          d="M2 2h14v3H2zm0 4h14v3H2zm0 4h14v3H2zm0 4h14v3H2zm0 4h14v3H2zm0 4h14v3H2zm0 4h14v3H2zm0 4h14v3H2z"
        />
        <path
          fill="#052FAD"
          d="M20 2h16c3.3 0 6 2.7 6 6 0 1.8-.8 3.4-2.1 4.5 2.5 1 4.1 3.4 4.1 6.5 0 3.8-3.1 7-7 7H20V2zm5 5v3h9c1.1 0 2-.9 2-2s-.9-1-2-1h-9zm0 7v3h10c1.1 0 2-.9 2-2s-.9-1-2-1H25zm0 7v3h11c1.7 0 3-1.3 3-3s-1.3-3-3-3H25z"
        />
        <path
          fill="#052FAD"
          d="M46 2h16v3H46zm0 4h6l2 4 2-4h6v3h-4.5l-2.5 5-2.5-5H46zm0 8h3l3 6 3-6h3v3h-1.5l-3.5 7-3.5-7H46zm0 8h16v3H46zm0 4h16v3H46zm0 4h16v3H46z"
        />
      </svg>
    );
  }

  // 3. Cognizant (Modern C-Helix brand mark)
  if (norm.includes("cognizant")) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none" role="img" aria-label="Cognizant">
        <defs>
          <linearGradient id="cogGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0033A0" />
            <stop offset="50%" stopColor="#0066CC" />
            <stop offset="100%" stopColor="#00A3E0" />
          </linearGradient>
        </defs>
        <circle cx="18" cy="18" r="16" fill="#F0F7FF" />
        <path
          d="M27 12C24.8 8.8 21.2 7 17.5 7 11.2 7 6 12.2 6 18.5S11.2 30 17.5 30c4.2 0 7.8-2.2 9.8-5.6"
          stroke="url(#cogGradient)"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="17.5" cy="18.5" r="4.5" fill="#0033A0" />
      </svg>
    );
  }

  // 4. Tata Consultancy Services / Tata Elxsi / TATA (Authentic Blue Oval Crest & Mark)
  if (norm.includes("tata") || norm.includes("tcs") || norm.includes("elxsi")) {
    return (
      <svg width={size + 8} height={size - 2} viewBox="0 0 52 32" fill="none" role="img" aria-label="TATA">
        {/* Outer classic Tata blue ring */}
        <ellipse cx="16" cy="16" rx="13.5" ry="11.5" stroke="#004B87" strokeWidth="2.6" fill="#F8FAFC" />
        {/* Stylized twin-T crest inside */}
        <path
          d="M9 11h14M16 11v10M11.5 15.5h9"
          stroke="#004B87"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* TATA Bold text */}
        <text
          x="39"
          y="20.5"
          textAnchor="middle"
          fill="#004B87"
          fontSize="11.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="0.8"
        >
          TATA
        </text>
      </svg>
    );
  }

  // 5. Infosys (Official Italic Cyan-Blue Signature)
  if (norm.includes("infosys")) {
    return (
      <svg width={size + 14} height={size - 6} viewBox="0 0 64 24" fill="none" role="img" aria-label="Infosys">
        <text
          x="32"
          y="18"
          textAnchor="middle"
          fill="#007CC3"
          fontSize="15"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          fontStyle="italic"
          letterSpacing="0.4"
        >
          Infosys
        </text>
      </svg>
    );
  }

  // 6. Accenture (Official Greater-than Mark)
  if (norm.includes("accenture")) {
    return (
      <svg width={size + 14} height={size - 4} viewBox="0 0 66 26" fill="none" role="img" aria-label="Accenture">
        <text
          x="28"
          y="18"
          textAnchor="middle"
          fill="#000000"
          fontSize="12.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="-0.3"
        >
          accenture
        </text>
        <path
          d="M54 11l4 3.5-4 3.5"
          stroke="#A100FF"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // 7. Wipro (Multi-Color Circular Dot Ring)
  if (norm.includes("wipro")) {
    return (
      <svg width={size + 10} height={size} viewBox="0 0 54 30" fill="none" role="img" aria-label="Wipro">
        <circle cx="11" cy="7" r="3.2" fill="#E61E25" />
        <circle cx="18" cy="11" r="3.2" fill="#F37023" />
        <circle cx="20" cy="18" r="3.2" fill="#58B947" />
        <circle cx="11" cy="24" r="3.2" fill="#00A3E0" />
        <circle cx="4" cy="18" r="3.2" fill="#0033A0" />
        <circle cx="4" cy="11" r="3.2" fill="#6A2A82" />
        <circle cx="11" cy="15" r="2.4" fill="#1E293B" />
        <text
          x="39"
          y="19.5"
          textAnchor="middle"
          fill="#1E293B"
          fontSize="11.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="0.2"
        >
          wipro
        </text>
      </svg>
    );
  }

  // 8. Capgemini (Ace of Spades Iconic Mark)
  if (norm.includes("capgemini")) {
    return (
      <svg width={size + 14} height={size - 2} viewBox="0 0 64 28" fill="none" role="img" aria-label="Capgemini">
        <path
          d="M10 6c-3.8 0-6.5 2.6-6.5 5.8 0 3.2 3.8 5.2 6.5 8.4 2.7-3.2 6.5-5.2 6.5-8.4C16.5 8.6 13.8 6 10 6z"
          fill="#0070AD"
        />
        <path d="M8.5 20.2h3v3.5h-3z" fill="#0070AD" />
        <text
          x="38"
          y="18.5"
          textAnchor="middle"
          fill="#0070AD"
          fontSize="10"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
        >
          Capgemini
        </text>
      </svg>
    );
  }

  // 9. Deloitte (Navy Bold + Green Dot)
  if (norm.includes("deloitte")) {
    return (
      <svg width={size + 14} height={size - 4} viewBox="0 0 64 26" fill="none" role="img" aria-label="Deloitte">
        <text
          x="28"
          y="18.5"
          textAnchor="middle"
          fill="#0F172A"
          fontSize="13"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="-0.3"
        >
          Deloitte
        </text>
        <circle cx="56" cy="17" r="2.8" fill="#86BC25" />
      </svg>
    );
  }

  // 10. Amazon AWS (Authentic Smile Arrow Mark)
  if (norm.includes("amazon") || norm.includes("aws")) {
    return (
      <svg width={size + 10} height={size - 2} viewBox="0 0 54 28" fill="none" role="img" aria-label="Amazon AWS">
        <text
          x="27"
          y="15.5"
          textAnchor="middle"
          fill="#232F3E"
          fontSize="14.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="-0.3"
        >
          aws
        </text>
        <path
          d="M13 20c7 3.8 21 3.8 28 0"
          stroke="#FF9900"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <path
          d="M39 18.5l3.2 1.5-1.5 2.5"
          stroke="#FF9900"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  // 11. Microsoft Azure / Microsoft (Official 4-Square Logo)
  if (norm.includes("microsoft") || norm.includes("azure")) {
    return (
      <svg width={size + 10} height={size - 2} viewBox="0 0 56 28" fill="none" role="img" aria-label="Microsoft">
        <rect x="4" y="5" width="8.5" height="8.5" fill="#F25022" rx="1" />
        <rect x="14.5" y="5" width="8.5" height="8.5" fill="#7FBA00" rx="1" />
        <rect x="4" y="15.5" width="8.5" height="8.5" fill="#00A4EF" rx="1" />
        <rect x="14.5" y="15.5" width="8.5" height="8.5" fill="#FFB900" rx="1" />
        <text
          x="40"
          y="18.5"
          textAnchor="middle"
          fill="#475569"
          fontSize="9"
          fontWeight="800"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
        >
          Microsoft
        </text>
      </svg>
    );
  }

  // 12. Cisco Systems (Iconic 9-Bar Bridge Wave)
  if (norm.includes("cisco")) {
    return (
      <svg width={size + 12} height={size} viewBox="0 0 58 30" fill="none" role="img" aria-label="Cisco">
        <g stroke="#049FD9" strokeWidth="2.5" strokeLinecap="round">
          <line x1="6" y1="13" x2="6" y2="18" />
          <line x1="11" y1="9" x2="11" y2="18" />
          <line x1="16" y1="13" x2="16" y2="18" />
          <line x1="21" y1="6" x2="21" y2="18" />
          <line x1="26" y1="13" x2="26" y2="18" />
          <line x1="31" y1="9" x2="31" y2="18" />
          <line x1="36" y1="13" x2="36" y2="18" />
        </g>
        <text
          x="47"
          y="18"
          textAnchor="middle"
          fill="#049FD9"
          fontSize="9.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
        >
          CISCO
        </text>
      </svg>
    );
  }

  // 13. NVIDIA (Authentic Green Claw/Eye Spiral Mark)
  if (norm.includes("nvidia")) {
    return (
      <svg width={size + 12} height={size - 2} viewBox="0 0 60 28" fill="none" role="img" aria-label="NVIDIA">
        <path
          d="M6 21V7c6 0 11 4.5 11 10.5 0 1.5-.3 2.8-.8 3.5"
          stroke="#76B900"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M6 17v-6c3.5 0 6.5 2.5 6.5 6 0 .8-.2 1.5-.5 2"
          stroke="#76B900"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <text
          x="38"
          y="18.5"
          textAnchor="middle"
          fill="#76B900"
          fontSize="11.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="0.3"
        >
          nVIDIA
        </text>
      </svg>
    );
  }

  // 14. Siemens (Official Petrol Cyan Brand Wordmark)
  if (norm.includes("siemens")) {
    return (
      <svg width={size + 14} height={size - 4} viewBox="0 0 66 26" fill="none" role="img" aria-label="Siemens">
        <rect width="66" height="26" rx="4" fill="#00646E" />
        <text
          x="33"
          y="18"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="11.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="1.8"
        >
          SIEMENS
        </text>
      </svg>
    );
  }

  // 15. Bosch (Official Robert Bosch Red Armature Mark + Wordmark)
  if (norm.includes("bosch")) {
    return (
      <svg width={size + 14} height={size} viewBox="0 0 64 30" fill="none" role="img" aria-label="Bosch">
        {/* Bosch Armature Symbol */}
        <circle cx="12" cy="15" r="10" stroke="#EA1C24" strokeWidth="2.6" fill="#FFF5F5" />
        <path
          d="M6 11.5h12M6 18.5h12M8.5 11.5v7M15.5 11.5v7"
          stroke="#EA1C24"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          x="42"
          y="20"
          textAnchor="middle"
          fill="#EA1C24"
          fontSize="12.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="0.8"
        >
          BOSCH
        </text>
      </svg>
    );
  }

  // 16. Qualcomm (Official Deep Blue Brandmark)
  if (norm.includes("qualcomm")) {
    return (
      <svg width={size + 14} height={size - 4} viewBox="0 0 66 26" fill="none" role="img" aria-label="Qualcomm">
        <rect width="66" height="26" rx="4" fill="#003366" />
        <text
          x="33"
          y="17.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="11"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="0.8"
        >
          Qualcomm
        </text>
      </svg>
    );
  }

  // 17. Texas Instruments (Official TI Red Map + Emblem)
  if (norm.includes("texas") || norm.includes("instruments") || norm === "ti") {
    return (
      <svg width={size + 12} height={size} viewBox="0 0 60 30" fill="none" role="img" aria-label="Texas Instruments">
        {/* Texas State Silhouette in TI Red */}
        <path
          d="M4 8h10l3 3.5h5l2.5 3.5-2.5 3.5 3 5.5-5.5 2-4.5-2-4.5 2-3-4.5-2.5-2V8z"
          fill="#CC0000"
        />
        <text
          x="13.5"
          y="18.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="8.5"
          fontWeight="900"
          fontStyle="italic"
          fontFamily="sans-serif"
        >
          ti
        </text>
        <text
          x="41"
          y="20"
          textAnchor="middle"
          fill="#CC0000"
          fontSize="13"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="1"
        >
          TI
        </text>
      </svg>
    );
  }

  // 18. Intel (Official Lowercase Italic Brandmark)
  if (norm.includes("intel")) {
    return (
      <svg width={size + 12} height={size - 4} viewBox="0 0 58 26" fill="none" role="img" aria-label="Intel">
        <text
          x="28"
          y="19.5"
          textAnchor="middle"
          fill="#0071C5"
          fontSize="17"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          fontStyle="italic"
          letterSpacing="-0.8"
        >
          intel
        </text>
        <circle cx="10" cy="5.5" r="2.2" fill="#00C7FD" />
      </svg>
    );
  }

  // 19. ABB (Official Red Bold Lettermark)
  if (norm.includes("abb")) {
    return (
      <svg width={size + 12} height={size - 4} viewBox="0 0 56 26" fill="none" role="img" aria-label="ABB">
        <rect width="56" height="26" rx="4" fill="#FF000F" />
        <text
          x="28"
          y="19"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="15"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="1.8"
        >
          ABB
        </text>
      </svg>
    );
  }

  // 20. Schneider Electric (Official Green Switch Icon + Text)
  if (norm.includes("schneider")) {
    return (
      <svg width={size + 14} height={size} viewBox="0 0 66 30" fill="none" role="img" aria-label="Schneider Electric">
        <rect x="2" y="4" width="22" height="22" rx="4.5" fill="#009530" />
        <path
          d="M6.5 15h5.5l3.5-5 3.5 10"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="46"
          y="19"
          textAnchor="middle"
          fill="#009530"
          fontSize="8.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
        >
          Schneider
        </text>
      </svg>
    );
  }

  // 21. L&T / L&T Technology Services (Navy Circle Emblem)
  if (norm.includes("l&t") || norm.includes("larsen") || norm.includes("ltts")) {
    return (
      <svg width={size + 12} height={size} viewBox="0 0 58 30" fill="none" role="img" aria-label="L&T">
        <circle cx="13" cy="15" r="11" fill="#003366" />
        <circle cx="13" cy="15" r="9.5" stroke="#F59E0B" strokeWidth="1" fill="none" />
        <text
          x="13"
          y="19"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="9.5"
          fontWeight="900"
          fontFamily="sans-serif"
        >
          LT
        </text>
        <text
          x="40"
          y="20"
          textAnchor="middle"
          fill="#003366"
          fontSize="12.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="0.8"
        >
          L&amp;T
        </text>
      </svg>
    );
  }

  // 22. Tesla
  if (norm.includes("tesla")) {
    return (
      <svg width={size + 12} height={size - 4} viewBox="0 0 56 26" fill="none" role="img" aria-label="Tesla">
        <path d="M8 6c6-1.6 16-1.6 22 0l-1 2.8C24 7.8 14 7.8 9 8.8L8 6z" fill="#E82127" />
        <path d="M17 10h4v12h-4V10z" fill="#E82127" />
        <text
          x="40"
          y="18.5"
          textAnchor="middle"
          fill="#E82127"
          fontSize="9"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="1.2"
        >
          TESLA
        </text>
      </svg>
    );
  }

  // 23. Samsung
  if (norm.includes("samsung")) {
    return (
      <svg width={size + 14} height={size - 4} viewBox="0 0 64 26" fill="none" role="img" aria-label="Samsung">
        <ellipse cx="32" cy="13" rx="30" ry="12" fill="#1428A0" />
        <text
          x="32"
          y="17"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="9.5"
          fontWeight="800"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="1"
        >
          SAMSUNG
        </text>
      </svg>
    );
  }

  // 24. Zoho
  if (norm.includes("zoho")) {
    return (
      <svg width={size + 12} height={size - 4} viewBox="0 0 56 26" fill="none" role="img" aria-label="Zoho">
        <rect x="2" y="4" width="12" height="18" rx="3" fill="#E11D48" />
        <text x="8" y="17" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">Z</text>
        <rect x="15" y="4" width="12" height="18" rx="3" fill="#16A34A" />
        <text x="21" y="17" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">O</text>
        <rect x="28" y="4" width="12" height="18" rx="3" fill="#2563EB" />
        <text x="34" y="17" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">H</text>
        <rect x="41" y="4" width="12" height="18" rx="3" fill="#EAB308" />
        <text x="47" y="17" textAnchor="middle" fill="#FFFFFF" fontSize="10" fontWeight="900">O</text>
      </svg>
    );
  }

  // 25. Red Hat
  if (norm.includes("red hat") || norm.includes("redhat")) {
    return (
      <svg width={size + 14} height={size - 2} viewBox="0 0 64 28" fill="none" role="img" aria-label="Red Hat">
        <path d="M8 15c2.5-6 11-7 16-3.5 2.5 1.8 2.5 5 0 6.8-3.8 2.5-13.8 2.5-16-3.3z" fill="#EE0000" />
        <path d="M5 15c7.5 2.5 18.5 2.5 22 0" stroke="#111827" strokeWidth="2.5" strokeLinecap="round" />
        <text
          x="44"
          y="18.5"
          textAnchor="middle"
          fill="#111827"
          fontSize="9.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
        >
          Red Hat
        </text>
      </svg>
    );
  }

  // 26. Honeywell
  if (norm.includes("honeywell")) {
    return (
      <svg width={size + 14} height={size - 6} viewBox="0 0 66 24" fill="none" role="img" aria-label="Honeywell">
        <text
          x="33"
          y="17.5"
          textAnchor="middle"
          fill="#EE3124"
          fontSize="11.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="0.2"
        >
          Honeywell
        </text>
      </svg>
    );
  }

  // 27. STMicroelectronics
  if (norm.includes("stmicro") || norm.includes("st micro")) {
    return (
      <svg width={size + 10} height={size - 2} viewBox="0 0 54 28" fill="none" role="img" aria-label="STMicroelectronics">
        <rect width="54" height="28" rx="4" fill="#002D62" />
        <text
          x="27"
          y="19"
          textAnchor="middle"
          fill="#38BDF8"
          fontSize="13"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="1"
        >
          ST
        </text>
      </svg>
    );
  }

  // 28. Rockwell Automation
  if (norm.includes("rockwell")) {
    return (
      <svg width={size + 14} height={size - 4} viewBox="0 0 66 26" fill="none" role="img" aria-label="Rockwell Automation">
        <rect width="66" height="26" rx="4" fill="#C41230" />
        <text
          x="33"
          y="17.5"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="10"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="0.4"
        >
          Rockwell
        </text>
      </svg>
    );
  }

  // 29. AMD
  if (norm.includes("amd")) {
    return (
      <svg width={size + 12} height={size - 4} viewBox="0 0 58 26" fill="none" role="img" aria-label="AMD">
        <rect width="58" height="26" rx="4" fill="#111827" />
        <path d="M10 8h4v10h-4z" fill="#009A66" />
        <path d="M10 8l5 5-5 5" stroke="#009A66" strokeWidth="2" strokeLinecap="round" />
        <text
          x="37"
          y="18"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="12.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="1"
        >
          AMD
        </text>
      </svg>
    );
  }

  // 30. Oracle
  if (norm.includes("oracle")) {
    return (
      <svg width={size + 14} height={size - 4} viewBox="0 0 64 26" fill="none" role="img" aria-label="Oracle">
        <rect width="64" height="26" rx="4" fill="#EA1C24" />
        <text
          x="32"
          y="18"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="11.5"
          fontWeight="900"
          fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
          letterSpacing="1.2"
        >
          ORACLE
        </text>
      </svg>
    );
  }

  // Fallback Initials Emblem
  const displayLetters = initials || name.slice(0, 3).toUpperCase();
  return (
    <div
      className="cdf-company-default-mark"
      style={{
        width: `${size + 4}px`,
        height: `${size - 4}px`,
        borderRadius: "6px",
        background: "linear-gradient(135deg, #1E293B, #0F172A)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        color: "#38BDF8",
        fontWeight: "800",
        fontSize: "10px",
        letterSpacing: "0.5px",
        border: "1px solid rgba(56, 189, 248, 0.2)",
      }}
    >
      {displayLetters}
    </div>
  );
}

export default function HiringCompanies({ data }) {
  const companiesList = data?.hiringCompanies?.companies || [];
  if (!companiesList.length) return null;

  const formattedCompanies = companiesList.map((c) => ({
    name: c.name,
    industry: c.industry || "",
    initials: c.initials || "",
  }));

  const heading = data?.hiringCompanies?.heading || "Companies Hiring for Related Skills";
  const subtitle = data?.hiringCompanies?.subtitle || "Explore leading organizations and engineering environments where these practical skills are in high demand.";

  const mid = Math.ceil(formattedCompanies.length / 2);
  const row1 = formattedCompanies.slice(0, mid);
  const row2 = formattedCompanies.slice(mid);

  // Duplicate items to ensure smooth infinite loop
  const row1Items = [...row1, ...row1, ...row1, ...row1];
  const row2Items = [...row2, ...row2, ...row2, ...row2];

  return (
    <section className="cdf-section cdf-companies-section" id="hiring-companies">
      <div className="cdf-container">
        <div className="cdf-section-header">
          <span className="cdf-section-eyebrow">INDUSTRY DEMAND</span>
          <h2 className="cdf-section-title">
            {heading}
          </h2>
          <p className="cdf-section-subtitle">
            {subtitle}
          </p>
        </div>

        {/* Continuous Infinite Marquee with Edge Gradient Masks */}
        <div className="cdf-companies-marquee-wrapper" aria-label="Hiring Companies Marquee">
          {/* Row 1: Leftward Marquee */}
          <div className="cdf-companies-marquee-row cdf-comp-marquee-left">
            <div className="cdf-companies-marquee-track">
              {row1Items.map((comp, idx) => (
                <div key={`c1-${idx}`} className="cdf-company-card">
                  <div className="cdf-company-logo-wrap" aria-hidden="true">
                    <CompanyOfficialLogo name={comp.name} size={38} initials={comp.initials} />
                  </div>

                  <div className="cdf-company-meta">
                    <div className="cdf-company-title-row">
                      <h3 className="cdf-company-name">{comp.name}</h3>
                      <CheckCircle2 size={13} className="cdf-company-verified-icon" aria-label="Verified Partner" />
                    </div>
                    {comp.industry && (
                      <span className="cdf-company-industry">{comp.industry}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Row 2: Rightward Marquee */}
          <div className="cdf-companies-marquee-row cdf-comp-marquee-right">
            <div className="cdf-companies-marquee-track">
              {row2Items.map((comp, idx) => (
                <div key={`c2-${idx}`} className="cdf-company-card">
                  <div className="cdf-company-logo-wrap" aria-hidden="true">
                    <CompanyOfficialLogo name={comp.name} size={38} initials={comp.initials} />
                  </div>

                  <div className="cdf-company-meta">
                    <div className="cdf-company-title-row">
                      <h3 className="cdf-company-name">{comp.name}</h3>
                      <CheckCircle2 size={13} className="cdf-company-verified-icon" aria-label="Verified Partner" />
                    </div>
                    {comp.industry && (
                      <span className="cdf-company-industry">{comp.industry}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
