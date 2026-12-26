import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { SlidersHorizontal, Store } from "lucide-react";
import CarCard from "../components/CarCard";
import { marketCars, waLink } from "../data";
import { addApplication } from "../adminStore";
import { useApp } from "../context/AppContext";
import { messageOf } from "../api";

export default function MarketplacePage() {
  const { user, showToast, dark } = useApp();
  const [type, setType] = useState("All");
  const [seller, setSeller] = useState("All");
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({ name: "", email: "", phone: "", car: "" });

  useEffect(() => {
    if (user) {
      setForm((current) => ({ ...current, name: user.name, email: user.email, phone: current.phone || user.phone || "" }));
    }
  }, [user]);

  const types = ["All", ...Array.from(new Set(marketCars.map((c) => c.type)))];
  const sellers = ["All", ...Array.from(new Set(marketCars.map((c) => c.sellerType)))];

  const list = marketCars.filter((c) =>
    (type === "All" || c.type === type) &&
    (seller === "All" || c.sellerType === seller) &&
    (query.trim() === "" || (c.name + " " + c.seller).toLowerCase().includes(query.toLowerCase()))
  );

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
    <div className="wrap page">
      <section className="motor-banner">
        <img src={dark ? "/cars-hero/mercedes-night.jpg" : "/cars-hero/mercedes-day.jpg"} alt="" />
        <div><p className="motor-label">Private and affiliate sales</p>
          <h1 className="page-title">Marketplace</h1>
          <p>Explore listings from independent sellers or submit your car for review.</p>
          <button className="btn btn-accent" onClick={()=>document.getElementById("sell-h")?.scrollIntoView()}>List your vehicle</button>
        </div>
      </section>

      {marketCars.length === 0 ? (
        <div className="panel empty" style={{ marginTop: 28 }}>
          <p>There are no seller listings yet. Ayyan Motors stock is on the vehicles page.</p>
          <Link to="/vehicles" className="btn btn-accent">See our vehicles</Link>
        </div>
      ) : (
      <div className="layout-split" style={{ marginTop: 28 }}>
        <aside className="panel filters" aria-label="Filters">
          <p style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, margin: "0 0 16px" }}>
            <SlidersHorizontal size={18} aria-hidden /> Filters
          </p>
          <div className="stack">
            <div>
              <label className="flabel" htmlFor="m-query">Search</label>
              <input id="m-query" className="field" placeholder="Car or seller" value={query} onChange={(e) => setQuery(e.target.value)} />
            </div>
            <div>
              <label className="flabel" htmlFor="m-type">Body type</label>
              <select id="m-type" className="field" value={type} onChange={(e) => setType(e.target.value)}>
                {types.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="flabel" htmlFor="m-seller">Seller type</label>
              <select id="m-seller" className="field" value={seller} onChange={(e) => setSeller(e.target.value)}>
                {sellers.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
          </div>
        </aside>

        <div>
          <p className="muted" style={{ margin: "0 0 16px", fontSize: 14 }}>{list.length} cars for sale by sellers</p>
          <div className="grid-cars">
            {list.map((car) => <CarCard key={car.id} car={car} />)}
          </div>
          {list.length === 0 ? <p className="muted">No listings match. Try a different search.</p> : null}
        </div>
      </div>
      )}

      <section className="panel" style={{ padding: 26, marginTop: 44 }} aria-labelledby="sell-h">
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
    </div>
  );
}
