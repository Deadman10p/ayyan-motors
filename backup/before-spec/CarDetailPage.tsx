import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, ChevronLeft, ChevronRight, MessageCircle, Phone } from "lucide-react";
import { findCar, waLink, type Car } from "../data";
import { useApp } from "../context/AppContext";

export default function CarDetailPage() {
  const { id } = useParams();
  const car = id ? findCar(id) : undefined;

  if (!car) {
    return (
      <main className="wrap page">
        <h1 className="page-title">Car not found</h1>
        <p className="muted page-intro">That listing may have been removed.</p>
        <Link to="/vehicles" className="btn btn-accent">See all vehicles</Link>
      </main>
    );
  }
  return <CarDetail key={car.id} car={car} />;
}

function CarDetail({ car }: { car: Car }) {
  const { fmtPrice } = useApp();
  const [active, setActive] = useState(0);
  const shot = car.gallery[active];
  const total = car.gallery.length;
  const step = (by: number) => setActive((i) => (i + by + total) % total);
  const about = "the " + car.name + " listed at " + fmtPrice(car.price);

  return (
    <main className="wrap page">
      <Link to="/vehicles" className="btn btn-ghost">
        <ArrowLeft size={17} aria-hidden /> All vehicles
      </Link>

      <div className="detail-grid">
        <div className="detail-photos">
          <figure className="photo-main">
            <img src={shot.src} alt={shot.label} />
            {total > 1 ? (
              <>
                <button type="button" className="photo-nav photo-nav--prev" onClick={() => step(-1)} aria-label="Previous photo"><ChevronLeft aria-hidden /></button>
                <button type="button" className="photo-nav photo-nav--next" onClick={() => step(1)} aria-label="Next photo"><ChevronRight aria-hidden /></button>
                <span className="photo-count num">{active + 1} / {total}</span>
              </>
            ) : null}
          </figure>
          <div className="thumbs">
            {car.gallery.map((g, i) => (
              <button key={g.src} type="button" aria-current={active === i} aria-label={g.label} onClick={() => setActive(i)}>
                <img src={g.src} alt="" loading="lazy" />
              </button>
            ))}
          </div>
        </div>

        <aside className="panel detail-buy" aria-label="Enquire about this car">
          <span className={car.stock ? "chip" : "chip chip-sold"}>{car.stock ? "In stock" : "No longer in stock"}</span>
          <h1 style={{ fontSize: 32, lineHeight: 1.15, margin: "14px 0 6px" }}>{car.name}</h1>
          <p className="muted small">{car.year} · {car.km.toLocaleString()} km · {car.fuel}</p>
          <p className="num" style={{ fontSize: 30, fontWeight: 700, margin: "0 0 2px" }}>{fmtPrice(car.price)}</p>
          <p className="muted small">Confirm taxes and delivery with us.</p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <a className="btn btn-accent" href={waLink("Hello, I am interested in " + about + ".")} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} aria-hidden /> Ask on WhatsApp
            </a>
            <a className="btn btn-ghost" href={waLink("Hello, I would like to book a test drive of " + about + ".")} target="_blank" rel="noopener noreferrer">
              <CalendarClock size={18} aria-hidden /> Book a test drive
            </a>
            <a className="btn btn-ghost" href="tel:+256702994484"><Phone size={18} aria-hidden /> +256 702 994 484</a>
          </div>
        </aside>

        <div className="detail-info">
          <h2 style={{ fontSize: 28, margin: "20px 0 8px" }}>About this car</h2>
          <p className="muted" style={{ maxWidth: 640 }}>{car.desc}</p>
          <h2 style={{ fontSize: 24, margin: "26px 0 10px" }}>Details</h2>
          <div className="panel" style={{ padding: 6 }}>
            <table>
              <tbody>
                <tr><th scope="row">Make and model</th><td>{car.name}</td></tr>
                <tr><th scope="row">Year</th><td className="num">{car.year}</td></tr>
                <tr><th scope="row">Mileage</th><td className="num">{car.km.toLocaleString()} km</td></tr>
                <tr><th scope="row">Fuel and gearbox</th><td>{car.fuel} · {car.gear}</td></tr>
                <tr><th scope="row">Colour</th><td>{car.color}</td></tr>
                <tr><th scope="row">Seller</th><td>{car.seller}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
