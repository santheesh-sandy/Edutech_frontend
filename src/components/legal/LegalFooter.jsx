import { useTranslation } from "react-i18next";
import { ArrowUp } from "lucide-react";
import { POLICY_LINKS, COMPANY } from "../../config/site";

export default function LegalFooter({ companyName, activePage = "privacy", onNavigate }) {
  const { t } = useTranslation();

  const handleLinkClick = (e, path) => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(path);
    } else {
      window.location.href = path;
    }
  };

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer className="legal-footer-root" role="contentinfo">
      <div className="legal-footer-container">
        {/* Left Side: Brand Name & Links */}
        <div className="legal-footer-left">
          <span className="legal-footer-brand-name">
            © {new Date().getFullYear()} {companyName}
            {COMPANY.gstin && <> · GSTIN: {COMPANY.gstin}</>}
          </span>
          <span aria-hidden="true">•</span>
          <nav className="legal-footer-links-nav" aria-label="Legal footer navigation">
            {POLICY_LINKS.map((p) => (
              <a
                key={p.key}
                href={p.path}
                className={`legal-footer-nav-link ${activePage === p.key ? "is-active" : ""}`}
                onClick={(e) => handleLinkClick(e, p.path)}
              >
                {p.label}
              </a>
            ))}
            <a href="/contact-us" className="legal-footer-nav-link" onClick={(e) => handleLinkClick(e, "/contact-us")}>
              Contact Us
            </a>
            <a
              href="/"
              className="legal-footer-nav-link"
              onClick={(e) => handleLinkClick(e, "/")}
            >
              {t("legalHeader.backToWebsite", { defaultValue: "Back to Website" })}
            </a>
          </nav>
        </div>

        {/* Right Side: Back to Top */}
        <div className="legal-footer-right">
          <button
            type="button"
            className="legal-back-to-top-btn"
            onClick={handleScrollToTop}
            aria-label="Scroll back to top of page"
          >
            <span>{t("legal.backToTop", { defaultValue: "Back to Top" })}</span>
            <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
}
