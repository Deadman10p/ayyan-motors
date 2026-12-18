import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import CarCard from "../components/CarCard";
import { vehiclesCars } from "../data";
import { useApp } from "../context/AppContext";

const typeOptions = ["All", "Truck", "Ambulance", "SUV", "Van", "Roadster", "Sedan", "Cabriolet", "Coupe"];
const fuelOptions = ["All", "Petrol", "Diesel", "Hybrid", "Electric"];
const bodyTypeOptions = ["All", "Truck", "Ambulance", "SUV", "Van"];

export default function VehiclesPage() {
  const { fmtPrice } = useApp();
  const [type, setType] = useState("All");
  const [fuel, setFuel] = useState("All");
  const [bodyType, setBodyType] = useState("All");
  const [maxPrice, setMaxPrice] = useState(200000);
  const [sort, setSort] = useState("featured");

  const list = vehiclesCars.filter((c) => {
    const typeMatch = type === "All" || c.type === type;
    const fuelMatch = fuel === "All" || c.fuel === fuel;
    const bodyMatch = bodyType === "All" || c.type === bodyType;
    const priceMatch = c.price <= maxPrice;
    return typeMatch && fuelMatch && bodyMatch && priceMatch;
  });

  const sorted = [...list].sort((a, b) => {
    if (sort === "low") return a.price - b.price;
    if (sort === "high") return b.price - a.price;
    if (sort === "new") return b.year - a.year;
    return 0;
  });

  return (
    <div className="wrap" style={{ padding: "110px 20px 70px" }}>
      <h1 style={{ fontSize: "clamp(34px,5vw,54px)", margin: "0 0 8px" }}>
        Our Vehicles
      </h1>
      <p className="muted" style={{ maxWidth: 560 }}>
        Cars from our showroom floor with detailed info and photos.
      </p>

      <div className="layout-split" style={{ marginTop: 28 }}>
        <aside className="panel filters" aria-label="Filters">
          <p style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, margin: "0 0 16px" }}>
            <SlidersHorizontal size={18} aria-hidden /> Filters
          </p>

          <div className="stack">
            <div>
              <label className="flabel" htmlFor="v-type">Body type</label>
              <select id="v-type" className="field" value={type} onChange={(e) => setType(e.target.value)}>
                {typeOptions.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="flabel" htmlFor="v-fuel">Fuel</label>
              <select id="v-fuel" className="field" value={fuel} onChange={(e) => setFuel(e.target.value)}>
                {fuelOptions.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="flabel" htmlFor="v-body">Body type</label>
              <select id="v-body" className="field" value={bodyType} onChange={(e) => setBodyType(e.target.value)}>
                {bodyTypeOptions.map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="flabel" htmlFor="v-price">Price range</label>
              <input
                id="v-price"
                type="range"
                min={0}
                max={200000}
                step={5000}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                style={{ width: "100%" }}
              />
              <span className="num muted" style={{ fontSize: 13 }}>{fmtPrice(maxPrice)}</span>
            </div>
            <div>
              <label className="flabel" htmlFor="v-sort">Sort by</label>
              <select id="v-sort" className="field" value={sort} onChange={(e) => setSort(e.target.value)}>
                <option value="featured">Featured</option>
                <option value="low">Price: low to high</option>
                <option value="high">Price: high to low</option>
                <option value="new">Newest year</option>
              </select>
            </div>
          </div>
        </aside>

        <div>
          <p className="muted" style={{ margin: "0 0 16px", fontSize: 14 }}>
            {sorted.length} vehicles found
          </p>
          <div className="grid-cars">
            {sorted.map((car) => <CarCard key={car.id} car={car} />)}
          </div>
          {sorted.length === 0 ? (
            <p className="muted">No vehicles match those filters. Loosen the filters to see more.</p>
          ) : null}
        </div>
      </div>
    </div>
  );
}