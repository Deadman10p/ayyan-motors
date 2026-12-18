import { Link } from "react-router-dom";
import { ArrowRight, Heart } from "lucide-react";
import { useApp } from "../context/AppContext";
import { comparison, favourites } from "../store";
import type { Car } from "../data";

export default function CarCard({ car, compare = false }: { car: Car; compare?: boolean }) {
  const { fmtPrice } = useApp();
  const saved = favourites.use().includes(car.id);
  const picked = comparison.use().includes(car.id);
  const to = "/car/" + car.id;
  return (
    <article className="car-card">
      <Link to={to} className="car-card__media" tabIndex={-1} aria-hidden>
        <img className="cover" src={car.gallery[0].src} alt="" style={{ objectPosition: car.gallery[0].pos }} loading="lazy" />
      </Link>
      <button type="button" className="icon-btn car-card__fav" aria-pressed={saved} aria-label={"Save " + car.name} onClick={() => favourites.toggle(car.id)}>
        <Heart size={18} aria-hidden />
      </button>
      <div className="body">
        <p className="car-card__status">{car.stock ? "In stock" : "No longer in stock"} · {car.seller}</p>
        <h3><Link to={to}>{car.name}</Link></h3>
        <dl className="specs num">
          <div><dt>Year</dt><dd>{car.year}</dd></div>
          <div><dt>Mileage</dt><dd>{car.km.toLocaleString()} km</dd></div>
          <div><dt>Fuel</dt><dd>{car.fuel}</dd></div>
          <div><dt>Gearbox</dt><dd>{car.gear}</dd></div>
        </dl>
        <p className="num car-card__price">{fmtPrice(car.price)}</p>
        <div className="car-card__foot">
          <Link to={to} className="text-link">View details <ArrowRight size={15} aria-hidden /></Link>
          {compare ? (
            <label className="check"><input type="checkbox" checked={picked} onChange={() => comparison.toggle(car.id)} /> Compare</label>
          ) : null}
        </div>
      </div>
    </article>
  );
}
