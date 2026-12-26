import { Link } from "react-router-dom";
import { ArrowRight, Heart, Share2 } from "lucide-react";
import { useApp } from "../context/AppContext";
import { comparison, favourites } from "../store";
import type { Car } from "../data";

const illustrations:Record<string, [number,string]> = {
  "mercedes-g-class-2020":[0,"gclass"], "ford-raptor-2025":[1,"raptor"],
  "toyota-chr-2018":[2,"chr"], "toyota-hiace-2018":[3,"hiace"], "toyota-hich-medic":[4,"ambulance"]
};

export default function CarCard({ car, compare = false, studio = false }: { car: Car; compare?: boolean; studio?: boolean }) {
  const illustration = illustrations[car.id];
  const showStudio = studio && illustration && car.gallery[0]?.src === "/images/cars/"+illustration[1]+"-1.jpg";
  const index = illustration?.[0] ?? 0;
  const { fmtPrice, showToast } = useApp();
  const saved = favourites.use().includes(car.id);
  const picked = comparison.use().includes(car.id);
  const to = "/car/" + car.id;
  const handleShare = async (e: { preventDefault: () => void; stopPropagation: () => void }) => {
    e.preventDefault();
    e.stopPropagation();
    const url = window.location.origin + to;
    try {
      if (navigator.share) {
        await navigator.share({ title: car.name, url });
      } else {
        await navigator.clipboard.writeText(url);
        showToast("Link copied. Share it on social media.");
      }
    } catch {
      try {
        await navigator.clipboard.writeText(url);
        showToast("Link copied. Share it on social media.");
      } catch {
        showToast("Could not copy the link.");
      }
    }
  };
  return (
    <article className="car-card">
      <Link to={to} className="car-card__media" tabIndex={-1} aria-hidden>
        {showStudio ? <div className="studio-art" data-model={car.model}>
          <span style={{backgroundPosition:(index%3*50)+"% "+(Math.floor(index/3)*50)+"%"}}/>
          <small>Illustration</small>
        </div> : <img className="cover" src={car.gallery[0]?.src || car.image} alt="" style={{ objectPosition: car.gallery[0]?.pos || car.pos }} loading="lazy" />}
      </Link>
      <button type="button" className="icon-btn car-card__fav" aria-pressed={saved} aria-label={"Save " + car.name} onClick={() => favourites.toggle(car.id)}>
        <Heart size={18} aria-hidden />
      </button>
      <div className="body">
        <p className="car-card__status">{car.stock ? "In stock" : "No longer in stock"} · {car.seller === "Ayan Motors" ? "Ayyan Motors" : car.seller}</p>
        <h3><Link to={to}>{car.name}</Link></h3>
        <dl className="specs num">
          <div><dt>Year</dt><dd>{car.year}</dd></div>
          <div><dt>Mileage</dt><dd>{car.km.toLocaleString()} km</dd></div>
          <div><dt>Fuel</dt><dd>{car.fuel}</dd></div>
          <div><dt>Gearbox</dt><dd>{car.gear}</dd></div>
        </dl>
        <p className="num car-card__price">{fmtPrice(car.price)}</p>
        <div className="car-card__foot">
          <Link to={to} className="text-link">{showStudio ? "Photos & details" : "View details"} <ArrowRight size={15} aria-hidden /></Link>
          <button type="button" className="icon-btn" aria-label={"Share " + car.name} onClick={handleShare} style={{ marginLeft: "auto" }}>
            <Share2 size={16} aria-hidden />
          </button>
          {compare ? (
            <label className="check"><input type="checkbox" checked={picked} onChange={() => comparison.toggle(car.id)} /> Compare</label>
          ) : null}
        </div>
      </div>
    </article>
  );
}
