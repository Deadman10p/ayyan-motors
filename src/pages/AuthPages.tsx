import { useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Eye, EyeOff, Mail, ShieldCheck } from "lucide-react";
import { useApp } from "../context/AppContext";
import { api, messageOf } from "../api";
import dayLot from "../assets/lot-day.jpg";
import nightLot from "../assets/lot-night.jpg";

/* Only allow local paths as the post-login destination. */
export function safeNext(value: string | null): string {
  if (!value) return "";
  if (!value.startsWith("/") || value.startsWith("//")) return "";
  return value;
}

function AuthShell({
  eyebrow,
  title,
  lead,
  asideTitle,
  asideText,
  children,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  asideTitle: string;
  asideText: string;
  children: ReactNode;
}) {
  const { dark } = useApp();
  return (
    <main className="wrap page">
      <div className="auth-grid">
        <aside
          className="auth-aside"
          style={{ backgroundImage: "url(" + (dark ? nightLot : dayLot) + ")" }}
          aria-label="Ayyan Motors"
        >
          <span className="auth-aside__mark">
            <img src="/logo.svg" alt="" height={32} width={32} /> AYYAN MOTORS
          </span>
          <h2>{asideTitle}</h2>
          <p>{asideText}</p>
          <ul className="auth-aside__list">
            <li><Check size={16} aria-hidden /> Track your seller and auction applications.</li>
            <li><Check size={16} aria-hidden /> See replies to your feedback in one place.</li>
            <li><Check size={16} aria-hidden /> Keep your saved vehicles and details ready.</li>
          </ul>
        </aside>
        <section className="auth-body">
          <p className="auth-body__eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p className="auth-body__lead">{lead}</p>
          {children}
        </section>
      </div>
    </main>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  placeholder?: string;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="flabel" htmlFor={id}>{label}</label>
      <div style={{ position: "relative" }}>
        <input
          id={id}
          className="field"
          style={{ paddingRight: 46 }}
          type={show ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          required
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Hide password" : "Show password"}
          style={{ position: "absolute", right: 6, top: "50%", transform: "translateY(-50%)", width: 34, height: 34, display: "grid", placeItems: "center", border: 0, borderRadius: 8, background: "transparent", cursor: "pointer", color: "var(--ink2)" }}
        >
          {show ? <EyeOff size={17} aria-hidden /> : <Eye size={17} aria-hidden />}
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sign in                                                             */
/* ------------------------------------------------------------------ */

export function LoginPage() {
  const { signIn, user, authLoading, showToast } = useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get("next"));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!authLoading && user) {
    const dest = next || (user.role === "admin" ? "/admin" : "/dashboard");
    return <Navigate to={dest} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const signedIn = await signIn(email.trim(), password);
      showToast("Signed in. Welcome back, " + signedIn.name.split(" ")[0] + ".");
      const dest = next || (signedIn.role === "admin" ? "/admin" : "/dashboard");
      navigate(dest, { replace: true });
    } catch (err) {
      setError(messageOf(err, "Sign in failed. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const signupLink = next ? "/signup?next=" + encodeURIComponent(next) : "/signup";

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Sign in"
      lead="Sign in to follow your applications, read replies from our team and manage your details."
      asideTitle="Your Ayyan Motors account, in one place."
      asideText="Applications, feedback replies and saved vehicles stay together on your dashboard."
    >
      <form className="form-stack" onSubmit={submit} noValidate={false}>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div>
          <label className="flabel" htmlFor="login-email">Email address</label>
          <input
            id="login-email"
            className="field"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>
        <PasswordField id="login-password" label="Password" value={password} onChange={setPassword} autoComplete="current-password" />
        <div className="inline-links">
          <Link to="/forgot-password" className="link-accent">Forgot your password?</Link>
        </div>
        <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
          {busy ? "Signing in..." : "Sign in"} {busy ? null : <ArrowRight size={17} aria-hidden />}
        </button>
        <p className="form-note" style={{ textAlign: "center" }}>
          New to Ayyan Motors? <Link to={signupLink} className="link-accent">Create an account</Link>
        </p>
      </form>

      {import.meta.env.DEV ? (
        <div className="auth-dev">
          <strong>Development administrator</strong>
          <br />
          Email: <code>admin@ayanmotors.com</code> · Password: <code>Admin@1234</code>
          <br />
          Use this account to open <code>/admin</code>. Change it before any real deployment.
        </div>
      ) : null}
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Create account                                                      */
/* ------------------------------------------------------------------ */

export function SignupPage() {
  const { signUp, user, authLoading, showToast } = useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = safeNext(params.get("next"));
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (!authLoading && user) {
    return <Navigate to={next || (user.role === "admin" ? "/admin" : "/dashboard")} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (form.name.trim().length < 2) {
      setError("Enter your full name.");
      return;
    }
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      setError("Password must be at least 8 characters and include a letter and a number.");
      return;
    }
    if (form.password !== form.confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const created = await signUp({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
      });
      showToast("Account created. Welcome, " + created.name.split(" ")[0] + ".");
      navigate(next || "/dashboard", { replace: true });
    } catch (err) {
      setError(messageOf(err, "Could not create the account. Try again."));
    } finally {
      setBusy(false);
    }
  };

  const loginLink = next ? "/login?next=" + encodeURIComponent(next) : "/login";

  return (
    <AuthShell
      eyebrow="Join Ayyan Motors"
      title="Create account"
      lead="Create a free account to track applications, feedback and the vehicles you save."
      asideTitle="Buy, sell and bid with a clear record."
      asideText="One account keeps your requests and our replies together."
    >
      <form className="form-stack" onSubmit={submit}>
        {error ? <p className="form-error" role="alert">{error}</p> : null}
        <div className="form-grid-2">
          <div>
            <label className="flabel" htmlFor="su-name">Full name</label>
            <input id="su-name" className="field" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your full name" required />
          </div>
          <div>
            <label className="flabel" htmlFor="su-phone">Phone / WhatsApp <span className="muted">(optional)</span></label>
            <input id="su-phone" className="field" autoComplete="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+256..." />
          </div>
        </div>
        <div>
          <label className="flabel" htmlFor="su-email">Email address</label>
          <input id="su-email" className="field" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required />
        </div>
        <div className="form-grid-2">
          <PasswordField id="su-password" label="Password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} autoComplete="new-password" placeholder="At least 8 characters" />
          <PasswordField id="su-confirm" label="Confirm password" value={form.confirm} onChange={(v) => setForm({ ...form, confirm: v })} autoComplete="new-password" placeholder="Repeat the password" />
        </div>
        <p className="form-note">Use 8 or more characters, with at least one letter and one number.</p>
        <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
          {busy ? "Creating account..." : "Create account"} {busy ? null : <ArrowRight size={17} aria-hidden />}
        </button>
        <p className="form-note">
          By creating an account you agree to our <Link to="/terms" className="link-accent">Terms and Conditions</Link>.
        </p>
        <p className="form-note" style={{ textAlign: "center" }}>
          Already have an account? <Link to={loginLink} className="link-accent">Sign in</Link>
        </p>
      </form>
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Forgot password                                                     */
/* ------------------------------------------------------------------ */

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ message: string; devResetUrl?: string } | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const data = await api<{ message: string; devResetUrl?: string }>("/api/auth/forgot-password", {
        method: "POST",
        body: { email: email.trim() },
      });
      setResult(data);
    } catch (err) {
      setError(messageOf(err, "Could not start the password reset. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account help"
      title="Forgot password"
      lead="Enter the email on your account. We will create a link you can use to choose a new password."
      asideTitle="Locked out? You can get back in."
      asideText="Reset links are single-use and expire after 30 minutes."
    >
      {result ? (
        <div className="form-stack">
          <p className="form-success" role="status">{result.message}</p>
          {result.devResetUrl ? (
            <div className="auth-dev">
              <strong>Development mode</strong>
              <br />
              Email delivery is not connected. Use this link now; it expires in 30 minutes.
              <Link to={result.devResetUrl} className="auth-reset-link">
                Open password reset link <ArrowRight size={15} aria-hidden style={{ verticalAlign: "-2px" }} />
              </Link>
            </div>
          ) : (
            <p className="form-note">
              Email delivery is not connected in this build. If the address is registered, an administrator can help you reset the password.
            </p>
          )}
          <Link to="/login" className="btn btn-ghost btn-block">Back to sign in</Link>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => { setResult(null); setEmail(""); }}>
            Use a different email
          </button>
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <div>
            <label className="flabel" htmlFor="fp-email">Email address</label>
            <input id="fp-email" className="field" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required />
          </div>
          <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
            {busy ? "Creating reset link..." : "Send reset link"} {busy ? null : <Mail size={17} aria-hidden />}
          </button>
          <p className="form-note" style={{ textAlign: "center" }}>
            Remembered it? <Link to="/login" className="link-accent">Back to sign in</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}

/* ------------------------------------------------------------------ */
/* Reset password                                                      */
/* ------------------------------------------------------------------ */

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const { showToast } = useApp();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
      setError("Password must be at least 8 characters and include a letter and a number.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await api<{ ok: boolean }>("/api/auth/reset-password", {
        method: "POST",
        body: { token, password },
      });
      setDone(true);
      showToast("Password changed. You can sign in now.");
    } catch (err) {
      setError(messageOf(err, "Could not reset the password. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account help"
      title="Choose a new password"
      lead="Use a password you do not use on other sites. Other devices will be signed out after the change."
      asideTitle="A fresh password, then back to business."
      asideText="Your account details and history stay the same."
    >
      {!token ? (
        <div className="form-stack">
          <p className="form-error" role="alert">This reset link has no token. Open the full link from your reset request.</p>
          <Link to="/forgot-password" className="btn btn-accent btn-block">Request a new link</Link>
          <Link to="/login" className="btn btn-ghost btn-block">Back to sign in</Link>
        </div>
      ) : done ? (
        <div className="form-stack">
          <p className="form-success" role="status">
            <Check size={16} aria-hidden style={{ verticalAlign: "-3px", marginRight: 4 }} />
            Your password has been changed. You can sign in with it now.
          </p>
          <Link to="/login" className="btn btn-accent btn-block">Go to sign in <ArrowRight size={17} aria-hidden /></Link>
        </div>
      ) : (
        <form className="form-stack" onSubmit={submit}>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
          <PasswordField id="rp-password" label="New password" value={password} onChange={setPassword} autoComplete="new-password" placeholder="At least 8 characters" />
          <PasswordField id="rp-confirm" label="Confirm new password" value={confirm} onChange={setConfirm} autoComplete="new-password" placeholder="Repeat the new password" />
          <p className="form-note">Use 8 or more characters, with at least one letter and one number.</p>
          <button type="submit" className="btn btn-accent btn-block" disabled={busy}>
            {busy ? "Saving..." : "Change password"} {busy ? null : <ShieldCheck size={17} aria-hidden />}
          </button>
          <p className="form-note" style={{ textAlign: "center" }}>
            <Link to="/login" className="link-accent">Back to sign in</Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
