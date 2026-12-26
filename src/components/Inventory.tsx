import { useRef, useLayoutEffect } from "react";
import { usePreference } from "../preferences";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Heart, LayoutGrid, Rows3, SlidersHorizontal, X } from "lucide-react";
import CarCard from "./CarCard";
import { useApp } from "../context/AppContext";
import { comparison, favourites } from "../store";
import type { Car } from "../data";

const selects = [
  { key: "make", label: "Make" },
  { key: "model", label: "Model" },
  { key: "type", label: "Body type" },
  { key: "fuel", label: "Fuel" },
  { key: "gear", label: "Transmission" },
] as const;

export default function Inventory({ title, intro, cars }: { title: string; intro: string; cars: Car[] }) {
  const { fmtPrice } = useApp();
  const [filters, setFilters] = usePreference<Record<string, string>>("filters",{});
  const [query, setQuery] = usePreference("query","");
  const [sort, setSort] = usePreference("sort","featured");
  const [savedOnly, setSavedOnly] = usePreference("saved-only",false);
  const [studio,setStudio] = usePreference("studio",true,"localStorage");
  const [rows,setRows] = usePreference("rows",false);
  const location = useLocation();
  const navigate = useNavigate();
  useLayoutEffect(()=>{
    if(!location.state?.showroom && !location.search) return;
    const params = new URLSearchParams(location.search);
    const fields: Record<string,string> = {};
    for (const {key} of selects) {
      const v=params.get(key);
      if(v) fields[key]=v;
    }
    setFilters(fields);
    setSavedOnly(params.get("saved")==="1");
    setQuery("");
    navigate(location.pathname,{replace:true,state:null});
  },[location, navigate, setFilters, setSavedOnly, setQuery]);
  const saved = favourites.use();
  const picked = comparison.use();
  const drawer = useRef<HTMLDialogElement>(null);
  const sheet = useRef<HTMLDialogElement>(null);

  const set = (key: string, value: string) => setFilters((f) => ({ ...f, [key]: value }));
  const unique = (values: (string | number)[]) => Array.from(new Set(values.map(String))).sort();
  const ranges = [
    { key: "year", label: "Year from", options: unique(cars.map((c) => c.year)), text: (v: string) => v },
    { key: "km", label: "Max mileage", options: ["150000", "200000", "250000"], text: (v: string) => Number(v).toLocaleString() + " km" },
    { key: "price", label: "Max price", options: ["50000", "100000", "150000", "200000"], text: (v: string) => fmtPrice(Number(v)) },
  ];

  const list = cars.filter((c) =>
    selects.every((s) => !filters[s.key] || c[s.key] === filters[s.key]) &&
    (!filters.year || c.year >= Number(filters.year)) &&
    (!filters.km || c.km <= Number(filters.km)) &&
    (!filters.price || c.price <= Number(filters.price)) &&
    (!savedOnly || saved.includes(c.id)) &&
    (c.name + " " + c.type + " " + c.fuel).toLowerCase().includes(query.trim().toLowerCase())
  );
  const sorted = [...list].sort((a, b) => {
    if (sort === "low") return a.price - b.price;
    if (sort === "high") return b.price - a.price;
    if (sort === "new") return b.year - a.year;
    if (sort === "km") return a.km - b.km;
    return 0;
  });

  const active = [
    ...selects.filter((s) => filters[s.key]).map((s) => ({ key: s.key as string, text: s.label + ": " + filters[s.key] })),
    ...ranges.filter((r) => filters[r.key]).map((r) => ({ key: r.key, text: r.label + ": " + r.text(filters[r.key]) })),
  ];
  const reset = () => { setFilters({}); setQuery(""); setSavedOnly(false); };
  const compared = cars.filter((c) => picked.includes(c.id));

  const controls = <>
          {selects.map((s) => (
            <label key={s.key} className="flabel">{s.label}
              <select className="field" value={filters[s.key] || ""} onChange={(e) => set(s.key, e.target.value)}>
                <option value="">Any</option>
                {unique(cars.map((c) => c[s.key])).map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          ))}
          {ranges.map((r) => (
            <label key={r.key} className="flabel">{r.label}
              <select className="field" value={filters[r.key] || ""} onChange={(e) => set(r.key, e.target.value)}>
                <option value="">Any</option>
                {r.options.map((o) => <option key={o} value={o}>{r.text(o)}</option>)}
              </select>
            </label>
          ))}
  </>;
  return (
    <main className="wrap page catalogue">
      <aside className="filter-rail">
        <div className="motor-heading"><strong><SlidersHorizontal size={16}/> Filters</strong><button type="button" className="text-link" onClick={reset}>Reset</button></div>
        {controls}
      </aside>
      <div className="catalogue-results">
      <p className="motor-label">Dealer inventory</p>
      <h1 className="page-title">{title}</h1>
      <p className="muted page-intro">{intro}</p>

      <div className="toolbar" role="search">
        <label className="search">
          <span className="visually-hidden">Search vehicles</span>
          <input className="field" type="search" placeholder="Search make, model or body type" value={query} onChange={(e) => setQuery(e.target.value)} />
        </label>
        <button type="button" className="btn btn-ghost mobile-filter" onClick={() => drawer.current?.showModal()}>
          <SlidersHorizontal size={17} aria-hidden /> Filters{active.length ? " (" + active.length + ")" : ""}
        </button>
        <button type="button" className="btn btn-ghost" aria-pressed={savedOnly} onClick={() => setSavedOnly((v) => !v)}>
          <Heart size={17} aria-hidden fill={savedOnly ? "currentColor" : "none"} /> Saved
        </button>
        <label>
          <span className="visually-hidden">Sort by</span>
          <select className="field" value={sort} onChange={(e) => setSort(e.target.value)}>
            <option value="featured">Sort: default</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
            <option value="new">Newest year</option>
            <option value="km">Lowest mileage</option>
          </select>
        </label>
        <label className="check"><input type="checkbox" checked={!studio} onChange={e=>setStudio(!e.target.checked)}/>Real photos</label>
        <div className="view-choice">
          <button type="button" className="icon-btn" aria-label="Grid view" aria-pressed={!rows} onClick={()=>setRows(false)}><LayoutGrid size={17}/></button>
          <button type="button" className="icon-btn" aria-label="List view" aria-pressed={rows} onClick={()=>setRows(true)}><Rows3 size={17}/></button>
        </div>
      </div>

      <div className="active-filters">
        <span className="muted small" aria-live="polite">{sorted.length} {sorted.length === 1 ? "vehicle" : "vehicles"}</span>
        {active.map((a) => (
          <button key={a.key} type="button" className="chip" onClick={() => set(a.key, "")} aria-label={"Remove filter " + a.text}>{a.text} <X size={13} aria-hidden /></button>
        ))}
        {active.length || query || savedOnly ? <button type="button" className="text-link small" onClick={reset}>Reset all</button> : null}
      </div>

      <div className={rows?"grid-cars car-list":"grid-cars"} style={{ marginTop: 20 }}>
        {sorted.map((car) => <CarCard key={car.id} car={car} studio={studio} compare />)}
      </div>
      {sorted.length === 0 ? (
        <div className="panel empty">
          <p>{savedOnly && saved.length === 0 ? "You have not saved any vehicles yet. Use the heart on a vehicle to save it." : "No vehicles match your search."}</p>
          <button type="button" className="btn btn-ghost" onClick={reset}>Reset all</button>
        </div>
      ) : null}

      {compared.length ? (
        <div className="compare-bar">
          <span className="small">{compared.length} of 3 selected: {compared.map((c) => c.name).join(", ")}</span>
          <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button type="button" className="text-link" onClick={comparison.clear}>Clear</button>
            <button type="button" className="btn btn-accent" disabled={compared.length < 2} onClick={() => sheet.current?.showModal()}>{compared.length < 2 ? "Pick one more" : "Compare"}</button>
          </span>
        </div>
      ) : null}

      <dialog ref={drawer} className="drawer" aria-label="Filters" onClick={(e) => e.target === drawer.current && drawer.current.close()}>
        <div className="dialog-body">
          <div className="dialog-head">
            <h2>Filters</h2>
            <button type="button" className="icon-btn" aria-label="Close filters" onClick={() => drawer.current?.close()}><X size={18} aria-hidden /></button>
          </div>
          {controls}
          <button type="button" className="btn btn-accent" onClick={() => drawer.current?.close()}>Show {sorted.length} {sorted.length === 1 ? "vehicle" : "vehicles"}</button>
          <button type="button" className="btn btn-ghost" onClick={reset}>Reset all</button>
        </div>
      </dialog>

      <dialog ref={sheet} className="sheet" aria-label="Compare vehicles">
        <div className="dialog-body">
          <div className="dialog-head">
            <h2>Compare</h2>
            <button type="button" className="icon-btn" aria-label="Close comparison" onClick={() => sheet.current?.close()}><X size={18} aria-hidden /></button>
          </div>
          <table className="num">
            <thead>
              <tr><th />{compared.map((c) => <th key={c.id} scope="col"><Link to={"/car/" + c.id}>{c.name}</Link></th>)}</tr>
            </thead>
            <tbody>
              {([["Price", (c: Car) => fmtPrice(c.price)], ["Year", (c: Car) => c.year], ["Mileage", (c: Car) => c.km.toLocaleString() + " km"], ["Body", (c: Car) => c.type], ["Fuel", (c: Car) => c.fuel], ["Gearbox", (c: Car) => c.gear], ["Colour", (c: Car) => c.color]] as const).map(([label, value]) => (
                <tr key={label}><th scope="row">{label}</th>{compared.map((c) => <td key={c.id}>{value(c)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </dialog>
      </div>
    </main>
  );
}
