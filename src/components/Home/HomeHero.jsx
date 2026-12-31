// First screen of the home page: heading, search, the student with the circling skill cards, course categories
import { useEffect, useRef, useState } from "react";
import { Award, Bot, Cloud, Cpu, Glasses, Shield, Sparkles } from "lucide-react";
import { useSearch } from "../../context/SearchContext";
import { homeService } from "../../services";
import { LOGOS } from "./categoryLogos";
import HomeSearch from "./HomeSearch";
import PageLink from "./PageLink";
import { wantsLessMotion } from "./onScreen";
import { useHeroMotion } from "./useHeroMotion";

// icon, name on the card, words it searches for
const SKILLS = [
  [Cloud, "Cloud", "Cloud"], [Sparkles, "Gen AI", "Generative AI"], [Bot, "Robotics", "Robotics"],
  [Glasses, "AR / VR", "VR"], [Shield, "Cyber security", "Cyber Security"], [Cpu, "IoT", "IoT"],
];

const READY = ["career-ready", "interview-ready", "internship-ready", "placement-ready", "industry-ready"];

const CAREER_WORDS = [
  ["Skill assessment", "/login"], ["Internships", "/internships"], ["Hackathons", "/hackathons"], ["Career workshop", "/webinar"],
];

// "Become career-ready", then "Become interview-ready", …
function ReadyLine() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (wantsLessMotion()) return undefined;
    const timer = setInterval(() => !document.hidden && setAt((i) => (i + 1) % READY.length), 2400);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="hm-ready">
      <span className="hm-sr">Become career-ready</span>
      <span aria-hidden="true">Become</span>
      <b key={at} aria-hidden="true">{READY[at]}</b>
    </div>
  );
}

// src/mocks/hero.mock.json; listed twice so that the moving strip has no gap
function Categories({ onNavigate, copy }) {
  return (
    <div aria-hidden={copy || undefined}>
      {homeService.hero.categories.map(({ id, label, logo, logoSize, path }) => {
        const Logo = LOGOS[logo];
        return (
          <PageLink key={id} to={path} onNavigate={onNavigate} tabIndex={copy ? -1 : undefined}>
            <span aria-hidden="true"><Logo size={logoSize} /></span>
            {label}
          </PageLink>
        );
      })}
    </div>
  );
}

export default function HomeHero({ onNavigate }) {
  const root = useRef(null);
  useHeroMotion(root);
  const { setSearchQuery, setActiveSource, setIsDropdownOpen } = useSearch();

  const searchFor = (words) => {
    setActiveSource("main");
    setSearchQuery(words);
    setIsDropdownOpen(true);
    document.getElementById("hero-search-input").focus();
  };

  return (
    <>
      <section className="hm-hero" id="home" ref={root}>
        <svg className="hm-beam" fill="none" aria-hidden="true">
          <path data-m="beam" stroke="#76b82a" strokeWidth="5" strokeLinecap="round" />
          <g data-m="spark" stroke="#15428f" strokeWidth="3.5" strokeLinecap="round">
            <path d="M-2-15V-28M11-11L20-20M-15 9L-26 16" />
          </g>
        </svg>
        <div className="hm-w hm-hero-grid">
          <div className="hm-hero-text">
            <div className="hm-cii" data-m="text"><Award className="hm-i" aria-hidden="true" />TOP COMPANY HONOR BY CII FOR SOCIAL IMPACT</div>
            <h1>
              <span data-m="line">Build the skills. </span>
              <span data-m="line">Gain the experience. </span>
              <span data-m="line"><span data-m="last">Shape your career.</span></span>
            </h1>
            <div data-m="text">
              <ReadyLine />
              <p>Career readiness starts on campus: Google-certified courses, hands-on labs, internships and placements, all in one place.</p>
            </div>
            <HomeSearch onNavigate={onNavigate} data-m="text" />
            <div className="hm-words" data-m="text">
              {CAREER_WORDS.map(([word, path]) => <PageLink key={word} to={path} onNavigate={onNavigate}>{word}</PageLink>)}
            </div>
          </div>
          <div className="hm-pic" data-m="pic">
            <svg className="hm-fill" viewBox="0 0 580 600" aria-hidden="true">
              <defs>
                <linearGradient id="hm-green" x1="0" y1="0" x2="1" y2="1">
                  <stop stopColor="#9ad84c" />
                  <stop offset="1" stopColor="#5f9d1c" />
                </linearGradient>
              </defs>
              <path data-m="halo" fill="#dcedc2" />
              <path data-m="shape" fill="url(#hm-green)" />
            </svg>
            <svg className="hm-fill hm-ring-back" fill="none" aria-hidden="true">
              <path data-m="ring-back" stroke="#15428f" strokeWidth="2.5" strokeDasharray="2 9" strokeLinecap="round" />
            </svg>
            <div className="hm-stage">
              <img
                className="hm-girl"
                data-m="girl"
                src="/assets/home/student.webp"
                srcSet="/assets/home/student-small.webp 640w, /assets/home/student.webp 1080w"
                sizes="(max-width: 900px) 360px, 530px"
                width="1080"
                height="1202"
                fetchPriority="high"
                alt="Student with a laptop and backpack, pointing to the heading"
              />
            </div>
            <svg className="hm-fill hm-ring-front" fill="none" aria-hidden="true">
              <path data-m="ring-front" stroke="#fff" strokeWidth="2.5" strokeDasharray="2 9" strokeLinecap="round" />
            </svg>
            {SKILLS.map(([Icon, name, words]) => (
              <button key={name} type="button" className="hm-skill" data-m="card" title={`Search ${words}`} onClick={() => searchFor(words)}>
                <Icon className="hm-i" aria-hidden="true" />{name}
              </button>
            ))}
          </div>
        </div>
      </section>
      <nav className="hm-cat" aria-label="Course categories">
        <div>
          <Categories onNavigate={onNavigate} />
          <Categories onNavigate={onNavigate} copy />
        </div>
      </nav>
    </>
  );
}
