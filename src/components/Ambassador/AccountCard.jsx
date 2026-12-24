// The ambassador account card: log in, join (first the login, then who you are) and a new password. Google, or the learner
// login of this browser, can stand for the email and password in both.
import { useEffect, useState } from "react";
import { AlertCircle, Check, CheckCircle2, Circle, Eye, EyeOff, GraduationCap } from "lucide-react";
import { ambassadorService } from "../../services";
import { isValidEmail } from "../../utils/formSubmit";
import { googleAccessToken, prepareGoogle } from "../../utils/googleSignIn";
import { signedIn } from "../../utils/portalStart";
import { TYPES } from "./ambassadorTypes";

const RULES = [
  ["8 characters", (p) => p.length >= 8 && p.length <= 72],
  ["A letter", (p) => /[A-Za-z]/.test(p)],
  ["A number", (p) => /\d/.test(p)],
];
const VIEWS = {
  login: { heading: "Welcome back", button: "Log in" },
  join: { heading: "Become an ambassador", button: "Next" },
  about: { heading: "Tell us about you", button: "Send request" },
  forgot: { heading: "Reset your password", button: "Email me a link" },
  reset: { heading: "Choose a new password", button: "Save password" },
};

function checkForm(view, form, type) {
  if (view === "about") {
    if ((form.fullName || "").trim().length < 2) return "Please enter your full name.";
    if (!/^(\+?91|0)?[6-9]\d{9}$/.test((form.phone || "").replace(/[\s-]/g, ""))) return "Please enter a 10-digit mobile number.";
    if ((form.college || "").trim().length < 2) return "Please enter your college.";
    if ((form.department || "").trim().length < 2) return `Please enter your ${TYPES[type].department.toLowerCase()}.`;
    return "";
  }
  if (view !== "reset" && !isValidEmail(form.email)) return "Please enter a valid email address.";
  if (view === "login" && !form.password) return "Please enter your password.";
  if ((view === "join" || view === "reset") && !RULES.every(([, ok]) => ok(form.password || ""))) return "Please choose a password with at least 8 characters, a letter and a number.";
  return "";
}

function Field({ label, name, form, setForm, ...input }) {
  return (
    <div className="amb-field">
      <label htmlFor={`amb-${name}`}>{label}</label>
      <input id={`amb-${name}`} name={name} value={form[name] || ""} onChange={(e) => setForm({ ...form, [name]: e.target.value })} required {...input} />
    </div>
  );
}

function PasswordField({ isNew, form, setForm }) {
  const [shown, setShown] = useState(false);
  const value = form.password || "";
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="amb-field">
      <label htmlFor="amb-password">Password</label>
      <div className="amb-secret">
        <input id="amb-password" name="password" type={shown ? "text" : "password"} autoComplete={isNew ? "new-password" : "current-password"} maxLength={72} value={value}
          onChange={(e) => setForm({ ...form, password: e.target.value })} aria-describedby={isNew ? "amb-rules" : undefined} required />
        <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"}><Icon size={18} aria-hidden="true" /></button>
      </div>
      {isNew && (
        <ul className="amb-rules" id="amb-rules">
          {RULES.map(([text, ok]) => {
            const met = ok(value), Mark = met ? Check : Circle;
            return <li key={text} className={met ? "is-met" : ""}><Mark size={13} aria-hidden="true" />{text}</li>;
          })}
        </ul>
      )}
    </div>
  );
}

const GoogleMark = () => (
  <svg width="19" height="19" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

export default function AccountCard({ type, resetToken, onSignedIn }) {
  const [view, setView] = useState(resetToken ? "reset" : "login");
  const [form, setForm] = useState({}); // with joinToken: known from Google or the learner login, no password needed
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [clientId, setClientId] = useState(null); // no Google button until its script is ready
  const [learner] = useState(() => { const u = signedIn(); return u?.role === "s" ? u : null; }); // logged in to the student dashboard

  useEffect(() => {
    let here = true;
    prepareGoogle().then((id) => here && setClientId(id));
    return () => { here = false; };
  }, []);

  const open = (next, message = "", values = ({ email }) => ({ email })) => {
    setView(next);
    setError("");
    setNotice(message);
    setForm(values);
  };
  const run = async (work) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (await work()) return; // signed in: this card is gone
    } catch (err) {
      if (err.code === "join_expired") open("join");
      if (err.code === "already_registered") open("login");
      setError(err.message);
    }
    setBusy(false);
  };

  const withGoogle = () => run(async () => {
    const accessToken = await googleAccessToken(clientId);
    return accessToken ? enter(await ambassadorService.google({ accessToken, ambassadorType: type })) : false;
  });
  const withLearner = () => run(async () => enter(await ambassadorService.learner(type)));
  // logged in, or no ambassador account yet: the form opens with what is known
  const enter = (answer) => {
    if (answer.join) {
      open("about", "", () => answer.join);
      return false;
    }
    onSignedIn(answer);
    return true;
  };

  const submit = (e) => {
    e.preventDefault();
    if (busy) return;
    const problem = checkForm(view, form, type);
    setNotice("");
    setError(problem);
    if (problem) return;
    if (view === "join") {
      open("about", "", (f) => f);
      return;
    }
    run(async () => {
      if (view === "login" || view === "about") {
        onSignedIn(await ambassadorService[view === "login" ? "login" : "join"]({ ...form, ambassadorType: type }));
        return true;
      }
      if (view === "forgot") {
        await ambassadorService.forgotPassword(form.email);
        open("login", "If this email has an ambassador account, we have sent it a link. Please check your inbox and spam folder.");
      } else {
        await ambassadorService.resetPassword(resetToken, form.password);
        open("login", "Your new password is saved. Please log in.");
      }
      return false;
    });
  };

  const field = { form, setForm };
  const joining = view === "join" || view === "about";
  const start = view === "login" || view === "join";
  return (
    <section className="amb-card amb-account" aria-labelledby="amb-account-title">
      {(start || view === "about") && (
        <div className="amb-tabs">
          <button type="button" aria-pressed={view === "login"} onClick={() => open("login")}>Log in</button>
          <button type="button" aria-pressed={joining} onClick={() => joining || open("join")}>Join</button>
        </div>
      )}
      <h2 id="amb-account-title">{VIEWS[view].heading}</h2>
      {joining && <div className="amb-stage" style={{ "--done": view === "join" ? "50%" : "100%" }}><i /><span>Step {view === "join" ? 1 : 2} of 2</span></div>}
      {start && (clientId || learner) && (
        <>
          {learner && <button type="button" className="amb-google" onClick={withLearner} disabled={busy}><GraduationCap size={20} aria-hidden="true" /><span>Continue as {learner.name || learner.email}</span></button>}
          {clientId && <button type="button" className="amb-google" onClick={withGoogle} disabled={busy}><GoogleMark />Continue with Google</button>}
          <div className="amb-or">or use your email</div>
        </>
      )}
      <form onSubmit={submit} noValidate>
        {view === "about" ? (
          <>
            <div className="amb-who"><span>{form.joinToken ? "Your account" : "Your login"}: {form.email}</span><button type="button" className="amb-link" onClick={() => open("join")}>Change</button></div>
            <Field label="Full name" name="fullName" autoComplete="name" maxLength={120} {...field} />
            <Field label="Mobile number" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={16} {...field} />
            <Field label="College" name="college" autoComplete="organization" maxLength={200} {...field} />
            <Field label={TYPES[type].department} name="department" placeholder={TYPES[type].departmentHint} maxLength={160} {...field} />
          </>
        ) : (
          <>
            {view !== "reset" && <Field label="Email" name="email" type="email" autoComplete="username" maxLength={254} {...field} />}
            {view !== "forgot" && <PasswordField key={view} isNew={view !== "login"} {...field} />}
          </>
        )}
        {error && <p className="amb-message is-error" role="alert"><AlertCircle size={17} aria-hidden="true" /><span>{error}</span></p>}
        {notice && <p className="amb-message is-ok" role="status"><CheckCircle2 size={17} aria-hidden="true" /><span>{notice}</span></p>}
        <button type="submit" className="btn btn-navy amb-submit" disabled={busy}>{busy ? "Please wait…" : VIEWS[view].button}</button>
      </form>
      {view === "login" && <button type="button" className="amb-link" onClick={() => open("forgot")}>Forgot password?</button>}
      {(view === "forgot" || view === "reset") && <button type="button" className="amb-link" onClick={() => open("login")}>Back to log in</button>}
      {view === "about" && <p className="amb-small">InGage reviews each request. Your referral link opens after approval. By sending it you accept our <a href="/privacy-policy#ambassador-program" target="_blank" rel="noopener noreferrer">Privacy Policy</a>.</p>}
    </section>
  );
}
