import { useState } from "react";
import { ShoppingBasket, Wrench } from "lucide-react";
import { accessories } from "../data";
import { useApp } from "../context/AppContext";

export default function AccessoriesPage() {
  const { fmtPrice, addToCart, showToast } = useApp();
  const [cat, setCat] = useState("All");
  const cats = ["All", ...Array.from(new Set(accessories.map((a) => a.category)))];
  const list = accessories.filter((a) => cat === "All" || a.category === cat);

  return (
    <div className="wrap" style={{ padding: "110px 20px 70px" }}>
      <h1 style={{ fontSize: "clamp(34px,5vw,54px)", margin: "0 0 8px" }}>Accessories</h1>
      <p className="muted" style={{ maxWidth: 560 }}>Parts, fittings and care items for Ayan cars and most models on the marketplace.</p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "24px 0" }} role="group" aria-label="Category">
        {cats.map((c) => (
          <button key={c} type="button" onClick={() => setCat(c)} className={cat === c ? "chip chip-accent" : "chip"} style={{ cursor: "pointer", font: "inherit" }}>
            {c}
          </button>
        ))}
      </div>

      <div className="grid-cars">
        {list.map((a) => (
          <article key={a.id} className="car-card" style={{ cursor: "default" }}>
            <div style={{ position: "relative" }}>
              <img className="cover" src={a.img} alt={a.name} style={{ objectPosition: a.pos }} />
              <span className="chip" style={{ position: "absolute", top: 12, left: 12 }}>{a.category}</span>
            </div>
            <div className="body">
              <h3 style={{ fontSize: 20, margin: "0 0 6px" }}>{a.name}</h3>
              <p className="muted" style={{ fontSize: 14, margin: "0 0 12px" }}>{a.note}</p>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
                <span className="num" style={{ fontWeight: 800, fontSize: 18 }}>{fmtPrice(a.price)}</span>
                <button
                  type="button"
                  className="btn btn-accent"
                  style={{ padding: "9px 16px" }}
                  onClick={() => { addToCart(); showToast(a.name + " added to your basket."); }}
                >
                  <ShoppingBasket size={16} aria-hidden /> Add
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <p className="panel muted" style={{ padding: 20, marginTop: 32, display: "flex", gap: 10, alignItems: "center", fontSize: 14 }}>
        <Wrench size={18} aria-hidden />
        Not sure it fits? Mention your model at checkout and our workshop will confirm before fitting.
      </p>
    </div>
  );
}
