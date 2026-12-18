import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, Check, MessageCircle, ShoppingBasket } from "lucide-react";
import { findCar } from "../data";
import { useApp } from "../context/AppContext";

export default function CarDetailPage() {
  const { id } = useParams();
  const car = id ? findCar(id) : undefined;
  const { fmtPrice, addToCart, showToast, signedIn } = useApp();
  const [active, setActive] = useState(0);
  const [booked, setBooked] = useState(false);

  if (!car) {
    return (
      <div className="wrap" style={{ padding: "130px 20px 80px" }}>
        <h1>Car not found</h1>
        <p className="muted">That listing may have been removed.</p>
        <Link to="/showroom" className="btn btn-accent">Back to showroom</Link>
      </div>
    );
  }

  const buy = () => {
    addToCart();
    showToast(car.name + " — proceed to checkout when ready. We will confirm the next steps by WhatsApp.");
  };

  const shot = car.gallery[active];

  return (
    <div className="wrap" style={{ padding: "110px 20px 70px" }}>
      <Link to={car.sellerType === "Official dealer" ? "/showroom" : "/marketplace"} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontWeight: 700, color: "var(--accent)" }}>
        <ArrowLeft size={17} aria-hidden /> Back to cars
      </Link>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.5fr) minmax(0,1fr)", gap: 30, marginTop: 20, alignItems: "start" }} className="detail-grid">
        <style>{`@media (max-width: 900px){ .detail-grid{ grid-template-columns: minmax(0,1fr) !important; } }`}</style>
        <div>
          <figure className="panel" style={{ overflow: "hidden", borderRadius: 20, margin: 0 }}>
            <img src={shot.src} alt={car.name + " — " + shot.label} style={{ width: "100%", height: 440, objectFit: "cover", objectPosition: shot.pos, maxWidth: "none" }} />
            <figcaption style={{ padding: "10px 16px", fontSize: 13 }} className="muted">{shot.label} — from the Ayan lot shoot.</figcaption>
          </figure>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0,1fr))", gap: 10, marginTop: 12 }} role="tablist" aria-label="Photos">
            {car.gallery.map((g, i) => (
              <button key={i} type="button" role="tab" aria-selected={active === i} aria-label={g.label} onClick={() => setActive(i)} style={{ padding: 0, border: active === i ? "2px solid var(--accent)" : "1px solid var(--line)", borderRadius: 12, overflow: "hidden", cursor: "pointer", background: "transparent" }}>
                <img src={g.src} alt="" style={{ width: "100%", height: 92, objectFit: "cover", objectPosition: g.pos }} />
              </button>
            ))}
          </div>

          <h2 style={{ fontSize: 30, margin: "28px 0 8px" }}>About this car</h2>
          <p className="muted" style={{ maxWidth: 620 }}>{car.desc}</p>

          <h2 style={{ fontSize: 26, margin: "26px 0 10px" }}>Details</h2>
          <div className="panel" style={{ padding: 6 }}>
            <table>
              <tbody>
                <tr><th scope="row">Make and model</th><td>{car.name}</td></tr>
                <tr><th scope="row">Year</th><td className="num">{car.year}</td></tr>
                <tr><th scope="row">Mileage</th><td className="num">{car.km.toLocaleString()} km</td></tr>
                <tr><th scope="row">Fuel and gearbox</th><td>{car.fuel} · {car.gear}</td></tr>
                <tr><th scope="row">Colour</th><td>{car.color}</td></tr>
                <tr><th scope="row">Seller</th><td>{car.seller} — {car.sellerType}</td></tr>
                <tr><th scope="row">Availability</th><td>{car.stock ? "In stock" : "No longer in stock"}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <aside className="panel" style={{ padding: 24, position: "sticky", top: 96 }} aria-label="Buy this car">
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
            {car.badge ? <span className="chip chip-accent">{car.badge}</span> : null}
            <span className={car.stock ? "chip" : "chip chip-sold"}>{car.stock ? "In stock" : "No longer in stock"}</span>
          </div>
          <h1 style={{ fontSize: 36, margin: "0 0 6px", lineHeight: 1.1 }}>{car.name}</h1>
          <p className="muted" style={{ margin: "0 0 16px", fontSize: 15 }}>{car.year} · {car.km.toLocaleString()} km · {car.fuel}</p>
          <p className="num" style={{ fontSize: 30, fontWeight: 800, margin: "0 0 2px" }}>
            {fmtPrice(car.price)}
            {car.oldPrice ? <span className="muted" style={{ textDecoration: "line-through", fontWeight: 500, fontSize: 18, marginLeft: 10 }}>{fmtPrice(car.oldPrice)}</span> : null}
          </p>
          <p className="muted" style={{ fontSize: 13, margin: "0 0 18px" }}>Sold by {car.seller} ({car.sellerType}). Taxes and delivery confirmed at checkout.</p>

          {car.stock ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <button type="button" className="btn btn-accent" style={{ justifyContent: "center" }} onClick={buy}>
                <ShoppingBasket size={18} aria-hidden /> Buy / proceed to checkout
              </button>
              {booked ? (
                <p role="status" style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 600, color: "var(--accent)", margin: 0 }}>
                  <Check size={18} aria-hidden /> Test drive requested. We will confirm a time by WhatsApp.
                </p>
              ) : (
                <button type="button" className="btn btn-ghost" style={{ justifyContent: "center" }} onClick={() => { setBooked(true); showToast("Test drive requested for the " + car.name + "."); }}>
                  <CalendarClock size={18} aria-hidden /> Book a test drive
                </button>
              )}
              <button type="button" className="btn btn-ghost" style={{ justifyContent: "center" }} onClick={() => showToast("Opening WhatsApp with Ayan Motors about the " + car.name + ".")}>
                <MessageCircle size={18} aria-hidden /> Ask on WhatsApp
              </button>
            </div>
          ) : (
            <div>
              <p style={{ fontWeight: 700 }}>This car is no longer in stock.</p>
              <p className="muted" style={{ fontSize: 14 }}>Join the waiting list and we will tell you if a similar car arrives.</p>
              <button type="button" className="btn btn-accent" style={{ width: "100%", justifyContent: "center" }} onClick={() => showToast("Added to the waiting list for the " + car.name + ".")}>
                Notify me of similar cars
              </button>
            </div>
          )}

          <p className="muted" style={{ fontSize: 13, marginTop: 18 }}>
            {signedIn ? "Signed in — your details are pre-filled at checkout." : "Sign in from the top bar to check out faster."}
          </p>
        </aside>
      </div>
    </div>
  );
}
