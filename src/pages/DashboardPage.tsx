import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Bell,
  Heart,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Settings,
  ShieldCheck,
  Store,
} from "lucide-react";
import CarCard from "../components/CarCard";
import { favourites } from "../store";
import { usePublishedVehicles, type Application, type Feedback } from "../adminStore";
import { useApp, type AuthUser } from "../context/AppContext";
import { usePreference } from "../preferences";
import { api, messageOf } from "../api";

type MyNotification = {
  id: string;
  title: string;
  message: string;
  channel: string;
  audience: string;
  status: string;
  createdAt: string;
  read: boolean;
};

type OverviewData = {
  user: AuthUser;
  applications: Application[];
  feedback: Omit<Feedback, "notes">[];
  notifications: MyNotification[];
};

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "applications", label: "Applications", icon: Store },
  { key: "feedback", label: "Feedback", icon: MessageSquare },
  { key: "notifications", label: "Notices", icon: Bell },
  { key: "saved", label: "Saved vehicles", icon: Heart },
  { key: "profile", label: "Profile & security", icon: Settings },
] as const;

type Tab = (typeof TABS)[number]["key"];
type Tone = "good" | "bad" | "wait" | "info" | "plain";

function nice(value: string): string {
  const text = value.replace(/-/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function appTone(status: Application["status"]): Tone {
  if (status === "approved") return "good";
  if (status === "rejected" || status === "suspended" || status === "withdrawn") return "bad";
  if (status === "submitted" || status === "under-review" || status === "more-info") return "wait";
  return "plain";
}

function feedbackTone(status: Feedback["status"]): Tone {
  if (status === "responded" || status === "resolved") return "good";
  if (status === "escalated") return "bad";
  if (status === "new" || status === "under-review") return "wait";
  return "plain";
}

function StatusPill({ label, tone = "plain" }: { label: string; tone?: Tone }) {
  return (
    <span className="status-pill" data-tone={tone === "plain" ? undefined : tone}>
      {label}
    </span>
  );
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

export default function DashboardPage() {
  const { user, authLoading, signOut, refreshUser, showToast } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = usePreference<Tab>("dashboard-tab","overview","sessionStorage",v=>TABS.some(t=>t.key===v));
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyNotice, setBusyNotice] = useState("");

  // Profile form
  const [profile, setProfile] = useState({ name: "", phone: "" });
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");
  const [profileErr, setProfileErr] = useState("");

  // Password form
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState("");
  const [pwErr, setPwErr] = useState("");

  const published = usePublishedVehicles();
  const savedIds = favourites.use();
  const savedCars = useMemo(
    () => published.filter((v) => savedIds.includes(v.id)),
    [published, savedIds]
  );

  const load = useCallback(async () => {
    if (!user) return;
    setError("");
    try {
      const res = await api<OverviewData>("/api/me/overview");
      setData(res);
      setProfile({ name: res.user.name, phone: res.user.phone || "" });
    } catch (err) {
      setError(messageOf(err, "Could not load your dashboard."));
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      setLoading(true);
      void load();
    }
  }, [user, load]);

  if (authLoading) {
    return (
      <main className="wrap page">
        <div className="account-loading">Checking your session...</div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login?next=/dashboard" replace />;
  }

  const applications = data?.applications ?? [];
  const feedback = data?.feedback ?? [];
  const notifications = data?.notifications ?? [];
  const unread = notifications.filter((n) => !n.read).length;

  const markRead = async (id: string) => {
    setBusyNotice(id);
    try {
      await api<{ ok: boolean }>("/api/me/notifications/" + encodeURIComponent(id) + "/read", { method: "POST" });
      setData((current) =>
        current
          ? { ...current, notifications: current.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)) }
          : current
      );
    } catch (err) {
      showToast(messageOf(err, "Could not update the notice."));
    } finally {
      setBusyNotice("");
    }
  };

  const markAllRead = async () => {
    setBusyNotice("all");
    try {
      await api<{ ok: boolean }>("/api/me/notifications/read-all", { method: "POST" });
      setData((current) =>
        current ? { ...current, notifications: current.notifications.map((n) => ({ ...n, read: true })) } : current
      );
      showToast("All notices marked as read.");
    } catch (err) {
      showToast(messageOf(err, "Could not update the notices."));
    } finally {
      setBusyNotice("");
    }
  };

  const handleSignOut = async () => {
    await signOut();
    showToast("Signed out.");
    navigate("/", { replace: true });
  };

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMsg("");
    setProfileErr("");
    if (profile.name.trim().length < 2) {
      setProfileErr("Enter your full name.");
      return;
    }
    setProfileBusy(true);
    try {
      await api<{ user: AuthUser }>("/api/auth/profile", {
        method: "PATCH",
        body: { name: profile.name.trim(), phone: profile.phone.trim() },
      });
      await refreshUser();
      setProfileMsg("Profile updated.");
      showToast("Profile updated.");
    } catch (err) {
      setProfileErr(messageOf(err, "Could not save your profile."));
    } finally {
      setProfileBusy(false);
    }
  };

  const changePassword = async (e: FormEvent) => {
    e.preventDefault();
    setPwMsg("");
    setPwErr("");
    if (!pw.current) {
      setPwErr("Enter your current password.");
      return;
    }
    if (pw.next.length < 8 || !/[A-Za-z]/.test(pw.next) || !/[0-9]/.test(pw.next)) {
      setPwErr("New password must be at least 8 characters and include a letter and a number.");
      return;
    }
    if (pw.next !== pw.confirm) {
      setPwErr("The two new passwords do not match.");
      return;
    }
    setPwBusy(true);
    try {
      await api<{ ok: boolean }>("/api/auth/password", {
        method: "PATCH",
        body: { currentPassword: pw.current, newPassword: pw.next },
      });
      setPw({ current: "", next: "", confirm: "" });
      setPwMsg("Password changed. Other devices were signed out.");
      showToast("Password changed.");
    } catch (err) {
      setPwErr(messageOf(err, "Could not change the password."));
    } finally {
      setPwBusy(false);
    }
  };

  const renderOverview = () => (
    <div>
      <h2>Overview</h2>
      <p className="account-section-lead">A short view of your applications, feedback and notices.</p>
      <div className="stat-grid">
        <div className="stat-card">
          <p className="stat-card__label">Applications</p>
          <p className="stat-card__value num">{applications.length}</p>
        </div>
        <div className="stat-card">
          <p className="stat-card__label">Feedback messages</p>
          <p className="stat-card__value num">{feedback.length}</p>
        </div>
        <div className="stat-card">
          <p className="stat-card__label">Unread notices</p>
          <p className="stat-card__value num">{unread}</p>
        </div>
        <div className="stat-card">
          <p className="stat-card__label">Saved vehicles</p>
          <p className="stat-card__value num">{savedCars.length}</p>
        </div>
      </div>

      <div className="form-grid-2" style={{ marginTop: 22 }}>
        <div>
          <h3 style={{ fontSize: 21, margin: "0 0 10px" }}>Latest application</h3>
          {applications.length ? (
            <div className="record-card">
              <div className="record-card__top">
                <h3 style={{ fontSize: 17 }}>{applications[0].kind === "seller" ? "Seller application" : "Auction application"}</h3>
                <StatusPill label={nice(applications[0].status)} tone={appTone(applications[0].status)} />
              </div>
              <p className="muted small" style={{ marginBottom: 6 }}>{applications[0].detail}</p>
              <p className="record-meta">Submitted {formatDate(applications[0].createdAt)}</p>
            </div>
          ) : (
            <div className="dashboard-empty">
              <p>You have not sent an application yet.</p>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                <Link to="/marketplace" className="btn btn-ghost" style={{ padding: "8px 14px", minHeight: 36 }}>Sell a car</Link>
                <Link to="/auctions" className="btn btn-ghost" style={{ padding: "8px 14px", minHeight: 36 }}>Apply to bid</Link>
              </div>
            </div>
          )}
        </div>
        <div>
          <h3 style={{ fontSize: 21, margin: "0 0 10px" }}>Latest feedback</h3>
          {feedback.length ? (
            <div className="record-card">
              <div className="record-card__top">
                <h3 style={{ fontSize: 17 }}>{feedback[0].subject}</h3>
                <StatusPill label={nice(feedback[0].status)} tone={feedbackTone(feedback[0].status)} />
              </div>
              <p className="muted small" style={{ marginBottom: 6 }}>{feedback[0].message}</p>
              <p className="record-meta">Sent {formatDate(feedback[0].createdAt)}</p>
            </div>
          ) : (
            <div className="dashboard-empty">
              <p>You have not sent feedback yet.</p>
              <Link to="/feedback" className="btn btn-ghost" style={{ padding: "8px 14px", minHeight: 36 }}>Send feedback</Link>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 22 }}>
        <Link to="/vehicles" className="btn btn-ghost">Browse vehicles <ArrowRight size={16} aria-hidden /></Link>
        <Link to="/feedback" className="btn btn-ghost">Send feedback</Link>
        <button type="button" className="btn btn-ghost" onClick={() => setTab("profile")}>Edit profile</button>
      </div>
    </div>
  );

  const renderApplications = () => (
    <div>
      <h2>Applications</h2>
      <p className="account-section-lead">
        Seller and auction applications linked to your account. Open an item to see the status, payment state and notes from our team.
      </p>
      {applications.length === 0 ? (
        <div className="dashboard-empty">
          <p>No applications yet. Apply to sell a car or to bid in an auction. Use the same name and email as your account.</p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", justifyContent: "center" }}>
            <Link to="/marketplace" className="btn btn-accent">Sell a car</Link>
            <Link to="/auctions" className="btn btn-ghost">Apply to bid</Link>
          </div>
        </div>
      ) : (
        <div className="record-list">
          {applications.map((a) => (
            <article key={a.id} className="record-card">
              <div className="record-card__top">
                <h3>{a.kind === "seller" ? "Seller application" : "Auction application"}</h3>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <StatusPill label={nice(a.status)} tone={appTone(a.status)} />
                  {a.kind === "auction" ? (
                    <StatusPill label={"Payment: " + (a.paymentStatus || "pending")} tone={a.paymentStatus === "confirmed" ? "good" : "wait"} />
                  ) : null}
                </div>
              </div>
              <p className="small" style={{ margin: "0 0 8px" }}>{a.detail}</p>
              <p className="record-meta">
                Reference {a.id} · Submitted {formatDate(a.createdAt)} · Contact {a.email} · {a.phone}
              </p>
              {a.notes.length ? (
                <div className="record-notes">
                  <p style={{ fontWeight: 700, margin: "0 0 6px" }}>Updates from Ayyan Motors</p>
                  {a.notes.map((n, i) => (
                    <p key={i}><strong>{formatDate(n.at)} · {n.by}:</strong> {n.text}</p>
                  ))}
                </div>
              ) : null}
            </article>
          ))}
        </div>
      )}
    </div>
  );

  const renderFeedback = () => (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 4 }}>
        <div>
          <h2>Feedback</h2>
          <p className="account-section-lead" style={{ marginBottom: 14 }}>
            Messages you sent to Ayyan Motors and the replies from our team.
          </p>
        </div>
        <Link to="/feedback" className="btn btn-accent" style={{ padding: "9px 14px", minHeight: 38 }}>Send feedback</Link>
      </div>
      {feedback.length === 0 ? (
        <div className="dashboard-empty">
          <p>You have not sent feedback yet. Tell us about a vehicle, a seller or our service.</p>
          <Link to="/feedback" className="btn btn-accent">Send feedback</Link>
        </div>
      ) : (
        <div className="record-list">
          {feedback.map((f) => (
            <article key={f.id} className="record-card">
              <div className="record-card__top">
                <h3>{f.subject}</h3>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <StatusPill label={nice(f.category)} tone="info" />
                  <StatusPill label={nice(f.status)} tone={feedbackTone(f.status)} />
                </div>
              </div>
              <p className="small" style={{ margin: "0 0 8px" }}>{f.message}</p>
              <p className="record-meta">
                Reference {f.id} · Sent {formatDate(f.createdAt)}
                {f.rating ? " · Rating " + f.rating + " of 5" : ""}
              </p>
              {f.response ? (
                <div className="reply-box">
                  <p className="reply-box__label">Reply from Ayyan Motors</p>
                  <p className="small" style={{ margin: 0 }}>{f.response}</p>
                </div>
              ) : (
                <p className="record-meta" style={{ marginTop: 8 }}>No reply yet. Our team will answer here.</p>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );

  const renderNotifications = () => (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap", marginBottom: 4 }}>
        <div>
          <h2>Notices</h2>
          <p className="account-section-lead" style={{ marginBottom: 14 }}>
            In-app messages for your account. Email and SMS messages need a delivery provider and do not appear here.
          </p>
        </div>
        {unread > 0 ? (
          <button type="button" className="btn btn-ghost" style={{ padding: "9px 14px", minHeight: 38 }} disabled={busyNotice === "all"} onClick={() => void markAllRead()}>
            {busyNotice === "all" ? "Saving..." : "Mark all as read"}
          </button>
        ) : null}
      </div>
      {notifications.length === 0 ? (
        <div className="dashboard-empty">
          <p>No notices yet. News about vehicles, auctions and your applications will appear here.</p>
        </div>
      ) : (
        <div className="record-list">
          {notifications.map((n) => (
            <article key={n.id} className="record-card notification-card" data-unread={!n.read}>
              <div className="record-card__top">
                <h3 style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {!n.read ? <span className="unread-dot" aria-label="Unread" /> : null}
                  {n.title}
                </h3>
                {!n.read ? (
                  <button type="button" className="btn btn-ghost" style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }} disabled={busyNotice === n.id} onClick={() => void markRead(n.id)}>
                    {busyNotice === n.id ? "Saving..." : "Mark as read"}
                  </button>
                ) : (
                  <span className="record-meta">Read</span>
                )}
              </div>
              <p className="small" style={{ margin: "0 0 8px" }}>{n.message}</p>
              <p className="record-meta">{formatDate(n.createdAt)} · {n.read ? "Read" : "Unread"}</p>
            </article>
          ))}
        </div>
      )}
    </div>
  );

  const renderSaved = () => (
    <div>
      <h2>Saved vehicles</h2>
      <p className="account-section-lead">
        Vehicles you saved on this device. Saved vehicles are kept in this browser.
      </p>
      {savedCars.length === 0 ? (
        <div className="dashboard-empty">
          <p>No saved vehicles yet. Press the heart on a vehicle to keep it here.</p>
          <Link to="/vehicles" className="btn btn-accent">Browse vehicles</Link>
        </div>
      ) : (
        <div className="grid-cars">
          {savedCars.map((car) => <CarCard key={car.id} car={car} />)}
        </div>
      )}
    </div>
  );

  const renderProfile = () => (
    <div>
      <h2>Profile & security</h2>
      <p className="account-section-lead">Keep your contact details current and change your password when you need to.</p>

      <form className="form-stack" style={{ maxWidth: 560 }} onSubmit={saveProfile}>
        <h3 style={{ fontSize: 20, margin: 0 }}>Your details</h3>
        {profileErr ? <p className="form-error" role="alert">{profileErr}</p> : null}
        {profileMsg ? <p className="form-success" role="status">{profileMsg}</p> : null}
        <div className="form-grid-2">
          <div>
            <label className="flabel" htmlFor="dp-name">Full name</label>
            <input id="dp-name" className="field" autoComplete="name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
          </div>
          <div>
            <label className="flabel" htmlFor="dp-phone">Phone / WhatsApp</label>
            <input id="dp-phone" className="field" autoComplete="tel" value={profile.phone} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} placeholder="+256..." />
          </div>
        </div>
        <div>
          <label className="flabel" htmlFor="dp-email">Email address</label>
          <input id="dp-email" className="field" value={user.email} readOnly aria-describedby="dp-email-note" style={{ opacity: .75 }} />
          <p id="dp-email-note" className="form-note" style={{ marginTop: 6 }}>Email is used to sign in and to link applications and feedback. Contact us if you need to change it.</p>
        </div>
        <p className="form-note">Member since {formatDate(user.createdAt)}</p>
        <button type="submit" className="btn btn-accent" style={{ alignSelf: "flex-start" }} disabled={profileBusy}>
          {profileBusy ? "Saving..." : "Save changes"}
        </button>
      </form>

      <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "30px 0" }} />

      <form className="form-stack" style={{ maxWidth: 560 }} onSubmit={changePassword}>
        <h3 style={{ fontSize: 20, margin: 0 }}>Change password</h3>
        {pwErr ? <p className="form-error" role="alert">{pwErr}</p> : null}
        {pwMsg ? <p className="form-success" role="status">{pwMsg}</p> : null}
        <div>
          <label className="flabel" htmlFor="pw-current">Current password</label>
          <input id="pw-current" className="field" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} required />
        </div>
        <div className="form-grid-2">
          <div>
            <label className="flabel" htmlFor="pw-next">New password</label>
            <input id="pw-next" className="field" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} placeholder="At least 8 characters" required />
          </div>
          <div>
            <label className="flabel" htmlFor="pw-confirm">Confirm new password</label>
            <input id="pw-confirm" className="field" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} required />
          </div>
        </div>
        <p className="form-note">Use 8 or more characters, with at least one letter and one number. Other devices will be signed out.</p>
        <button type="submit" className="btn btn-accent" style={{ alignSelf: "flex-start" }} disabled={pwBusy}>
          {pwBusy ? "Saving..." : "Change password"}
        </button>
      </form>
    </div>
  );

  const renderTab = () => {
    if (loading) return <div className="account-loading">Loading your dashboard...</div>;
    if (error) {
      return (
        <div className="dashboard-empty">
          <p role="alert">{error}</p>
          <button type="button" className="btn btn-ghost" onClick={() => { setError(""); setLoading(true); void load(); }}>Try again</button>
        </div>
      );
    }
    switch (tab) {
      case "overview": return renderOverview();
      case "applications": return renderApplications();
      case "feedback": return renderFeedback();
      case "notifications": return renderNotifications();
      case "saved": return renderSaved();
      case "profile": return renderProfile();
      default: return null;
    }
  };

  return (
    <main className="wrap page">
      <div className="account-hero">
        <div>
          <p className="auth-body__eyebrow">My account</p>
          <h1 className="page-title">Hello, {user.name.split(" ")[0]}.</h1>
          <p className="muted" style={{ margin: 0 }}>Track your applications, feedback and saved vehicles.</p>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          {user.role === "admin" ? (
            <Link to="/admin" className="btn btn-accent"><ShieldCheck size={17} aria-hidden /> Admin centre</Link>
          ) : null}
          <button type="button" className="btn btn-ghost" onClick={() => void handleSignOut()}><LogOut size={17} aria-hidden /> Sign out</button>
        </div>
      </div>

      <div className="account-layout">
        <nav className="account-nav panel" aria-label="Dashboard sections">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                aria-current={tab === t.key ? "true" : undefined}
              >
                <Icon size={17} aria-hidden /> {t.label}
                {t.key === "notifications" && unread > 0 ? <span className="account-nav__count">{unread}</span> : null}
              </button>
            );
          })}
        </nav>
        <section className="account-panel panel" aria-live="polite">
          {renderTab()}
        </section>
      </div>
    </main>
  );
}
