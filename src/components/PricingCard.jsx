import React, { useState } from "react";
import {
  ArrowRight,
  Tag,
  Clock,
  ShieldCheck,
  Award,
  Cloud,
  Flame,
} from "lucide-react";
import "./PricingCard.css";
import { PORTAL_LOGIN_URL } from "../config/site";
import { useService } from "../hooks/useService";
import { courseService } from "../services";

const BENEFIT_ICONS = { ShieldCheck, Award, Cloud };

export default function PricingCard({
  currentPrice,
  originalPrice, // the crossed-out price; leave out when there is none
  comingSoon = false,
  couponCode = "",
  setCouponCode = () => {},
  handleApplyCoupon = (e) => e?.preventDefault?.(),
  couponMessage = { text: "", isError: false },
  isFree = false, // a free course has no coupon box
  onEnrollNow,
  enrollment, // { eyebrow, titleLine1, titleLine2, duration }
}) {
  const { programBenefits } = useService(courseService.getContent);
  const [showCouponInput, setShowCouponInput] = useState(false);

  const saving = originalPrice > currentPrice ? Math.round((1 - currentPrice / originalPrice) * 100) : 0;

  const handleEnrollClick = () => {
    if (onEnrollNow) {
      onEnrollNow();
    } else {
      window.location.assign(PORTAL_LOGIN_URL);
    }
  };

  return (
    <div className="gc-enrollment-card-container">
      {/* Ambient outer blue/cyan glow */}
      <div className="gc-enrollment-ambient-glow" aria-hidden="true" />

      {/* Main vertical card */}
      <div className="gc-enrollment-card">
        {/* Background Network/Cloud Constellation SVG Pattern */}
        <div className="gc-card-bg-network" aria-hidden="true">
          <svg
            className="gc-network-svg"
            viewBox="0 0 400 650"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Soft Ambient Radial Gradients */}
            <circle cx="340" cy="80" r="160" fill="url(#gcRadialGlow1)" opacity="0.3" />
            <circle cx="60" cy="480" r="180" fill="url(#gcRadialGlow2)" opacity="0.2" />

            {/* Cloud & Node Network Grid */}
            <g opacity="0.12" stroke="#4285F4" strokeWidth="0.8" strokeDasharray="3 3">
              <line x1="30" y1="90" x2="160" y2="60" />
              <line x1="160" y1="60" x2="280" y2="130" />
              <line x1="280" y1="130" x2="360" y2="90" />
              <line x1="160" y1="60" x2="190" y2="190" />
              <line x1="190" y1="190" x2="90" y2="260" />
              <line x1="190" y1="190" x2="310" y2="280" />
              <line x1="90" y1="260" x2="210" y2="380" />
              <line x1="310" y1="280" x2="210" y2="380" />
              <line x1="210" y1="380" x2="340" y2="470" />
              <line x1="90" y1="260" x2="50" y2="450" />
              <line x1="50" y1="450" x2="210" y2="530" />
              <line x1="340" y1="470" x2="210" y2="530" />
            </g>

            {/* Glowing Network Nodes */}
            <g opacity="0.35">
              <circle cx="160" cy="60" r="3" fill="#4285F4" />
              <circle cx="280" cy="130" r="2.5" fill="#38BDF8" />
              <circle cx="190" cy="190" r="3.5" fill="#4285F4" />
              <circle cx="90" cy="260" r="2.5" fill="#34A853" />
              <circle cx="310" cy="280" r="3" fill="#FBBC04" />
              <circle cx="210" cy="380" r="4" fill="#4285F4" />
              <circle cx="340" cy="470" r="3" fill="#EA4335" />
              <circle cx="50" cy="450" r="3" fill="#38BDF8" />
            </g>

            {/* Subtle Google Cloud Silhouette */}
            <path
              d="M320 180 C310 180 300 186 295 195 C290 192 284 190 278 190 C264 190 252 201 252 215 C252 217 252 218 253 220 C242 222 234 231 234 243 C234 256 245 267 259 267 L335 267 C347 267 357 257 357 245 C357 234 349 224 338 223 C338 221 338 220 338 218 C338 205 328 195 315 195 C310 195 306 197 302 200"
              stroke="#4285F4"
              strokeWidth="1.2"
              strokeDasharray="4 4"
              opacity="0.08"
              fill="none"
            />

            <defs>
              <radialGradient id="gcRadialGlow1" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#4285F4" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#4285F4" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="gcRadialGlow2" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>
        </div>

        {/* 1. Diagonal Top-Right Ribbon: "MOST POPULAR" */}
        <div className="gc-ribbon-wrapper" aria-hidden="true">
          <div className="gc-diagonal-ribbon">
            <span>{comingSoon ? "COMING SOON" : "MOST POPULAR"}</span>
          </div>
        </div>

        {/* 2. Header Section: Eyebrow + Large Course Title */}
        <div className="gc-card-header">
          {/* Eyebrow with Google Brand Accent */}
          <div className="gc-card-eyebrow">
            <span className="gc-eyebrow-text">{enrollment.eyebrow}</span>
          </div>

          {/* Large Bold Course Title with subtle gradient glow */}
          <div className="gc-card-title-lockup">
            <h3 className="gc-card-title-main">
              <span className="gc-title-line-1">{enrollment.titleLine1}</span>
              {enrollment.titleLine2 ? <span className="gc-title-line-2">{enrollment.titleLine2}</span> : null}
            </h3>
            {/* Subtle glow accent behind title */}
            <div className="gc-title-glow-accent" aria-hidden="true" />
          </div>
        </div>

        {/* Subtle separator divider line */}
        <div className="gc-card-divider" />

        {/* 3. Pricing & Duration Section */}
        <div className="gc-pricing-block">
          <div className="gc-price-top-row">
            <div className="gc-price-figures">
              <span className="gc-price-current">{currentPrice === 0 ? "Free" : `₹${currentPrice.toLocaleString("en-IN")}`}</span>
              {saving > 0 && <span className="gc-price-original">₹{originalPrice.toLocaleString("en-IN")}</span>}
            </div>
            {saving > 0 && (
              <div className="gc-savings-badge">
                <Flame size={11} className="gc-savings-flame" />
                <span>{saving}% OFF</span>
              </div>
            )}
          </div>

          <div className="gc-duration-row">
            <div className="gc-duration-chip">
              <Clock size={12} className="gc-duration-icon" />
              <span>{enrollment.duration}</span>
            </div>
            <span className="gc-duration-sep">•</span>
            <span className="gc-access-text">Lifetime Access &amp; Labs</span>
          </div>
        </div>

        {/* 4. Optional Coupon Code Drawer / Toggle */}
        <div className="gc-coupon-section">
          {isFree ? null : !showCouponInput ? (
            <button
              type="button"
              className="gc-coupon-toggle-btn"
              onClick={() => setShowCouponInput(true)}
            >
              <Tag size={12} />
              <span>Have a promo coupon?</span>
            </button>
          ) : (
            <form className="gc-coupon-form" onSubmit={handleApplyCoupon}>
              <div className="gc-coupon-input-wrap">
                <Tag size={13} className="gc-coupon-icon" />
                <input
                  type="text"
                  placeholder="Enter code"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="gc-coupon-input"
                  aria-label="Coupon code"
                  autoFocus
                />
                <button type="submit" className="gc-coupon-apply-btn">
                  Apply
                </button>
              </div>
              {couponMessage?.text && (
                <span
                  className={`gc-coupon-msg ${
                    couponMessage.isError ? "error" : "success"
                  }`}
                >
                  {couponMessage.text}
                </span>
              )}
            </form>
          )}
        </div>

        {/* 5. Prominent Animated Bottom CTA: "Start Learning →" */}
        <div className="gc-cta-container">
          {/* Pulsing Aura Behind Button */}
          <div className="gc-cta-pulse-aura" aria-hidden="true" />

          <button
            type="button"
            className="gc-cta-button"
            onClick={handleEnrollClick}
            disabled={comingSoon}
            style={comingSoon ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
            id="gc-enrollment-cta-btn"
          >
            {/* Continuous Shimmer Light Beam */}
            <span className="gc-cta-shimmer-beam" aria-hidden="true" />

            {/* Glowing Accent Ring */}
            <span className="gc-cta-inner-ring" aria-hidden="true" />

            <span className="gc-cta-content">
              <span className="gc-cta-text">{comingSoon ? "Coming Soon" : "Start Learning"}</span>
              <span className="gc-cta-arrow" aria-hidden="true">
                <ArrowRight size={18} strokeWidth={2.5} className="gc-arrow-icon" />
              </span>
            </span>
          </button>
        </div>

        {/* 6. Benefit Rows (Placed below Start Learning CTA) */}
        <div className="gc-benefits-container">
          <div className="gc-benefits-list">
            {programBenefits.map((b, index) => {
              const IconComponent = BENEFIT_ICONS[b.icon];
              return (
                <div
                  key={index}
                  className="gc-benefit-item"
                  style={{ "--item-delay": `${index * 0.08 + 0.1}s` }}
                >
                  <div className={`gc-benefit-icon-badge ${b.theme}`}>
                    <IconComponent size={17} strokeWidth={2.2} />
                  </div>
                  <div className="gc-benefit-text-stack">
                    <span className="gc-benefit-title">{b.title}</span>
                    <span className="gc-benefit-desc">{b.desc}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
