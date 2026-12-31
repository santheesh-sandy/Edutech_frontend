// InGage + Google programs of the home page. Fees, days and pictures come from the backend.
import { useState } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { useService } from "../../hooks/useService";
import { courseService, homeService } from "../../services";
import { CONTACT_EMAIL } from "../../config/site";
import PageLink from "./PageLink";
import Reveal from "./Reveal";

const rupees = (n) => `₹${Number(n).toLocaleString("en-IN")}`;

export default function HomeCourses({ onNavigate }) {
  const courses = useService(courseService.getCourses, "google");
  const { courseFilters } = useService(homeService.getContent);
  const [active, setActive] = useState("ALL");
  const inCategory = (id) => courses.filter((c) => id === "ALL" || c.category === id);
  const filters = courseFilters.map(({ id, label }) => [id, label, inCategory(id).length]).filter(([, , n]) => n > 0);

  return (
    <section className="hm-w hm-sec" id="courses">
      <Reveal className="hm-head">
        <div>
          <p className="hm-eyebrow">GOOGLE-CERTIFIED TRACKS</p>
          <h2><u>Google-Certified</u> Career Pathways</h2>
          <p className="hm-sub">
            InGage is Google&apos;s Official Training Partner in India, delivering {courses.length} certified course tracks on campus with
            instructor-led sessions, real Cloud lab access, 5+ industry projects, and an exclusive 50% discount on Google certification exams.
          </p>
        </div>
      </Reveal>
      <div className="hm-filter" role="group" aria-label="Course category">
        {filters.map(([id, label, count]) => (
          <button key={id} type="button" aria-pressed={active === id} onClick={() => setActive(id)}>{label} {count}</button>
        ))}
        <p className="hm-count"><b>{String(courses.length).padStart(2, "0")}</b> CAREER TRACKS</p>
      </div>
      <div className="hm-courses">
        {inCategory(active).map((c) => (
          <PageLink key={c.slug || c.path} className="hm-course" to={c.path} onNavigate={onNavigate}>
            <div className="hm-course-img">
              {c.image && <img src={c.image} alt="" loading="lazy" decoding="async" width="480" height="253" />}
              <em>GOOGLE CERTIFICATION{c.isHighDemand && <span>HIGH DEMAND</span>}</em>
            </div>
            <div className="hm-course-text">
              <h3>{c.programTitle || c.title}</h3>
              <p>Google &amp; InGage EduTech • {c.domainLabel}</p>
              <div>
                <b>{c.price === 0 ? "Free" : rupees(c.price)}{c.originalPrice > c.price && <s>{rupees(c.originalPrice)}</s>}</b>
                {c.courseDays && <span><Clock className="hm-i" aria-hidden="true" />{c.courseDays}</span>}
                <u>View Course</u>
              </div>
            </div>
          </PageLink>
        ))}
        <div className="hm-ask">
          <h3>Not sure which track is right for you?</h3>
          <a className="hm-btn" href={`mailto:${CONTACT_EMAIL}?subject=Course%20Advising%20Inquiry%20-%20InGage%20EduTech`}>
            Talk to an expert <ArrowRight className="hm-i" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
