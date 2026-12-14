import "./BrandLogo.css";

// Official InGage EduTech stacked logo (public/assets/brand/ingage-edutech-logo.png, 446x240)
const LOGO_SRC = "/assets/brand/ingage-edutech-logo.png";
const LOGO_RATIO = 446 / 240;
const HEIGHTS = { small: 34, normal: 48, large: 60 };

export default function BrandLogo({ className = "", size = "normal" }) {
  const height = HEIGHTS[size] || HEIGHTS.normal;
  return (
    <span className={`ingage-brand-logo logo-${size} ${className}`}>
      <img
        src={LOGO_SRC}
        alt="InGage EduTech"
        width={Math.round(height * LOGO_RATIO)}
        height={height}
        className="brand-logo-img"
        loading="eager"
        fetchPriority="high"
        decoding="async"
      />
    </span>
  );
}
