import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Mail, MapPin, MessageSquare, Phone, Send, Star } from "lucide-react";
import { useApp } from "../context/AppContext";
import { submitFeedback } from "../adminStore";
import { messageOf } from "../api";

const CATEGORIES = [
  { value: "website", label: "Website" },
  { value: "vehicle", label: "A vehicle" },
  { value: "service", label: "Our service" },
] as const;

export default function FeedbackPage() {
  const { user, showToast } = useApp();
  const [form, setForm] = useState({
    customer: "",
    email: "",
    category: "website" as "website" | "vehicle" | "service",
    subject: "",
    message: "",
    rating: 0,
  });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (user) setForm((f) => ({ ...f, customer: user.name, email: user.email }));
  }, [user]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!user && form.customer.trim().length < 2) {
      setError("Enter your name so we know who to reply to.");
      return;
    }
    if (!user && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError("Enter a valid email address.");
      return;
    }
    if (form.subject.trim().length < 3) {
      setError("Add a short subject.");
      return;
    }
    if (form.message.trim().length < 10) {
      setError("Tell us a little more. The message must be at least 10 characters.");
      return;
    }
    setBusy(true);
    try {
      const res = await submitFeedback({
        customer: user ? user.name : form.customer.trim(),
        email: user ? user.email : form.email.trim(),
        category: form.category,
        subject: form.subject.trim(),
        message: form.message.trim(),
        rating: form.rating > 0 ? form.rating : undefined,
      });
      setReference(res.id);
      setForm((f) => ({ ...f, subject: "", message: "", rating: 0 }));
      showToast("Feedback sent. Thank you.");
    } catch (err) {
      setError(messageOf(err, "Could not send feedback. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="wrap page">
      <h1 className="page-title">Feedback</h1>
      <p className="muted page-intro">
        Tell us about a vehicle, a seller, our website or our service. Our team reads every message.
        If you are signed in, the reply appears on your dashboard.
      </p>

      <div className="feedback-grid">
        <section className="panel" style={{ padding: "clamp(20px, 3vw, 30px)" }} aria-labelledby="feedback-form-h">
          <h2 id="feedback-form-h" style={{ fontSize: 26, margin: "0 0 6px" }}>Send a message</h2>
          <p className="muted" style={{ fontSize: 14, margin: "0 0 20px" }}>
            Fields marked by the form rules are needed so we can answer you.
          </p>

          {reference ? (
            <div className="form-stack">
              <p className="form-success" role="status">
                <Check size={16} aria-hidden style={{ verticalAlign: "-3px", marginRight: 4 }} />
                Thank you. Your feedback was received.
              </p>
              <p className="form-note">
                Reference: <strong>{reference}</strong>.{" "}
                {user ? (
                  <>You can follow the status and our reply on <Link to="/dashboard" className="link-accent">your dashboard</Link>.</>
                ) : (
                  <>Sign in with the same email to see our reply on your dashboard.</>
                )}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
                <button type="button" className="btn btn-accent" onClick={() => setReference("")}>Send another message</button>
                {user ? <Link to="/dashboard" className="btn btn-ghost">Open dashboard</Link> : <Link to="/signup" className="btn btn-ghost">Create an account</Link>}
              </div>
            </div>
          ) : (
            <form className="form-stack" onSubmit={submit}>
              {error ? <p className="form-error" role="alert">{error}</p> : null}

              {user ? (
                <p className="form-note" style={{ padding: "10px 12px", borderRadius: 10, background: "var(--paper)", border: "1px solid var(--line)" }}>
                  Sending as <strong>{user.name}</strong> ({user.email}). The reply will show in your dashboard.
                </p>
              ) : (
                <div className="form-grid-2">
                  <div>
                    <label className="flabel" htmlFor="fb-name">Your name</label>
                    <input id="fb-name" className="field" autoComplete="name" value={form.customer} onChange={(e) => setForm({ ...form, customer: e.target.value })} placeholder="Full name" required />
                  </div>
                  <div>
                    <label className="flabel" htmlFor="fb-email">Email address</label>
                    <input id="fb-email" className="field" type="email" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com" required />
                  </div>
                </div>
              )}

              <div className="form-grid-2">
                <div>
                  <label className="flabel" htmlFor="fb-category">What is it about?</label>
                  <select id="fb-category" className="field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as typeof form.category })}>
                    {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="flabel" htmlFor="fb-subject">Subject</label>
                  <input id="fb-subject" className="field" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Short summary" maxLength={180} required />
                </div>
              </div>

              <div>
                <label className="flabel" htmlFor="fb-message">Your message</label>
                <textarea id="fb-message" className="field" rows={6} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} placeholder="Tell us what happened or what you need." maxLength={4000} required />
              </div>

              <div>
                <span className="flabel" id="fb-rating-label">Rate your experience <span className="muted">(optional)</span></span>
                <div className="star-row" role="group" aria-labelledby="fb-rating-label">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      className="star-btn"
                      aria-pressed={form.rating >= n}
                      aria-label={n + (n === 1 ? " star" : " stars")}
                      onClick={() => setForm({ ...form, rating: form.rating === n ? 0 : n })}
                    >
                      <Star size={18} aria-hidden fill={form.rating >= n ? "currentColor" : "none"} />
                    </button>
                  ))}
                  {form.rating > 0 ? <span className="muted" style={{ fontSize: 13, marginLeft: 4 }}>{form.rating} of 5</span> : null}
                </div>
              </div>

              <button type="submit" className="btn btn-accent" disabled={busy} style={{ alignSelf: "flex-start" }}>
                {busy ? "Sending..." : "Send feedback"} {busy ? null : <Send size={16} aria-hidden />}
              </button>
            </form>
          )}
        </section>

        <aside className="feedback-aside" aria-label="Other ways to reach us">
          <div className="panel">
            <p style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, margin: "0 0 12px" }}>
              <MessageSquare size={18} aria-hidden /> Talk to us directly
            </p>
            <p className="muted small" style={{ display: "flex", gap: 8, margin: "0 0 10px" }}>
              <Phone size={16} aria-hidden style={{ flexShrink: 0, marginTop: 2 }} />
              <span><a href="tel:+256758659633">+256 758 659 633</a><br /><a href="tel:+256787551514">+256 787 551 514</a></span>
            </p>
            <p className="muted small" style={{ display: "flex", gap: 8, margin: "0 0 10px" }}>
              <Mail size={16} aria-hidden style={{ flexShrink: 0, marginTop: 2 }} />
              <a href="mailto:info@ayanmotors.com">info@ayanmotors.com</a>
            </p>
            <p className="muted small" style={{ display: "flex", gap: 8, margin: 0 }}>
              <MapPin size={16} aria-hidden style={{ flexShrink: 0, marginTop: 2 }} />
              Rubaga Road, Access Building, Rm 302, Kampala
            </p>
          </div>

          {!user ? (
            <div className="panel">
              <h2 style={{ fontSize: 21, margin: "0 0 6px" }}>Track your feedback</h2>
              <p className="muted small" style={{ margin: "0 0 14px" }}>
                Create an account with the same email. You can then see our reply and the status of every message.
              </p>
              <Link to="/signup" className="btn btn-ghost btn-block">Create an account <ArrowRight size={16} aria-hidden /></Link>
            </div>
          ) : null}

          <div className="panel">
            <h2 style={{ fontSize: 21, margin: "0 0 6px" }}>How we handle feedback</h2>
            <p className="muted small" style={{ margin: "0 0 10px" }}>
              New messages are reviewed by our team. You can see when a message is under review, answered or resolved.
            </p>
            <Link to="/terms" className="link-accent small">Read our Terms and Conditions</Link>
          </div>
        </aside>
      </div>
    </main>
  );
}
