import { useState } from "react";
import { Link } from "react-router-dom";
import { SlidersHorizontal, Store } from "lucide-react";
import CarCard from "../components/CarCard";
import { marketCars } from "../data";
import { useApp } from "../context/AppContext";

export default function MarketplacePage() {
  const { showToast } = useApp();
  const [type, setType] = useState("All");
  const [seller, setSeller] = useState("All");
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", car: "" });

  const types = ["All", ...Array.from(new Set(marketCars.map((c) => c.type)))];
  const sellers = ["All", ...Array.from(new Set(marketCars.map((c) => c.sellerType)))];

  const list = marketCars.filter((c) =>
    (type === "All" || c.type === type) &&
    (seller === "All" || c.sellerType === seller) &&
    (query.trim() === "" || (c.name + " " + c.seller).toLowerCase().includes(query.toLowerCase()))
  );

  const submitSell = (e: React.FormEvent) => {
    e.preventDefault();
    setApplied(true);
    showToast("Application sent. Our team will review it and reply by email.");
  };

  return (
    <div className="wrap" style={{ padding: "110px 20px 70px" }}>
      <h1 style={{ fontSize: "clamp(34px,5vw,54px)", margin: "0 0 8px" }}>Marketplace</h1>
      <p className="muted" style={{ maxWidth: 580 }}>
        Cars listed by private sellers and approved affiliates. Every listing is checked by Ayan Motors before it appears here.
        Open a car to see its full gallery and details.
      </p>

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

      <section className="panel" style={{ padding: 26, marginTop: 44 }} aria-labelledby="sell-h">
        <h2 id="sell-h" style={{ fontSize: 28, margin: "0 0 8px", display: "flex", gap: 10, alignItems: "center" }}>
          <Store size={26} aria-hidden /> Sell on Ayan Motors
        </h2>
        <p className="muted" style={{ maxWidth: 620 }}>
          Register here to list a car as a private seller or affiliate. We review every application
          before approval, and an admin confirms your listing before it goes live.
        </p>
        {applied ? (
          <p style={{ fontWeight: 600, color: "var(--accent)" }} role="status">Application received. We will email you once it is reviewed.</p>
        ) : (
          <form onSubmit={submitSell} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14, maxWidth: 860 }}>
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
              <button type="submit" className="btn btn-accent" style={{ width: "100%", justifyContent: "center" }}>Apply to sell</button>
            </div>
          </form>
        )}
        <p style={{ fontSize: 14, marginTop: 16 }}>
          Looking for new cars instead? <Link to="/showroom" style={{ fontWeight: 700, color: "var(--accent)" }}>Visit the showroom</Link>
        </p>
      </section>
    </div>
  );
}
