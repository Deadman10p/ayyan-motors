import { Link } from "react-router-dom";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import dayLot from "../assets/lot-day.jpg";
import nightLot from "../assets/lot-night.jpg";
import { useApp } from "../context/AppContext";

const cards = [
  { title: "How buying works", text: "Pick a vehicle, look through its photos and details, then ask us on WhatsApp or book a test drive.", to: "/vehicles", link: "See vehicles" },
  { title: "How auctions work", text: "Apply once and, when accepted, bid on open lots. Winners are contacted on WhatsApp.", to: "/auctions", link: "Auctions" },
  { title: "Parts and care", text: "Tell us your car and what you need for it.", to: "/accessories", link: "Accessories" },
];

export default function AboutPage() {
  const { dark } = useApp();
  return (
    <main className="wrap page">
      <h1 className="page-title">About Ayyan Motors</h1>
      <p className="muted page-intro">Car import and export: your trusted partner for quality vehicles in East Africa.</p>

      <img src={dark ? nightLot : dayLot} alt="The Ayyan Motors lot" style={{ width: "100%", height: "clamp(220px,40vw,420px)", objectFit: "cover", borderRadius: 16 }} />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 18, marginTop: 18 }}>
        {cards.map((c) => (
          <div key={c.title} className="panel" style={{ padding: 22, display: "flex", flexDirection: "column" }}>
            <h2 style={{ fontSize: 24, margin: "0 0 8px" }}>{c.title}</h2>
            <p className="muted">{c.text}</p>
            <Link to={c.to} style={{ marginTop: "auto", fontWeight: 700, color: "var(--accent)" }}>{c.link}</Link>
          </div>
        ))}
      </div>

      <section className="panel" style={{ padding: 24, marginTop: 18 }} aria-labelledby="visit-h">
        <h2 id="visit-h" style={{ fontSize: 28, margin: "0 0 12px" }}>Visit us</h2>
        <p className="muted" style={{ display: "flex", gap: 8, margin: "0 0 8px" }}><MapPin size={17} aria-hidden /> Rubaga Road, Access Building, Rm 302, Kampala</p>
        <p className="muted" style={{ display: "flex", gap: 8, margin: "0 0 8px" }}><Phone size={17} aria-hidden /> <span><a href="tel:+256758659633">+256 758 659 633</a> · <a href="tel:+256702994484">+256 702 994 484</a> · <a href="tel:+256787551514">+256 787 551 514</a></span></p>
        <p className="muted" style={{ display: "flex", gap: 8, margin: "0 0 18px" }}><Mail size={17} aria-hidden /> <a href="mailto:info@ayanmotors.com">info@ayanmotors.com</a></p>
        <Link className="btn btn-accent" to="/vehicles">Browse vehicles <ArrowRight size={17} aria-hidden /></Link>
      </section>
    </main>
  );
}
