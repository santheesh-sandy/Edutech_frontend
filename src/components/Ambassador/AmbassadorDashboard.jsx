// The signed-in ambassador: the referral link to share, and the members who joined with their learning progress
import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Check, CheckCircle2, Copy, GraduationCap, RotateCw, Search, Share2, TrendingUp, Users } from "lucide-react";
import { ambassadorService } from "../../services";
import { referralLink, referralMessage } from "../../utils/referral";
import Progress from "./Progress";

const STATUS = { joined: "No course yet", learning: "Learning", completed: "Completed" };
const PAGE = 20;
const day = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "–");

export function ShareLink({ me }) {
  const code = me.referralCode, link = referralLink(code);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return undefined;
    const timer = setTimeout(() => setCopied(false), 2500);
    return () => clearTimeout(timer);
  }, [copied]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      window.getSelection()?.selectAllChildren(document.getElementById("amb-link")); // no clipboard access: the text is selected, ready to copy
    }
  };
  return (
    <section className="amb-card amb-share" aria-labelledby="amb-share-title">
      <div>
        <h2 id="amb-share-title">Your referral link</h2>
        <p>Anyone who creates a new account within 30 days of opening it is added to your members. Learners can also enter your code <b>{code}</b> when they buy a course.</p>
      </div>
      <div className="amb-share-row">
        <code id="amb-link">{link}</code>
        <button type="button" className="btn btn-secondary" onClick={copy}>
          {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
          <span aria-live="polite">{copied ? "Copied" : "Copy link"}</span>
        </button>
        <a className="btn btn-navy" href={`https://wa.me/?text=${encodeURIComponent(referralMessage(me))}`} target="_blank" rel="noopener noreferrer"><Share2 size={16} aria-hidden="true" /><span>Send on WhatsApp</span></a>
      </div>
    </section>
  );
}

export function Members() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [shown, setShown] = useState(PAGE);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      setData(await ambassadorService.members());
      setError("");
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  if (!data) {
    return (
      <section className="amb-card amb-empty">
        {error ? <><p role="alert">{error}</p><button type="button" className="btn btn-secondary" onClick={load} disabled={busy}>Try again</button></> : <p role="status">Loading your members…</p>}
      </section>
    );
  }
  const { totals, members } = data;
  const show = (next) => { setStatus(next); setShown(PAGE); }; // also a click on a number above the list
  const words = search.trim().toLowerCase();
  const found = members.filter((m) => (!status || m.status === status) && (!words || `${m.fullName} ${m.courses.map((c) => c.courseTitle).join(" ")}`.toLowerCase().includes(words)));
  const tiles = [
    [Users, totals.members, "Members joined", ""],
    [GraduationCap, totals.learning, "Learning now", "learning"],
    [CheckCircle2, totals.completed, "Completed", "completed"],
    [TrendingUp, `${totals.averageProgress}%`, "Average progress"],
  ];
  return (
    <>
      <ul className="amb-tiles">
        {tiles.map(([Icon, value, label, only]) => {
          const inside = <><Icon size={20} aria-hidden="true" /><span><strong>{value}</strong>{label}</span></>;
          return (
            <li key={label}>
              {only === undefined
                ? <div className="amb-card amb-tile">{inside}</div>
                : <button type="button" className="amb-card amb-tile" aria-pressed={status === only} onClick={() => show(only)}>{inside}</button>}
            </li>
          );
        })}
      </ul>
      <section className="amb-card amb-members" aria-labelledby="amb-members-title">
        <div className="amb-members-head">
          <h2 id="amb-members-title">Your members</h2>
          <div className="amb-tools">
            <label className="amb-search"><Search size={16} aria-hidden="true" /><input type="search" placeholder="Name or course" aria-label="Search members" value={search} onChange={(e) => { setSearch(e.target.value); setShown(PAGE); }} /></label>
            <select aria-label="Show members by status" value={status} onChange={(e) => show(e.target.value)}>
              <option value="">All members</option>
              {Object.entries(STATUS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <button type="button" className="btn btn-secondary amb-icon" onClick={load} disabled={busy} aria-label="Refresh the list"><RotateCw size={16} aria-hidden="true" className={busy ? "amb-spin" : ""} /></button>
          </div>
        </div>
        {error && <p className="amb-message is-error" role="alert"><AlertCircle size={17} aria-hidden="true" /><span>{error}</span></p>}
        {!found.length ? (
          <div className="amb-empty"><p>{members.length ? "No member matches." : "No one has joined with your link yet. Share it to add your first member."}</p></div>
        ) : (
          <table className="amb-table">
            <thead><tr><th>Member</th><th>Joined</th><th>Courses</th><th>Progress</th><th>Status</th></tr></thead>
            <tbody>
              {found.slice(0, shown).map((m) => (
                <tr key={m.memberId}>
                  <td data-label="Member"><b>{m.fullName}</b></td>
                  <td data-label="Joined">{day(m.joinedOn)}</td>
                  <td data-label="Courses">{m.courses.length ? <ul>{m.courses.map((c, i) => <li key={i}><span>{c.courseTitle}</span><em>{c.progressPercent}%</em></li>)}</ul> : "–"}</td>
                  <td data-label="Progress">{m.courses.length ? <Progress value={m.progressPercent} label={`Progress of ${m.fullName}`} /> : "–"}</td>
                  <td data-label="Status"><span className={`amb-pill is-${m.status}`}>{STATUS[m.status]}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {found.length > shown && <button type="button" className="btn btn-secondary amb-more" onClick={() => setShown(shown + PAGE)}>Show more ({found.length - shown} left)</button>}
      </section>
    </>
  );
}
