// The home page below its first screen. Texts: src/mocks/home.mock.json, Google courses: backend (HomeCourses.jsx)
import {
  ArrowRight, Award, Briefcase, Check, Hammer, Laptop, Mic, Microscope, Quote, Rocket, Shield, Trophy, Wrench,
} from "lucide-react";
import { useService } from "../../hooks/useService";
import { homeService } from "../../services";
import { CONTACT_EMAIL } from "../../config/site";
import WhenVisible from "../common/WhenVisible";
import CountUp from "./CountUp";
import HomeCourses from "./HomeCourses";
import PageLink from "./PageLink";
import { PARTNERS } from "./partnerLogos";
import Reveal from "./Reveal";

const OFFER_ICONS = {
  "coe-labs": Microscope, "certified-courses": Award, "practical-training": Hammer, placements: Briefcase,
  internships: Laptop, hackathons: Rocket, seminars: Mic, bootcamps: Wrench,
};
const PILLAR_LOGOS = {
  government: [["TN Skill", "/assets/brand/tn-skill-logo.png"]],
  technology: [["Google Cloud", "/assets/brand/google-cloud-logo.svg"], ["Oracle", "/assets/brand/oracle-logo.svg"], ["IBM", "/assets/brand/ibm-logo.png"]],
};
const mail = (subject) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`;
const Arrow = () => <ArrowRight className="hm-i" aria-hidden="true" />;

// Photo with a number on one side, text on the other
function PhotoAndText({ id, image, content, eyebrow, title, icons, photoRight, children }) {
  return (
    <section className={`hm-w hm-sec hm-split${photoRight ? " hm-split-right" : ""}`} id={id}>
      <Reveal className="hm-photo">
        <img src={image} alt="" loading="lazy" decoding="async" />
        <div><CountUp value={content.stat} /><span>{content.statLabel}</span>{content.statNote}</div>
      </Reveal>
      <Reveal>
        <p className="hm-eyebrow">{eyebrow}</p>
        <h2>{title}</h2>
        <p className="hm-sub">{content.description}</p>
        <ul className="hm-points">
          {content.points.map((p, i) => {
            const Icon = icons[i];
            return <li key={p.title}><Icon className="hm-i" aria-hidden="true" /><div><b>{p.title}</b><p>{p.desc}</p></div></li>;
          })}
        </ul>
        <div className="hm-btns">{children}</div>
      </Reveal>
    </section>
  );
}

export default function HomeSections({ onNavigate }) {
  const {
    stats, about, enterprisePartners, centerOfExcellence, ecosystem, internshipsAndHackathons, testimonials,
  } = useService(homeService.getContent);

  return (
    <>
      <section className="hm-w hm-sec" id="stats" aria-label="InGage in numbers">
        <div className="hm-stats">
          {stats.map((s) => <div key={s.label}><CountUp value={s.value} /><span>{s.label}</span></div>)}
        </div>
        <p className="hm-eyebrow hm-trust">TRUSTED BY 1,750+ INSTITUTIONS &amp; INDUSTRY LEADERS</p>
        <ul className="hm-partners" aria-label="Our partners">
          {PARTNERS.map((p) => <li key={p.name}><i aria-hidden="true">{p.logo}</i><div><b>{p.name}</b><small>{p.desc}</small></div></li>)}
        </ul>
      </section>

      <section className="hm-w hm-sec hm-about" id="about">
        <Reveal>
          <h2>BUILD SKILLS.<br /><i>GET CERTIFIED.</i></h2>
          <p className="hm-sub">{about.description}</p>
          <div className="hm-btns">
            <PageLink className="hm-btn" to="/courses" onNavigate={onNavigate}>Explore Courses <Arrow /></PageLink>
            <PageLink className="hm-btn hm-btn-line" to="/center-of-excellence" onNavigate={onNavigate}>Set Up a CoE</PageLink>
          </div>
        </Reveal>
        <ul className="hm-offers">
          {about.cards.map((c) => {
            const Icon = OFFER_ICONS[c.id];
            return <Reveal as="li" key={c.id}><Icon className="hm-i" aria-hidden="true" /><div><h3>{c.title}</h3><p>{c.description}</p></div></Reveal>;
          })}
        </ul>
      </section>

      <WhenVisible id="courses" waitClass="hm-sec hm-courses-wait"><HomeCourses onNavigate={onNavigate} /></WhenVisible>

      <section className="hm-w hm-sec" id="partners">
        <Reveal className="hm-head">
          <div><p className="hm-eyebrow">GLOBAL CERTIFICATIONS</p><h2>Enterprise <i>Partners</i></h2><p className="hm-sub">{enterprisePartners.description}</p></div>
        </Reveal>
        <div className="hm-enterprise">
          {enterprisePartners.partners.map((p) => (
            <Reveal key={p.brand}>
              <img src={p.logo} alt={p.brand} loading="lazy" />
              <h3>{p.headline}</h3>
              <p>{p.details}</p>
              <p className="hm-certified"><b>CERTIFIED SPECIALIZATIONS:</b> Industry Calibrated</p>
              <div className="hm-ticks">{p.features.map((f) => <span key={f}><Check className="hm-i" aria-hidden="true" />{f}</span>)}</div>
              <div className="hm-enterprise-foot">
                <span>Available for Semester Credit Integration</span>
                <a href={mail(`Inquiry: ${p.brand} Curriculum Syllabus`)}>Request Syllabus</a>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="hm-w hm-sec" id="coe">
        <Reveal className="hm-head">
          <div><p className="hm-eyebrow">EXPERIENTIAL INFRASTRUCTURE</p><h2>Turnkey <i>Centres of Excellence</i></h2><p className="hm-sub">{centerOfExcellence.description}</p></div>
          <PageLink className="hm-btn" to="/center-of-excellence" onNavigate={onNavigate}>Explore CoE Domains <Arrow /></PageLink>
        </Reveal>
        <div className="hm-labs">
          {centerOfExcellence.technologies.map((t) => (
            <Reveal key={t.id}>
              <PageLink to="/center-of-excellence" onNavigate={onNavigate}>
                <div><img src={t.image} alt="" loading="lazy" decoding="async" /></div>
                <h3>{t.name}</h3>
                <p>{t.desc}</p>
              </PageLink>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="hm-w hm-sec" id="ecosystem">
        <Reveal className="hm-head">
          <div><h2>Our Skilling <i>Partnerships</i></h2><p className="hm-sub">{ecosystem.description}</p></div>
        </Reveal>
        <div className="hm-pillars">
          {ecosystem.pillars.map((p) => (
            <Reveal key={p.id}>
              <div className="hm-pillar-top">
                {p.stat && <CountUp value={p.stat} />}
                {PILLAR_LOGOS[p.id]?.map(([name, src]) => <img key={name} src={src} alt={name} loading="lazy" />)}
              </div>
              <h3>{p.title}</h3>
              <p>{p.desc}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <PhotoAndText
        id="internships"
        image="/assets/careers/pathway-internships.jpg"
        content={internshipsAndHackathons.internships}
        eyebrow="CAREER INTEGRATION"
        title={<>Structured Academic <i>Internships</i></>}
        icons={[Check, Check, Check]}
      >
        <PageLink className="hm-btn" to="/internships" onNavigate={onNavigate}>Explore Internships</PageLink>
        <a className="hm-btn hm-btn-line" href={mail("Inquiry: College Internship Partnership")}>Inquire for Campus</a>
      </PhotoAndText>

      <PhotoAndText
        id="hackathons"
        image="/assets/internship/internship-hero-bg.jpg"
        content={internshipsAndHackathons.hackathons}
        eyebrow="COMPETITIVE ARENAS"
        title={<>National Innovation <u>Hackathons</u></>}
        icons={[Trophy, Shield, Award]}
        photoRight
      >
        <PageLink className="hm-btn" to="/hackathons" onNavigate={onNavigate}>Explore Hackathons Portal</PageLink>
      </PhotoAndText>

      <section className="hm-w hm-sec" id="testimonials">
        <Reveal className="hm-head">
          <div>
            <p className="hm-eyebrow">STUDENT SUCCESS STORIES</p>
            <h2>Transforming <i>Student Careers</i></h2>
            <p className="hm-sub">
              Hear from students and faculty across premier engineering institutions who transformed their academic journeys through
              InGage Centre of Excellence.
            </p>
          </div>
          <PageLink className="hm-btn" to="/courses" onNavigate={onNavigate}>EXPLORE COURSES <Arrow /></PageLink>
        </Reveal>
        <div className="hm-quotes">
          {testimonials.map((t) => (
            <Reveal as="figure" key={t.author}>
              <Quote className="hm-i" aria-hidden="true" />
              <blockquote>{t.quote}</blockquote>
              <figcaption>
                <i aria-hidden="true">{t.author[0]}</i>
                <div><b>{t.author}</b><small>{t.institution}<br />{t.track}</small></div>
              </figcaption>
            </Reveal>
          ))}
        </div>
      </section>
    </>
  );
}
