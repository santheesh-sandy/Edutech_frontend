import React from "react";
import FooterLinks from "./FooterLinks";
import FooterSocials from "./FooterSocials";

export default function FooterColumn({ column, onNavigate }) {
  const { title, links, contactDetails, socials } = column;

  return (
    <div className="footer-column-item">
      {/* Column Heading */}
      <div className="footer-column-heading-wrap">
        <h3 className="footer-column-title">{title}</h3>
      </div>

      {/* Column Content Body */}
      <div className="footer-column-body">
        <div className="footer-column-body-inner">
          {/* Main Link List */}
          <FooterLinks links={links} onNavigate={onNavigate} />

          {/* Direct Contact Information (For Connect Column) */}
          {contactDetails && (
            <div className="footer-direct-contact-group">
              <span className="contact-subhead">Headquarters Contact</span>

              <div className="footer-c-item">
                <span className="c-item-label">Direct Phone</span>
                <a href={`tel:${contactDetails.phone}`} className="c-item-link">
                  {contactDetails.phoneDisplay}
                </a>
              </div>

              <div className="footer-c-item">
                <span className="c-item-label">Official Email</span>
                <a href={`mailto:${contactDetails.email}`} className="c-item-link">
                  {contactDetails.email}
                </a>
              </div>

              <div className="footer-c-item">
                <span className="c-item-label">Location</span>
                <span className="c-item-text">{contactDetails.location}</span>
              </div>
            </div>
          )}

          {/* Socials (For Connect Column) */}
          {socials && <FooterSocials socials={socials} />}
        </div>
      </div>
    </div>
  );
}
