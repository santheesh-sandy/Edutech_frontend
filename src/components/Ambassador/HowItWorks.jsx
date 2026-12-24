// The three steps of being an ambassador; each one opens a small example of what happens there
import { useState } from "react";
import { Send, Share2, TrendingUp } from "lucide-react";
import Progress from "./Progress";

const LESSONS = 40;

function JoinDemo() {
  return (
    <>
      <p>Tell us your college and department. InGage reviews each request and emails you once it is approved.</p>
      <div className="amb-demo-card">
        <div className="amb-demo-row"><span>Your request<small>Sent from this page</small></span><span className="amb-pill is-learning">Under review</span></div>
        <div className="amb-demo-row"><span>Your code<small>Opens after approval</small></span><span className="amb-pill is-completed">Approved</span></div>
      </div>
    </>
  );
}

function ShareDemo({ type }) {
  return (
    <>
      <p>You get your own code and link. People join by opening the link, or by entering the code when they buy a course.</p>
      <div className="amb-demo-card">
        <div className="amb-demo-row"><span className="amb-code">{type === "faculty" ? "FA" : "SA"}-7KQ2MX</span><span className="amb-pill">Example</span></div>
        <div className="amb-demo-row"><span>Share it on WhatsApp, in class or on a poster.</span></div>
      </div>
    </>
  );
}

function FollowDemo() {
  const [lessons, setLessons] = useState(26);
  const percent = Math.round((lessons / LESSONS) * 100);
  return (
    <>
      <p>Your page lists everyone who joined, with their courses and progress. Move the slider to see it change.</p>
      <div className="amb-demo-card">
        <div className="amb-demo-row">
          <span><b>Example member</b><small>Python Programming</small></span>
          <Progress value={percent} label="Example progress" />
        </div>
        <label className="amb-range">
          {lessons} of {LESSONS} lessons finished
          <input type="range" min="0" max={LESSONS} value={lessons} onChange={(e) => setLessons(Number(e.target.value))} />
        </label>
      </div>
    </>
  );
}

const STEPS = [
  { label: "Join", Icon: Send, Demo: JoinDemo },
  { label: "Share", Icon: Share2, Demo: ShareDemo },
  { label: "Follow", Icon: TrendingUp, Demo: FollowDemo },
];

export default function HowItWorks({ type }) {
  const [at, setAt] = useState(0);
  const { Demo } = STEPS[at];
  const move = (e) => {
    const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!by) return;
    const next = (at + by + STEPS.length) % STEPS.length;
    setAt(next);
    e.currentTarget.children[next].focus();
  };
  return (
    <div>
      <div className="amb-steps" role="tablist" aria-label="How it works" onKeyDown={move}>
        {STEPS.map(({ label, Icon }, i) => (
          <button key={label} type="button" role="tab" id={`amb-step-${i}`} aria-selected={i === at} aria-controls="amb-demo" tabIndex={i === at ? 0 : -1} onClick={() => setAt(i)}>
            <Icon size={18} aria-hidden="true" />{label}
          </button>
        ))}
      </div>
      <div className="amb-demo" id="amb-demo" role="tabpanel" aria-labelledby={`amb-step-${at}`} key={at}><Demo type={type} /></div>
    </div>
  );
}
