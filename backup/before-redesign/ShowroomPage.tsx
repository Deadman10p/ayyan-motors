import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import CarCard from "../components/CarCard";
import { salesCars } from "../data";
import { useApp } from "../context/AppContext";

const types = ["All", "Coupe", "SUV", "Roadster", "Sedan", "Cabriolet", "Truck", "Ambulance", "Van"];
const fuels = ["All", "Petrol", "Electric", "Hybrid", "Diesel"];

export default function ShowroomPage() {
  const { fmtPrice } = useApp();
  const [type, setType] = useState("All");
  const [fuel, setFuel] = useState("All");
  const [maxPrice, setMaxPrice] = useState(200000);
  const [inStock, setInStock] = useState(false);
  const [sort, setSort] = useState("featured");

  const list = salesCars.filter((c) =>
    (type === "All" || c.type === type) &&
    (fuel === "All" || c.fuel === fuel) &&
    c.price <= maxPrice &&
    (!inStock || c.stock)
  );
  const sorted = [...list].sort((a, b) => {
    if (sort === "low") return a.price - b.price;
    if (sort === "high") return b.price - a.price;
    if (sort === "new") return b.year - a.year;
    return 0;
  });

  return (
    <div className="wrap" style={{ padding: "110px 20px 70px" }}>
      <h1 style={{ fontSize: "clamp(34px,5vw,54px)", margin: "0 0 8px" }}>Showroom</h1>
      <p className="muted" style={{ maxWidth: 560 }}>New Ayan cars, sold by Ayan Motors directly. Prices shown in your chosen currency.</p>

      <div className="layout-split" style={{ marginTop: 28 }}>
        <aside className="panel filters" aria-label="Filters">
          <p style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, margin: "0 0 16px" }}>
            <SlidersHorizontal size={18} aria-hidden /> Filters
          </p>
          <div className="stack">
            <div>
              <label className="flabel" htmlFor="f-type">Body type</label>
              <select id="f-type" className="field" value={type} onChange={(e) => setType(e.target.value)}>
                {types.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="flabel" htmlFor="f-fuel">Fuel</label>
              <select id="f-fuel" className="field" value={fuel} onChange={(e) => setFuel(e.target.value)}>
                {fuels.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="flabel" htmlFor="f-price">Max price</label>
              <input id="f-price" type="range" min={40000} max={200000} step={5000} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} style={{ width: "100%" }} />
              <span className="num muted" style={{ fontSize: 13 }}>Up to {fmtPrice(maxPrice)}</span>
            </div>
            <div>
              <label style={{ display: "flex", gap: 8, alignItems: "center", fontSize: 14, fontWeight: 600 }}>
                <input type="checkbox" checked={inStock} onChange={(e) => setInStock(e.target.checked)} /> In stock only
              </label>
            </div>
            <div>
              <label className="flabel" htmlFor="f-sort">Sort by</label>
              <select id="f-sort" className="field" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="new">Newest year</option>
              </select>
            </div>
          </div>
        </aside>

        <div>
          <p className="muted" style={{ margin: "0 0 16px", fontSize: 14 }}>{sorted.length} cars</p>
          <div className="grid-cars">
            {sorted.map((car) => <CarCard key={car.id} car={car} />)}
          </div>
          {sorted.length === 0 ? <p className="muted">No cars match those filters. Loosen the filters to see more.</p> : null}
        </div>
      </div>
    </div>
  );
}
