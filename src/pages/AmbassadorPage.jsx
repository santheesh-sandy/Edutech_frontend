// /student-ambassador and /faculty-ambassador: one page, two kinds of account. Signed out: what an ambassador does, and the
// card to log in or join. Signed in: the referral link and the members (components/Ambassador).
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, BookOpen, Clock, LogOut, PauseCircle } from "lucide-react";
import BrandLogo from "../components/common/BrandLogo";
import AccountCard from "../components/Ambassador/AccountCard";
import HowItWorks from "../components/Ambassador/HowItWorks";
import { Members, ShareLink } from "../components/Ambassador/AmbassadorDashboard";
import { TYPES } from "../components/Ambassador/ambassadorTypes";
import { ambassadorService } from "../services";
import { signedIn } from "../utils/portalStart";
import { CONTACT_EMAIL } from "../config/site";
import "./AmbassadorPage.css";

// "#reset=…" from the email: read once and taken out of the address
function takeResetToken() {
  const token = (/^#reset=([\w-]+)$/.exec(window.location.hash) || [])[1] || "";
  if (token) window.history.replaceState(window.history.state, "", window.location.pathname);
  return token;
}

function Waiting({ status }) {
  const paused = status === "paused";
  const Icon = paused ? PauseCircle : Clock;
  return (
    <section className="amb-card amb-waiting">
      <Icon size={34} aria-hidden="true" />
      <h2>{paused ? "Your account is paused" : "Your request is with InGage"}</h2>
      <p>
        {paused ? "New members cannot join with your link for now. " : "We will email you when it is approved. Your referral link and member list open here then. "}
        Questions? Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
      </p>
    </section>
  );
}

export default function AmbassadorPage({ type, onNavigate }) {
  const text = TYPES[type];
  const [resetToken] = useState(takeResetToken);
  const [me, setMe] = useState(undefined); // undefined: asking the server, null: signed out
  const [error, setError] = useState("");

  const load = useCallback(() => {
    setError("");
    ambassadorService.me().then(setMe, (err) => setError(err.message));
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const logout = async () => {
    try {
      await ambassadorService.logout();
      setMe(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const mine = me && !resetToken && me.ambassadorType === type;
  const other = me && !resetToken && me.ambassadorType !== type;
  const welcome = me === null || !!resetToken;
  const learner = signedIn()?.role === "s";
  return (
    <main className="amb-page">
      <div className="amb-top">
        <div className="container amb-top-inner">
          <a href="/" aria-label="InGage EduTech home" onClick={(e) => { e.preventDefault(); onNavigate("/"); }}><BrandLogo size="small" /></a>
          <div className="amb-top-links">
            {learner && <button type="button" className="btn btn-secondary" onClick={() => onNavigate("/courses#learn")}><BookOpen size={16} aria-hidden="true" /><span>My courses</span></button>}
            {me && !resetToken && <button type="button" className="btn btn-secondary" onClick={logout}><LogOut size={16} aria-hidden="true" /><span>Log out</span></button>}
          </div>
        </div>
      </div>
      {welcome && (
        <section className="amb-welcome">
          <div className="container amb-welcome-inner">
            <div className="amb-intro">
              <p className="amb-kind">{text.title}</p>
              <h1>{text.headline}</h1>
              <p>{text.lead}</p>
            </div>
            <AccountCard key={type} type={type} resetToken={resetToken} onSignedIn={(a) => (resetToken ? window.location.reload() : setMe(a))} />
            <div className="amb-tour">
              <HowItWorks key={type} type={type} />
              <p className="amb-switch">{text.otherAsk} <a href={`/${text.other}-ambassador`} onClick={(e) => { e.preventDefault(); onNavigate(`/${text.other}-ambassador`); }}>Go to {TYPES[text.other].title}</a></p>
            </div>
          </div>
        </section>
      )}
      {!welcome && <header className="amb-hero">
        <div className="container amb-hero-inner">
          <h1>{mine ? `Hello, ${me.fullName}` : text.title}</h1>
          <p>{mine ? `${text.title}, ${me.college}` : text.lead}</p>
        </div>
      </header>}
      {(!welcome || error) && <div className="container amb-body">
        {error && <div className="amb-message is-error" role="alert"><AlertCircle size={17} aria-hidden="true" /><span>{error}</span>{me === undefined && <button type="button" className="amb-link" onClick={load}>Try again</button>}</div>}
        {me === undefined && !error && !resetToken && <p className="amb-loading" role="status">Loading…</p>}
        {other && (
          <section className="amb-card amb-waiting">
            <h2>You are logged in as a {TYPES[me.ambassadorType].title}</h2>
            <p>Open your own page, or log out to use a {text.title} account.</p>
            <button type="button" className="btn btn-navy" onClick={() => onNavigate(`/${me.ambassadorType}-ambassador`)}>Open my page</button>
          </section>
        )}
        {mine && me.status !== "active" && <Waiting status={me.status} />}
        {mine && me.status === "active" && <><ShareLink me={me} /><Members /></>}
      </div>}
    </main>
  );
}
