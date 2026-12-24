// Countdown to the day a portal course opens for learning ("learningStartsOn" of /api/courses). Nothing once it is open.
import { useEffect, useState } from "react";
import { courseService } from "../services";
import "./StartCountdown.css";

export default function StartCountdown({ courseNumber, bought = false }) {
  const [day, setDay] = useState("");
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let shown = true;
    courseService.getPortalCourses().then((list) => {
      if (shown) setDay(list.find((c) => c.courseNumber === courseNumber)?.learningStartsOn || "");
    }, () => { /* the page works without the countdown */ });
    return () => { shown = false; };
  }, [courseNumber]);

  useEffect(() => {
    if (!day) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [day]);

  const opens = day ? Date.parse(`${day}T00:00:00+05:30`) : 0;
  const left = Math.ceil((opens - now) / 1000);
  if (!(left > 0)) return null;
  const parts = [[Math.floor(left / 86400), "days"], [Math.floor(left / 3600) % 24, "hours"], [Math.floor(left / 60) % 60, "minutes"], [left % 60, "seconds"]];
  return (
    <div className="start-count">
      <p>{bought ? "" : "Enroll now. "}Learning starts on {new Date(opens).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" })}</p>
      <div role="timer">{parts.map(([n, unit]) => <span key={unit}><b>{String(n).padStart(2, "0")}</b>{unit}</span>)}</div>
    </div>
  );
}
