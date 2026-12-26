import { usePreference } from "../preferences";
import { ShoppingBasket, Wrench } from "lucide-react";
import { waLink } from "../data";
import { usePublishedProducts } from "../adminStore";
import { useApp } from "../context/AppContext";

export default function AccessoriesPage() {
  const { fmtPrice, cart, setQuantity, showToast } = useApp();
  const products = usePublishedProducts();
  const [cat, setCat] = usePreference("parts-category","All");
  const cats = ["All", ...Array.from(new Set(products.map((a) => a.category)))];
  const list = products.filter((a) => !cats.includes(cat) || cat === "All" || a.category === cat);

  return (
    <div className="wrap page">
      <h1 className="page-title">Accessories</h1>
      <p className="muted" style={{ maxWidth: 560 }}>Parts, fittings and care items for your car.</p>

      {products.length === 0 ? (
        <div className="panel empty" style={{ marginTop: 28 }}>
          <p>Our accessories are not listed online yet. Tell us your car and what you need.</p>
          <a className="btn btn-accent" href={waLink("Hello, I am looking for an accessory for my car.")} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
        </div>
      ) : (
      <>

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
                  disabled={(cart[a.id] ?? 0) >= a.stock}
                  onClick={() => { setQuantity(a.id, (cart[a.id] ?? 0) + 1); showToast(a.name + " added to your basket."); }}
                >
                  <ShoppingBasket size={16} aria-hidden /> {a.stock <= 0 ? "Out of stock" : cart[a.id] >= a.stock ? "All in basket" : "Add"}
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <p className="panel muted" style={{ padding: 20, marginTop: 32, display: "flex", gap: 10, alignItems: "center", fontSize: 14 }}>
        <Wrench size={18} aria-hidden />
        Not sure it fits? Tell us your model before ordering.
      </p>
      </>
      )}
    </div>
  );
}
