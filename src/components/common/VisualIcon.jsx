import React from "react";
import {
  Building2,
  BookOpen,
  Award,
  Layers,
  Briefcase,
  Laptop,
  Trophy,
  Users,
  Zap,
  GraduationCap,
  Cpu,
  Lightbulb,
  Rocket,
  Globe,
  ShieldCheck,
  BarChart3,
  Cloud,
  Network,
  Server,
  Code2,
  Terminal,
  Compass,
  Sparkles,
  Presentation,
  Workflow,
  Wrench,
} from "lucide-react";
import "./VisualIcon.css";

/**
 * VisualIcon: Centralized, corporate-grade icon & visual system for InGage EduTech.
 * Features clean geometry, subtle depth, InGage navy/green/blue palette, and zero emoji look.
 */
export default function VisualIcon({
  name,
  size = 22,
  variant = "navy", // 'navy' | 'green' | 'blue' | 'purple' | 'gold'
  className = "",
  showHalo = false,
}) {
  const iconMap = {
    // 1. Core Categories & Domains
    "coe-labs": Building2,
    coe: Building2,
    "center-of-excellence": Building2,
    lab: Building2,
    "industry-labs": Building2,

    "certified-courses": Award,
    certification: Award,
    course: BookOpen,
    learning: BookOpen,
    "learning-path": Workflow,

    "practical-training": Layers,
    practical: Layers,
    projects: Code2,
    portfolio: Layers,
    skills: Wrench,

    placements: Briefcase,
    career: Briefcase,
    "job-opportunities": Briefcase,

    internships: Laptop,
    internship: Laptop,
    "student-outcomes": GraduationCap,
    students: GraduationCap,

    hackathons: Trophy,
    hackathon: Trophy,
    competitions: Trophy,

    seminars: Users,
    webinar: Presentation,
    keynote: Users,

    bootcamps: Zap,
    innovation: Lightbulb,
    "innovation-support": Rocket,
    "institution-benefits": Building2,

    // 2. Specialized Technologies
    cloud: Cloud,
    "google-cloud": Cloud,
    "cloud-engineering": Network,
    "cloud-foundations": Server,
    "generative-ai": Sparkles,
    "ai-ml": Cpu,
    ai: Cpu,
    "cyber-security": ShieldCheck,
    security: ShieldCheck,
    "data-analytics": BarChart3,
    analytics: BarChart3,
    iot: Network,
    embedded: Cpu,
    robotics: Cpu,
    software: Terminal,
    general: Compass,

    // 3. Audience / Profiles
    "final-year": GraduationCap,
    undergrad: BookOpen,
    engineering: Cpu,
    enthusiasts: Lightbulb,
    graduates: Rocket,
    "emerging-tech": Globe,
  };

  const IconComponent = iconMap[name?.toLowerCase?.()] || Award;

  return (
    <span
      className={`visual-icon-root ${showHalo ? "has-halo" : ""} variant-${variant} ${className}`}
      aria-hidden="true"
    >
      <IconComponent size={size} className="visual-icon-svg" />
    </span>
  );
}
