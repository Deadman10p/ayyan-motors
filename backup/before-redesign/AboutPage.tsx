import { Link } from "react-router-dom";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import dayLot from "../assets/lot-day.jpg";
import nightLot from "../assets/lot-night.jpg";
import { useApp } from "../context/AppContext";

export default function AboutPage() {
  const { dark } = useApp();
  return (
    <div className="wrap" style={{ padding: "110px 20px 70px" }}>
      <h1 style={{ fontSize: "clamp(34px,5vw,54px)", margin: "0 0 8px" }}>About Ayan Motors</h1>
      <p className="muted" style={{ maxWidth: 640, fontSize: 17 }}>
        Ayan Motors sells its own cars from the showroom, hosts cars from private sellers and affiliates in the marketplace,
        and runs live auctions on the same lot. One yard, one standard for every car.
      </p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18, marginTop: 28 }}>
        <figure className="panel" style={{ overflow: "hidden", margin: 0 }}>
          <img src={dayLot} alt="The Ayan Motors lot in daylight, rows of cars under an overcast sky" style={{ width: "100%", height: 260, objectFit: "cover" }} />
          <figcaption style={{ padding: 16 }}><strong>Daytime on the lot.</strong> <span className="muted">Headlights off, sky bright — the light-mode view on the home page.</span></figcaption>
        </figure>
        <figure className="panel" style={{ overflow: "hidden", margin: 0 }}>
          <img src={nightLot} alt="The Ayan Motors lot at night under floodlights and stars" style={{ width: "100%", height: 260, objectFit: "cover" }} />
          <figcaption style={{ padding: 16 }}><strong>Night on the lot.</strong> <span className="muted">Floodlights on, sky dark — the dark-mode view, headlights lit.</span></figcaption>
        </figure>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 18, marginTop: 28 }}>
        <div className="panel" style={{ padding: 22 }}>
          <h2 style={{ fontSize: 24, margin: "0 0 8px" }}>How buying works</h2>
          <p className="muted">Pick a car in the <Link to="/showroom" style={{ fontWeight: 700, color: "var(--accent)" }}>showroom</Link> or <Link to="/marketplace" style={{ fontWeight: 700, color: "var(--accent)" }}>marketplace</Link>, open it for photos and details, then buy, book a test drive, or ask us on WhatsApp.</p>
        </div>
        <div className="panel" style={{ padding: 22 }}>
          <h2 style={{ fontSize: 24, margin: "0 0 8px" }}>How auctions work</h2>
          <p className="muted">Apply once, get accepted by an admin, then bid on open lots. Winners are notified here and on WhatsApp. See <Link to="/auctions" style={{ fontWeight: 700, color: "var(--accent)" }}>auctions</Link>.</p>
        </div>
        <div className="panel" style={{ padding: 22 }}>
          <h2 style={{ fontSize: 24, margin: "0 0 8px" }}>Parts and care</h2>
          <p className="muted">Wheels, brakes, lighting and interior kits are in <Link to="/accessories" style={{ fontWeight: 700, color: "var(--accent)" }}>accessories</Link>, fitted by our workshop on request.</p>
        </div>
      </div>

      <section className="panel" style={{ padding: 24, marginTop: 28 }} aria-labelledby="visit-h">
        <h2 id="visit-h" style={{ fontSize: 28, margin: "0 0 12px" }}>Visit {dark ? "at night" : "in daylight"}</h2>
        <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center", margin: "0 0 8px" }}><MapPin size={17} aria-hidden /> 123 Automotive Lane, Metro City</p>
        <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center", margin: "0 0 8px" }}><Phone size={17} aria-hidden /> (555) 123-4567</p>
        <p className="muted" style={{ display: "flex", gap: 8, alignItems: "center", margin: "0 0 18px" }}><Mail size={17} aria-hidden /> info@ayanmotors.com</p>
        <Link className="btn btn-accent" to="/showroom">Browse cars <ArrowRight size={17} aria-hidden /></Link>
      </section>
    </div>
  );
}
