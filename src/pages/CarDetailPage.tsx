import { shareVehicle } from "../shareVehicle";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarClock, ChevronLeft, ChevronRight, Heart, Phone, Share2 } from "lucide-react";
import CarCard from "../components/CarCard";
import { favourites } from "../store";
import { waLink, type Car } from "../data";
import { usePublishedVehicles, useCatalogueStatus } from "../adminStore";
import { useApp } from "../context/AppContext";
import { api, messageOf } from "../api";

export default function CarDetailPage() {
  const { id } = useParams();
  const cars = usePublishedVehicles();
  const status = useCatalogueStatus();
  const car = cars.find(c=>c.id===id);

  if (!car && status === "loading") {
    return <main className="wrap page"><p role="status" className="muted">Loading vehicle details…</p></main>;
  }
  if (!car && status === "error") {
    return <main className="wrap page">
      <h1 className="page-title">We couldn’t load this vehicle.</h1>
      <button className="btn btn-accent" onClick={()=>window.location.reload()}>Try again</button>
    </main>;
  }

  if (!car) {
    return (
      <main className="wrap page">
        <h1 className="page-title">Car not found</h1>
        <p className="muted page-intro">That listing may have been removed.</p>
        <Link to="/vehicles" className="btn btn-accent">See all vehicles</Link>
      </main>
    );
  }
  return <CarDetail key={car.id} car={car} allCars={cars} />;
}

function CarDetail({ car, allCars }: { car: Car; allCars: Car[] }) {
  const { fmtPrice, user, signedIn, showToast } = useApp();
  const handleShare = () => shareVehicle(car,showToast);
  const handleShowInterest = async () => {
    if (!signedIn || !user) {
      showToast("Sign in to show interest in this vehicle.");
      return;
    }
    try {
      await api<{ ok: boolean }>("/api/interest", {
        method: "POST",
        body: { carId: car.id, carName: car.name },
      });
      showToast("Interest recorded. Opening WhatsApp...");
      window.open(waLink("Hello, I am " + user.name + " and I am interested in " + car.name + " (" + car.id + "). Please send me more details."), "_blank", "noopener");
    } catch (err) {
      showToast(messageOf(err, "Could not record your interest. Try again."));
    }
  };
  const [active, setActive] = useState(0);
  const saved = favourites.use().includes(car.id);
  /* Same body type first, then closest price. */
  const market = car.source === "marketplace";
  const related = allCars.filter((c) => c.id !== car.id && (c.source === "marketplace") === market).sort((a, b) => Number(b.type === car.type) - Number(a.type === car.type) || Math.abs(a.price - car.price) - Math.abs(b.price - car.price)).slice(0, 3);
  const shot = car.gallery[active] ?? car.gallery[0];
  const total = car.gallery.length;
  const step = (by: number) => setActive((i) => (i + by + total) % total);
  const about = "the " + car.name + " listed at " + fmtPrice(car.price);

  return (
    <main className="wrap page">
      <Link to={market ? "/marketplace" : "/vehicles"} className="btn btn-ghost">
        <ArrowLeft size={17} aria-hidden /> {market ? "Marketplace" : "All vehicles"}
      </Link>

      <div className="detail-grid">
        <div className="detail-photos">
          <figure className="photo-main">
            <img key={shot.src} src={shot.src} alt={shot.label} />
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
              <button key={g.src + i} type="button" aria-current={active === i} aria-label={g.label} onClick={() => setActive(i)}>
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
            {signedIn ? (
              <button type="button" className="btn btn-accent" style={{ width: "100%", justifyContent: "center" }} onClick={() => handleShowInterest()}>
                Show interest
              </button>
            ) : (
              <a className="btn btn-accent" href={waLink("Hello, I am interested in " + about + ".")} target="_blank" rel="noopener noreferrer">
                Ask on WhatsApp
              </a>
            )}
            <a className="btn btn-ghost" href={waLink("Hello, I would like to book a test drive of " + about + ".")} target="_blank" rel="noopener noreferrer">
              <CalendarClock size={18} aria-hidden /> Book a test drive
            </a>
            <button type="button" className="btn btn-ghost" onClick={handleShare}>
              <Share2 size={18} aria-hidden /> Share this car
            </button>
            <a className="btn btn-ghost" href="tel:+256758659633"><Phone size={18} aria-hidden /> +256 758 659 633</a>
            <button type="button" className="text-link" style={{ justifyContent: "center" }} aria-pressed={saved} onClick={() => favourites.toggle(car.id)}>
              <Heart size={17} aria-hidden fill={saved ? "currentColor" : "none"} /> {saved ? "Saved" : "Save this vehicle"}
            </button>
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
                <tr><th scope="row">Seller</th><td>{market ? car.seller : "Ayyan Motors"}</td></tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <section style={{ marginTop: 56 }}>
        <h2 style={{ fontSize: 28 }}>Other vehicles</h2>
        <div className="grid-cars">{related.map((c) => <CarCard key={c.id} car={c} />)}</div>
      </section>
    </main>
  );
}
