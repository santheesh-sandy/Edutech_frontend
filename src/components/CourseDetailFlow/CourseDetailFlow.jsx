import React from "react";
import CourseSkills from "./CourseSkills";
import CourseOutcomes from "./CourseOutcomes";
import CourseProjects from "./CourseProjects";
import CareerFlow from "./CareerFlow";
import CareerOpportunities from "./CareerOpportunities";
import HiringCompanies from "./HiringCompanies";
import "./CourseDetailFlow.css";

export default function CourseDetailFlow({
  courseData,
  onEnrollClick,
}) {
  if (!courseData) return null;

  return (
    <div className="course-detail-flow-wrapper">
      {/* 1. SKILLS YOU'LL GAIN */}
      <CourseSkills data={courseData} />

      {/* 3. KEY RESPONSIBILITIES & OUTCOMES */}
      <CourseOutcomes data={courseData} />

      {/* 4. PORTFOLIO PROJECTS */}
      <CourseProjects data={courseData} />

      {/* 5. COMPLETE YOUR CAREER FLOW */}
      <CareerFlow data={courseData} onEnrollClick={onEnrollClick} />

      {/* 6. TARGET CAREER OPPORTUNITIES */}
      <CareerOpportunities data={courseData} />

      {/* 7. TOP HIRING COMPANIES */}
      <HiringCompanies data={courseData} />
    </div>
  );
}
