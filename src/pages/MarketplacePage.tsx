import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Store } from "lucide-react";
import Inventory from "../components/Inventory";
import { waLink } from "../data";
import { addApplication } from "../adminStore";
import { useApp } from "../context/AppContext";
import { messageOf } from "../api";

export default function MarketplacePage() {
  const { user, showToast } = useApp();
  const [applied, setApplied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", car: "" });

  useEffect(() => {
    if (user) {
      setForm((current) => ({ ...current, name: user.name, email: user.email, phone: current.phone || user.phone || "" }));
    }
  }, [user]);

  const submitSell = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await addApplication("seller", {
        applicant: form.name,
        email: form.email,
        phone: form.phone,
        detail: "Car: " + form.car,
      });
      window.open(waLink("Seller application\nName: " + form.name + "\nEmail: " + form.email + "\nPhone: " + form.phone + "\nCar: " + form.car), "_blank", "noopener");
      setApplied(true);
      showToast("Seller application received.");
    } catch (err) {
      setError(messageOf(err, "Could not send the application. Try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="wrap page shop">
      <Inventory market />
      <section className="panel shop-application" aria-labelledby="sell-h">
        <h2 id="sell-h" style={{ fontSize: 28, margin: "0 0 8px", display: "flex", gap: 10, alignItems: "center" }}>
          <Store size={26} aria-hidden /> Sell on Ayyan Motors
        </h2>
        <p className="muted" style={{ maxWidth: 620 }}>
          Register here to list a car as a private seller or affiliate. We review every application
          before approval. Submitting opens WhatsApp with your details ready to send.
        </p>
        {applied ? (
          <div role="status">
            <p style={{ fontWeight: 600, color: "var(--accent)", margin: "0 0 8px" }}>Your application is saved. Press send in WhatsApp to complete it.</p>
            <p className="muted small" style={{ margin: 0 }}>
              {user ? <>Track this application on <Link to="/dashboard" className="link-accent">your dashboard</Link>.</> : <>Use the same email if you create an account, so the application shows on your dashboard.</>}
            </p>
          </div>
        ) : (
          <form onSubmit={submitSell} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 14, alignItems: "end" }}>
            {error ? <p className="form-error" role="alert" style={{ gridColumn: "1 / -1" }}>{error}</p> : null}
            <div>
              <label className="flabel" htmlFor="s-name">Full name</label>
              <input id="s-name" required className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="flabel" htmlFor="s-email">Email</label>
              <input id="s-email" required type="email" className="field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="flabel" htmlFor="s-phone">Phone</label>
              <input id="s-phone" required className="field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="flabel" htmlFor="s-car">Car you want to list</label>
              <input id="s-car" required className="field" placeholder="Make, model, year" value={form.car} onChange={(e) => setForm({ ...form, car: e.target.value })} />
            </div>
            <div style={{ display: "flex", alignItems: "end" }}>
              <button type="submit" className="btn btn-accent" disabled={busy} style={{ width: "100%", justifyContent: "center" }}>{busy ? "Sending..." : "Apply to sell"}</button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
