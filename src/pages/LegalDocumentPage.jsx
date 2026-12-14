import { useState, useEffect, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { ShieldCheck, FileText, RotateCcw, PackageCheck, Calendar, Building2 } from "lucide-react";
import LegalHeader from "../components/legal/LegalHeader";
import LegalSidebar from "../components/legal/LegalSidebar";
import LegalMobileContents from "../components/legal/LegalMobileContents";
import LegalSection from "../components/legal/LegalSection";
import LegalFooter from "../components/legal/LegalFooter";
import { useService } from "../hooks/useService";
import { policyService } from "../services";
import { POLICY_LINKS } from "../config/site";
import "../styles/legal-pages.css";

// One layout for every legal policy page (Privacy, Terms, Refund, Delivery)
const DOCUMENTS = {
  privacy: { Icon: ShieldCheck, i18nKey: "privacy", badge: "LEGAL & PRIVACY PORTAL" },
  terms: { Icon: FileText, i18nKey: "terms", badge: "TERMS OF SERVICE PORTAL" },
  refund: { Icon: RotateCcw, i18nKey: "refundPolicy", badge: "PAYMENTS & REFUNDS" },
  delivery: { Icon: PackageCheck, i18nKey: "deliveryPolicy", badge: "SERVICE DELIVERY" },
};

const HEADER_OFFSET = 85;

export default function LegalDocumentPage({ docKey = "privacy", onNavigate }) {
  const { t } = useTranslation();
  const { Icon, i18nKey, badge } = DOCUMENTS[docKey] || DOCUMENTS.privacy;
  const { title, subtitle, lastUpdated, entity, sections, contact } = useService(policyService.getPolicy, docKey);

  const [activeSectionId, setActiveSectionId] = useState(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      return window.location.hash.replace(/^#/, "");
    }
    return sections[0]?.id;
  });

  // Scrollspy to detect active section while scrolling
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const scrollPosition = window.scrollY + 140;
      for (let i = sections.length - 1; i >= 0; i--) {
        const element = document.getElementById(sections[i].id);
        if (element && scrollPosition >= element.offsetTop) {
          setActiveSectionId(sections[i].id);
          break;
        }
      }
    };
    const handleScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      cancelAnimationFrame(frame);
    };
  }, [sections]);

  // Jump to the section in the URL hash (or the top) when the page opens
  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo({ top: 0, behavior: "instant" });
      return undefined;
    }
    const targetId = window.location.hash.replace(/^#/, "");
    const timer = setTimeout(() => {
      const el = document.getElementById(targetId);
      if (el) {
        const y = el.getBoundingClientRect().top + window.pageYOffset - HEADER_OFFSET;
        window.scrollTo({ top: y, behavior: "smooth" });
        setActiveSectionId(targetId);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [docKey]);

  const handleSectionClick = useCallback((e, sectionId) => {
    e.preventDefault();
    const target = document.getElementById(sectionId);
    if (target) {
      const y = target.getBoundingClientRect().top + window.pageYOffset - HEADER_OFFSET;
      window.scrollTo({ top: y, behavior: "smooth" });
      setActiveSectionId(sectionId);
      window.history.pushState?.(null, "", `#${sectionId}`);
    }
  }, []);

  const go = (e, path) => {
    if (onNavigate) {
      e.preventDefault();
      onNavigate(path);
    }
  };

  return (
    <div className="legal-portal-root">
      {/* 1. Sticky header with links to every policy */}
      <LegalHeader activePage={docKey} onNavigate={onNavigate} />

      {/* 2. Mobile table of contents */}
      <LegalMobileContents sections={sections} activeSectionId={activeSectionId} onSectionClick={handleSectionClick} />

      {/* 3. Sidebar + document */}
      <div className="legal-portal-body">
        <div className="legal-layout-container">
          <LegalSidebar
            sections={sections}
            activeSectionId={activeSectionId}
            onSectionClick={handleSectionClick}
            sidebarTitle={title}
            contact={contact}
          />

          <main className="legal-main-document-area" id="main-document">
            <header className="legal-doc-banner-block">
              <div className="legal-doc-pill-badge">
                <Icon size={14} />
                <span>{t(`${i18nKey}.badge`, { defaultValue: badge })}</span>
              </div>

              <h1 className="legal-doc-main-heading">{t(`${i18nKey}.title`, { defaultValue: title })}</h1>

              <p className="legal-doc-lead-summary">{t(`${i18nKey}.lead`, { defaultValue: subtitle })}</p>

              <div className="legal-doc-metadata-bar">
                <div className="legal-doc-meta-item">
                  <Calendar size={14} />
                  <span>
                    <strong>{t(`${i18nKey}.lastUpdated`, { defaultValue: "Last Updated" })}:</strong> {lastUpdated}
                  </span>
                </div>
                <span className="legal-doc-meta-dot" aria-hidden="true">•</span>
                <div className="legal-doc-meta-item">
                  <Building2 size={14} />
                  <span>
                    <strong>{t(`${i18nKey}.entity`, { defaultValue: "Entity" })}:</strong> {entity}
                  </span>
                </div>
              </div>

              {/* Switch between policies */}
              <nav className="legal-policy-switcher" aria-label="Other policies">
                {POLICY_LINKS.filter((p) => p.key !== docKey).map((p) => (
                  <a key={p.key} href={p.path} className="legal-doc-quick-switcher" onClick={(e) => go(e, p.path)}>
                    {p.label}
                  </a>
                ))}
              </nav>
            </header>

            <div className="legal-sections-flow">
              {sections.map((section, idx) => (
                <LegalSection
                  key={section.id}
                  section={section}
                  contact={contact}
                  isLast={idx === sections.length - 1}
                  onNavigate={onNavigate}
                />
              ))}
            </div>
          </main>
        </div>
      </div>

      {/* 4. Footer */}
      <LegalFooter companyName={contact.legalName} activePage={docKey} onNavigate={onNavigate} />
    </div>
  );
}
