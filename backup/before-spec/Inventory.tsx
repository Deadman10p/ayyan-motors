import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import CarCard from "./CarCard";
import { useApp } from "../context/AppContext";
import type { Car } from "../data";

export default function Inventory({ title, intro, cars }: { title: string; intro: string; cars: Car[] }) {
  const { fmtPrice } = useApp();
  const ceiling = Math.max(0, ...cars.map((c) => c.price));
  const floor = Math.min(ceiling, ...cars.map((c) => c.price));
  const [type, setType] = useState("All");
  const [fuel, setFuel] = useState("All");
  const [maxPrice, setMaxPrice] = useState(ceiling);
  const [sort, setSort] = useState("featured");

  const options = (key: "type" | "fuel") => ["All", ...Array.from(new Set(cars.map((c) => c[key])))];
  const list = cars.filter((c) => (type === "All" || c.type === type) && (fuel === "All" || c.fuel === fuel) && c.price <= maxPrice);
  const sorted = [...list].sort((a, b) => {
    if (sort === "low") return a.price - b.price;
    if (sort === "high") return b.price - a.price;
    if (sort === "new") return b.year - a.year;
    return 0;
  });
  const reset = () => { setType("All"); setFuel("All"); setMaxPrice(ceiling); };

  return (
    <main className="wrap page">
      <h1 className="page-title">{title}</h1>
      <p className="muted page-intro">{intro}</p>

      <div className="layout-split">
        <aside className="panel filters" aria-label="Filters">
          <p className="filters__head"><SlidersHorizontal size={18} aria-hidden /> Filters</p>
          <div className="stack">
            <div>
              <label className="flabel" htmlFor="inv-type">Body type</label>
              <select id="inv-type" className="field" value={type} onChange={(e) => setType(e.target.value)}>
                {options("type").map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="flabel" htmlFor="inv-fuel">Fuel</label>
              <select id="inv-fuel" className="field" value={fuel} onChange={(e) => setFuel(e.target.value)}>
                {options("fuel").map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="flabel" htmlFor="inv-price">Max price</label>
              <input id="inv-price" type="range" min={floor} max={ceiling} step={1000} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} />
              <span className="num muted small">Up to {fmtPrice(maxPrice)}</span>
            </div>
            <div>
              <label className="flabel" htmlFor="inv-sort">Sort by</label>
              <select id="inv-sort" className="field" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="new">Newest year</option>
              </select>
            </div>
          </div>
        </aside>

        <div>
          <p className="muted small results-count" aria-live="polite">{sorted.length} {sorted.length === 1 ? "vehicle" : "vehicles"}</p>
          <div className="grid-cars grid-cars--split">
            {sorted.map((car) => <CarCard key={car.id} car={car} />)}
          </div>
          {sorted.length === 0 ? (
            <div className="panel empty">
              <p>No vehicles match those filters.</p>
              <button type="button" className="btn btn-ghost" onClick={reset}>Clear filters</button>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
