import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import type { Car } from "../data";

export default function CarCard({ car }: { car: Car }) {
  const { fmtPrice } = useApp();
  return (
    <Link to={"/car/" + car.id} className="car-card">
      <div className="car-card__media">
        <img className="cover" src={car.gallery[0].src} alt={car.name} style={{ objectPosition: car.gallery[0].pos }} loading="lazy" />
        {car.badge ? <span className="chip car-card__badge">{car.badge}</span> : null}
        {!car.stock ? <span className="chip chip-sold car-card__badge">No longer in stock</span> : null}
      </div>
      <div className="body">
        <h3>{car.name}</h3>
        <p className="muted car-card__spec">{car.year} · {car.km.toLocaleString()} km · {car.fuel} · {car.gear}</p>
        <p className="num car-card__price">
          {fmtPrice(car.price)}
          {car.oldPrice ? <s className="muted">{fmtPrice(car.oldPrice)}</s> : null}
        </p>
      </div>
    </Link>
  );
}
