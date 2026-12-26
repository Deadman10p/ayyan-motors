import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gavel, Trophy, Clock } from "lucide-react";
import { waLink, type Auction } from "../data";
import { useLiveAuctions, addApplication } from "../adminStore";
import { useApp } from "../context/AppContext";
import { messageOf } from "../api";

function AuctionCard({ a }: { a: Auction }) {
  const { fmtPrice } = useApp();

  return (
    <article className="car-card" style={{ cursor: "default" }}>
      <div style={{ position: "relative" }}>
        <img className="cover" src={a.image} alt={a.car} style={{ objectPosition: a.pos }} />
        <span className={a.status === "Open" ? "chip chip-accent" : "chip"} style={{ position: "absolute", top: 12, left: 12 }}>{a.status}</span>
      </div>
      <div className="body">
        <h3 style={{ fontSize: 21, margin: "0 0 4px" }}>{a.car}</h3>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 12px", display: "flex", gap: 6, alignItems: "center" }}>
          <Clock size={15} aria-hidden /> {a.ends} · {a.bids} bids
        </p>
        <p className="num" style={{ fontWeight: 800, fontSize: 19, margin: "0 0 14px" }}>
          Current bid {fmtPrice(a.currentBid)}
        </p>

        {a.status === "Open" ? (
          <div>
            <button type="button" onClick={()=>document.getElementById("register")?.scrollIntoView()} className="btn btn-accent" style={{ width: "100%", justifyContent: "center" }}>
              <Gavel size={16} aria-hidden /> Apply to bid
            </button>
            <p className="muted" style={{ fontSize: 13, margin: "8px 0 0" }}>
              Bidding opens after Ayyan Motors approves your application. Approved bidders are contacted with bid steps.
            </p>
          </div>
        ) : a.status === "Upcoming" ? (
          <button type="button" onClick={()=>document.getElementById("register")?.scrollIntoView()} className="btn btn-ghost" style={{ width: "100%", justifyContent: "center" }}>Register to bid when it opens</button>
        ) : (
          <p style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 600, margin: 0 }}>
            <Trophy size={18} aria-hidden /> Closed — final bid {fmtPrice(a.currentBid)}
          </p>
        )}
      </div>
    </article>
  );
}

export default function AuctionPage() {
  const { user, showToast } = useApp();
  const auctions = useLiveAuctions();
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", interest: "" });

  useEffect(() => {
    if (user) {
      setForm((current) => ({ ...current, name: user.name, email: user.email, phone: current.phone || user.phone || "" }));
    }
  }, [user]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await addApplication("auction", {
        applicant: form.name,
        email: form.email,
        phone: form.phone,
        detail: "Interested in: " + (form.interest || "Any auction"),
      });
      window.open(waLink("Auction application\nName: " + form.name + "\nEmail: " + form.email + "\nPhone: " + form.phone + "\nInterested in: " + (form.interest || "Any auction")), "_blank", "noopener");
      setSent(true);
      showToast("Auction application received.");
    } catch (err) {
      setError(messageOf(err, "Could not send the application. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="wrap page">
      <h1 className="page-title">Auctions</h1>
      <p className="muted" style={{ maxWidth: 600 }}>
        To bid you must first apply and be accepted. Winners are contacted on WhatsApp with collection details.
      </p>

      {auctions.length === 0 ? (
        <div className="panel empty" style={{ marginTop: 28 }}>
          <p>There are no auctions running right now. You can apply below to bid in future ones.</p>
        </div>
      ) : (
        <div className="grid-cars" style={{ marginTop: 28 }}>
          {auctions.map((a) => <AuctionCard key={a.id} a={a} />)}
        </div>
      )}

      <section id="register" className="panel" style={{ padding: 26, marginTop: 44 }} aria-labelledby="reg-h">
        <h2 id="reg-h" style={{ fontSize: 28, margin: "0 0 8px" }}>Apply to bid</h2>
        <p className="muted" style={{ maxWidth: 600 }}>Fill this form once. An admin reviews every application. Submitting opens WhatsApp with your details ready to send.</p>
        {sent ? (
          <div role="status">
            <p style={{ fontWeight: 600, color: "var(--accent)", margin: "0 0 8px" }}>
              Thank you, {form.name.split(" ")[0]}. Your application is saved. Press send in WhatsApp to complete it.
            </p>
            <p className="muted small" style={{ margin: 0 }}>
              {user ? <>Track this application on <Link to="/dashboard" className="link-accent">your dashboard</Link>.</> : <>Use the same email if you create an account, so the application shows on your dashboard.</>}
            </p>
          </div>
        ) : (
          <form onSubmit={submit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14, alignItems: "end" }}>
            {error ? <p className="form-error" role="alert" style={{ gridColumn: "1 / -1" }}>{error}</p> : null}
            <div>
              <label className="flabel" htmlFor="a-name">Full name</label>
              <input id="a-name" required className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="flabel" htmlFor="a-email">Email</label>
              <input id="a-email" required type="email" className="field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="flabel" htmlFor="a-phone">Phone / WhatsApp</label>
              <input id="a-phone" required className="field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="flabel" htmlFor="a-interest">Auction you are interested in</label>
              <select id="a-interest" className="field" value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })}>
                <option value="">Any open auction</option>
                {auctions.map((a) => <option key={a.id} value={a.car}>{a.car}</option>)}
              </select>
            </div>
            <div style={{ display: "flex", alignItems: "end" }}>
              <button type="submit" className="btn btn-accent" disabled={busy} style={{ width: "100%", justifyContent: "center" }}>{busy ? "Sending..." : "Submit application"}</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
