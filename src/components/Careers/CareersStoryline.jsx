import React, { useState } from "react";
import { ArrowRight, BookOpen, Wrench, Eye, TrendingUp, CheckCircle } from "lucide-react";
import { useService } from "../../hooks/useService";
import { careersService } from "../../services";
import "./CareersStoryline.css";

const STEP_ICONS = { BookOpen, Wrench, Eye, TrendingUp };

export default function CareersStoryline({ onExploreRoles }) {
  const { storySteps } = useService(careersService.getContent);
  const [activeStepId, setActiveStepId] = useState("01");

  const activeStep = storySteps.find((s) => s.id === activeStepId) || storySteps[0];
  const IconComponent = STEP_ICONS[activeStep.icon] || BookOpen;

  return (
    <section className="careers-storyline-root" id="careers-storyline">
      <div className="container">
        {/* Section Header */}
        <div className="section-header center-text">
          <span className="section-eyebrow">
            THE INGAGE CAREER JOURNEY
          </span>
          <h2 className="section-title">HOW YOU GROW AT INGAGE</h2>
          <p className="section-subtitle">
            A continuous progression designed to take you from foundational discovery to production leadership.
          </p>
        </div>

        {/* 4 Connected Interactive Story Pills / Tabs */}
        <div className="storyline-nav-tabs">
          {storySteps.map((step) => (
            <button
              key={step.id}
              type="button"
              className={`storyline-nav-btn ${activeStepId === step.id ? "active" : ""}`}
              onClick={() => setActiveStepId(step.id)}
            >
              <span className="storyline-nav-num">{step.id}</span>
              <span className="storyline-nav-tag">{step.tag}</span>
              {activeStepId === step.id && <span className="storyline-nav-indicator" />}
            </button>
          ))}
        </div>

        {/* Dynamic Story Card Showcase */}
        <div className="storyline-showcase-card">
          <div className="storyline-content-side">
            <div className="storyline-phase-badge">
              <span className="phase-num">{activeStep.id}</span>
              <span className="phase-tag">{activeStep.tag}</span>
            </div>

            <h3 className="storyline-step-title">{activeStep.title}</h3>
            <p className="storyline-step-desc">{activeStep.description}</p>

            <ul className="storyline-bullets-list">
              {activeStep.bullets.map((bullet, idx) => (
                <li key={idx} className="storyline-bullet-item">
                  <CheckCircle size={15} className="bullet-check text-green" />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <div className="storyline-card-cta-wrap">
              <button
                type="button"
                className="btn-storyline-cta"
                onClick={onExploreRoles}
                aria-label={`Explore open roles for ${activeStep.tag}`}
              >
                <span>Find opportunities in this track</span>
                <ArrowRight size={14} className="storyline-cta-arrow" />
              </button>
            </div>
          </div>

          <div className="storyline-visual-side">
            <div className="storyline-img-frame">
              <img
                src={activeStep.image}
                alt={activeStep.title}
                className="storyline-img"
                key={activeStep.id}
                loading="lazy"
                decoding="async"
              />
              <div className="storyline-img-overlay" />
              <div className="storyline-img-badge">
                <IconComponent size={14} className="text-green" />
                <span>PHASE {activeStep.id} · {activeStep.tag}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
