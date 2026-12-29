// Manufacturing Industry Readiness Program (MIRP): the public program page (/mirp).
// The program itself is course 27 of the learning portal (portal/public/mirp-course.js): "Enroll" opens it there,
// where the learner pays (Fee Payment form, or a Silver, Gold or Platinum package) and studies 7 modules and 3 practicals.
import { Factory, Clock, CalendarDays, Ruler, ShieldCheck, ClipboardCheck, Briefcase, Handshake, ArrowRight, CheckCircle2 } from "lucide-react";
import { openLmsCourse } from "../components/CoursesHoverMenu";
import StartCountdown from "../components/StartCountdown";
import "./MirpPage.css";

const MIRP_COURSE = 27;

const BENEFITS = [
  { icon: Clock, title: "80 hours in 10 days", text: "56 hours of engineering and workplace foundation, then 24 hours of hands-on practical exposure." },
  { icon: Factory, title: "Hybrid and hands-on", text: "7 modules live online or in a classroom, then 3 practicals on a manufacturing shop floor (or guided demonstrations)." },
  { icon: ClipboardCheck, title: "Skill scorecard", text: "A readiness score across 8 competency areas, from your daily tests and practical evaluation." },
  { icon: Handshake, title: "Assured placement support", text: "Placement-ready candidates are put forward to our manufacturing hiring partners." },
];

const FOUNDATION = [
  ["Applied Mathematics", "Fractions, decimals, percentages, ratios, unit conversions, metric measurements, tolerances, dimensional and production-rate calculations."],
  ["Applied Physics", "Force, pressure, work, power, energy, temperature, torque, rotational speed, friction, heat transfer, fluid flow and electrical fundamentals."],
  ["Applied Chemistry", "Metals and alloys, material properties, hardness, corrosion, lubricants, coolants, cleaning agents and contamination control."],
  ["Logical and Analytical Thinking", "Numerical reasoning, process flow, observation, problem-solving, cause-and-effect analysis and basic troubleshooting."],
  ["English and Workplace Communication", "Technical vocabulary, reading SOPs and work instructions, reporting defects, talking to supervisors, shift handover and self-introduction."],
  ["Quality, Safety and Shop-floor Practices", "PPE awareness, 5S, quality fundamentals, inspection, defect identification and traceability."],
];

const DAYS = [
  [1, "Applied Mathematics for the shop floor", "Online / classroom"],
  [2, "Applied Physics for machines and processes", "Online / classroom"],
  [3, "Applied Chemistry: materials, lubricants and cleanliness", "Online / classroom"],
  [4, "Logical and analytical thinking for problem-solving", "Online / classroom"],
  [5, "English and workplace communication", "Online / classroom"],
  [6, "Quality, safety and shop-floor practices", "Online / classroom"],
  [7, "Workplace and interview readiness", "Online / classroom"],
  [8, "Measurement and inspection with Vernier calipers and micrometers; engineering drawings and dimensional tolerances", "On-site practical"],
  [9, "Manufacturing processes, machining demonstrations, assembly procedures, tools, fasteners and torque discipline", "On-site practical"],
  [10, "Diesel fuel injection system orientation; quality control, defect identification, shop-floor safety, competency evaluation and interview preparation", "On-site practical"],
];

const AREAS = [
  ["Applied Mathematics", 15], ["Applied Physics", 12], ["Applied Chemistry", 8], ["Logical and Analytical Thinking", 10],
  ["English and Workplace Communication", 10], ["Manufacturing Practical Skills", 25], ["Quality and Safety", 10], ["Workplace and Interview Readiness", 10],
];

const RECORD = [
  "Eligibility and academic details, discipline and candidate profile",
  "LMS participation, module completion and assessment performance",
  "Technical foundation and applied problem-solving scores",
  "Practical evaluation and workplace readiness",
];

const ROLES = ["Production Trainee", "Quality Inspector (Trainee)", "Assembly Technician", "Machine Operator (CNC trainee)", "Maintenance Technician (Trainee)"];

const PLACEMENT = [
  "Candidates who finish all 10 days and reach a readiness score of 75% or more are put forward to our manufacturing hiring partners for interviews.",
  "Candidates below 75% get a re-assessment after guided practice on their weak areas.",
  "Placement support continues until the candidate is placed: interview scheduling, feedback and preparation.",
];

export default function MirpPage({ onNavigate }) {
  const enroll = () => openLmsCourse(MIRP_COURSE, false, onNavigate);
  return (
    <main className="mirp">
      <section className="mirp-hero">
        <div className="container mirp-hero-in">
          <div>
          <span className="mirp-kicker"><Factory size={16} /> InGage industry program</span>
          <h1>Manufacturing Industry Readiness Program <span>(MIRP)</span></h1>
          <p>Get job-ready for manufacturing in 10 days: the engineering basics, shop-floor communication, quality and safety, then hands-on measurement, assembly and inspection, with a skill scorecard and placement support.</p>
          <div className="mirp-facts">
            <span><CalendarDays size={18} /> 10 days</span>
            <span><Clock size={18} /> 80 hours</span>
            <span><Factory size={18} /> Hybrid: online + on-site</span>
          </div>
          <StartCountdown courseNumber={MIRP_COURSE} />
          <div className="mirp-cta">
            <button type="button" className="mirp-btn" onClick={enroll}>Enroll in MIRP <ArrowRight size={18} /></button>
            <button type="button" className="mirp-btn o" onClick={() => onNavigate && onNavigate("/contact-us")}>Talk to a counselor</button>
          </div>
          </div>
          <img className="mirp-pic" src="/assets/courses/mirp-banner.svg" width="1200" height="675" alt="A factory line with a robot arm, machined gears, a caliper and a quality check screen" />
        </div>
      </section>

      <section className="container mirp-sec">
        <div className="mirp-grid4">
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <div className="mirp-card" key={title}><Icon size={26} className="mirp-ic" /><h3>{title}</h3><p>{text}</p></div>
          ))}
        </div>
      </section>

      <section className="container mirp-sec">
        <h2>A. Engineering and workplace foundation <small>56 hours · Days 1–7</small></h2>
        <div className="mirp-table">
          <table>
            <thead><tr><th>Learning area</th><th>Core coverage</th></tr></thead>
            <tbody>{FOUNDATION.map(([a, c]) => <tr key={a}><td>{a}</td><td>{c}</td></tr>)}</tbody>
          </table>
        </div>
        <h2>B. Manufacturing application and practical exposure <small>24 hours · Days 8–10</small></h2>
        <p className="mirp-note">Three practical days at a partner manufacturing facility, subject to approval, availability, supervision and safety requirements. Where on-site access is not available for a batch, the practical days run as demonstrations, guided application exercises and assessment.</p>
      </section>

      <section className="container mirp-sec">
        <h2>10-day schedule · 7 modules + 3 practicals</h2>
        <ol className="mirp-days">
          {DAYS.map(([d, t, m]) => (
            <li key={d} className={m.startsWith("On-site") ? "site" : ""}><b>{d <= 7 ? `Module ${d}` : `Practical ${d - 7}`}</b><span>{t}</span><em>Day {d} · {m} · 8 hours</em></li>
          ))}
        </ol>
      </section>

      <section className="container mirp-sec mirp-two">
        <div>
          <h2><ClipboardCheck size={22} /> Competency assessment</h2>
          <p className="mirp-note">You are assessed before and during the program. Your skill scorecard weighs each area:</p>
          <div className="mirp-table">
            <table>
              <thead><tr><th>Assessment area</th><th>Weightage</th></tr></thead>
              <tbody>
                {AREAS.map(([a, w]) => <tr key={a}><td>{a}</td><td>{w}%</td></tr>)}
                <tr className="tot"><td>Total</td><td>100%</td></tr>
              </tbody>
            </table>
          </div>
        </div>
        <div>
          <h2><ShieldCheck size={22} /> Your readiness record</h2>
          <ul className="mirp-ck">{RECORD.map((r) => <li key={r}><CheckCircle2 size={18} />{r}</li>)}</ul>
          <h2 style={{ marginTop: 26 }}><Ruler size={22} /> Training materials</h2>
          <p className="mirp-note">Each module and practical has its sessions and a 5-question test in your student dashboard, under MIRP Program. The three practicals are the hands-on part of the program.</p>
        </div>
      </section>

      <section className="container mirp-sec mirp-two">
        <div className="mirp-card">
          <h2><Briefcase size={22} /> Internships and roles</h2>
          <ul className="mirp-ck">{ROLES.map((r) => <li key={r}><CheckCircle2 size={18} />{r}</li>)}</ul>
        </div>
        <div className="mirp-card">
          <h2><Handshake size={22} /> Assured placement</h2>
          <ul className="mirp-ck">{PLACEMENT.map((r) => <li key={r}><CheckCircle2 size={18} />{r}</li>)}</ul>
        </div>
      </section>

      <section className="container mirp-sec mirp-end">
        <h2>Ready to start your manufacturing career?</h2>
        <p>Enroll online, or choose MIRP as one of the courses in a Silver, Gold or Platinum yearly package.</p>
        <button type="button" className="mirp-btn" onClick={enroll}>Enroll in MIRP <ArrowRight size={18} /></button>
      </section>
    </main>
  );
}
