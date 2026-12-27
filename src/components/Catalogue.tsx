import { useLayoutEffect, useRef, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUpRight, LayoutGrid, Rows2, Search, SlidersHorizontal, X } from "lucide-react";
import { useCatalogueStatus } from "../adminStore";
import { useApp } from "../context/AppContext";
import { usePreference } from "../preferences";
import Studio from "./Studio";
import "./catalogue.css";

export type Entry = {
  id: number | string;
  name: string;
  subtitle: string;
  watermark: string;
  art?: number;
  photo?: string;
  price?: number;
  facts: [string, ReactNode][];
  action: { to: string } | { href: string } | { open: () => void };
  tools?: ReactNode;
  attributes: Record<string, string>;
  year?: number;
  km?: number;
  keywords?: string;
  saved?: boolean;
};
type Group = {key: string; label: string; checks?: boolean};
type Filters = {
  selected: Record<string, string[]>;
  search?: string;
  min?: number;
  max?: number;
  year?: number;
  km?: number;
  saved?: boolean;
};
const empty: Filters = {selected:{}};
const distinct = (values: string[]) => [...new Set(values.filter(Boolean))].sort();

function PriceRange({prices, filters, change}: {
  prices: number[]; filters: Filters; change: (f: Partial<Filters>) => void;
}) {
  const {currency} = useApp();
  const display = (price: number) => Math.round(price * currency.rate);
  const values = prices.map(display);
  const start = Math.min(...values);
  const end = Math.max(...values);
  if (!values.length || start === end) return null;
  const lower = filters.min == null ? start : display(filters.min);
  const upper = filters.max == null ? end : display(filters.max);
  const bins = Array<number>(Math.min(26,Math.max(10,values.length*2))).fill(0);
  const percent = (v:number) => Math.max(0, Math.min(1,(v-start)/(end-start)));
  for (const price of values) bins[Math.round(percent(price)*(bins.length-1))]++;
  const peak = Math.max(...bins);
  return <section className="shop-range">
    <h3>Price · {currency.code}</h3>
    <div className="shop-graph">
      {bins.map((n,i) => {
        const position = i/(bins.length-1);
        return <i key={i} style={{height: (n ? 15+Math.min(85,peak*36)*n/peak : 7)+"%"}}
          className={n && position >= percent(lower) && position <= percent(upper) ? "filled" : ""}/>;
      })}
      <span style={{left:percent(lower)*100+"%",right:(1-percent(upper))*100+"%"}}/>
      <input type="range" aria-label="Minimum price slider" min={start} max={end} value={lower}
        style={{zIndex:lower >= end ? 2 : 1}}
        onChange={e=>change({min:Math.min(+e.target.value, Math.max(upper,start))/currency.rate})}/>
      <input type="range" aria-label="Maximum price slider" min={start} max={end} value={upper}
        onChange={e=>change({max:Math.max(+e.target.value, Math.min(lower,end))/currency.rate})}/>
    </div>
    <div className="shop-bounds">
      {(["min","max"] as const).map(key=><label key={key}>{currency.symbol}
        <input aria-label={key==="min"?"Minimum price":"Maximum price"} inputMode="numeric"
          placeholder={(key==="min"?start:end).toLocaleString("en-US")}
          value={filters[key]==null ? "" : display(filters[key]).toLocaleString("en-US")}
          onChange={e=>{
            const n = e.target.value.replace(/\D/g,"").slice(0,12);
            change({[key]:n ? Number(n)/currency.rate : undefined});
          }}/>
      </label>)}
    </div>
    {lower>upper && <small>Check the price range.</small>}
  </section>;
}

function Card({item}: {item: Entry}) {
  const {fmtPrice} = useApp();
  const {action,name,art,photo} = item;
  const arrow = <ArrowUpRight size={17} aria-hidden/>;
  return <article className="shop-card">
    <div className="shop-top">
      <div><h2>{name}</h2><small>{item.subtitle}</small></div>
      <strong>{item.price == null ? "Enquire" : fmtPrice(item.price)}</strong>
      {"to" in action ? <Link className="shop-open" aria-label={"View "+name} to={action.to}>{arrow}</Link>
        : "href" in action ? <a className="shop-open" aria-label={"Ask about "+name+" on WhatsApp"} href={action.href} target="_blank" rel="noopener noreferrer">{arrow}</a>
        : <button className="shop-open" aria-label={"View "+name} onClick={action.open}>{arrow}</button>}
    </div>
    <div className="shop-media">
      {art != null ? <Studio index={art} label={item.watermark}/> :
        photo ? <img src={photo} alt="" loading="lazy"/> : <span>{item.watermark}</span>}
      {item.tools && <div className="shop-actions">{item.tools}</div>}
    </div>
    <dl className="shop-stats">
      {item.facts.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  </article>;
}

export default function Catalogue({title, items, groups, tools, children, note, vehicle=false}:{
  title:string; items:Entry[]; groups:Group[]; tools?:ReactNode; children?:ReactNode; note?:ReactNode; vehicle?:boolean;
}) {
  const status = useCatalogueStatus();
  const drawer = useRef<HTMLDialogElement>(null);
  const {currency} = useApp();
  const [filters,setFilters] = usePreference<Filters>("browse-"+title,empty);
  const [sort,setSort] = usePreference("sort-"+title,"featured");
  const [rows,setRows] = usePreference("rows",false);
  const location = useLocation();
  const navigate = useNavigate();
  useLayoutEffect(()=>{
    if (!vehicle || (!location.state?.showroom && !location.search)) return;
    const params = new URLSearchParams(location.search);
    const selected: Filters["selected"] = {};
    for (const key of ["make","type","fuel","gear","model"]) {
      const value = params.get(key);
      if (value) selected[key]=[value];
    }
    setFilters({selected,saved:params.get("saved")==="1"});
    navigate(location.pathname,{replace:true,state:null});
  },[location,navigate,setFilters,vehicle]);

  const change = (patch:Partial<Filters>) => setFilters(f=>({...f,...patch}));
  const toggle = (key:string,value:string) => {
    const current = filters.selected[key] || [];
    const next = current.includes(value) ? current.filter(v=>v!==value) : [...current,value];
    change({selected:{...filters.selected,[key]:next}});
  };
  const reset = () => setFilters(empty);
  const prices = items.flatMap(i=>i.price == null ? [] : [i.price]);
  const term = filters.search?.trim().toLowerCase();
  const list = items.filter(i => {
    if (filters.saved && !i.saved) return false;
    if (filters.year && (i.year ?? 0)<filters.year) return false;
    if (filters.km && (i.km ?? 0)>filters.km) return false;
    if (i.price!=null) {
      const value = Math.round(i.price*currency.rate);
      if (filters.min!=null && value<Math.round(filters.min*currency.rate)) return false;
      if (filters.max!=null && value>Math.round(filters.max*currency.rate)) return false;
    }
    if (term && ![i.name,i.subtitle,i.keywords,...Object.values(i.attributes)].join(" ").toLowerCase().includes(term)) return false;
    return Object.entries(filters.selected).every(([key,choices])=>!choices.length || choices.includes(i.attributes[key]));
  }).sort((a,b)=>{
    if (sort==="low") return (a.price??0)-(b.price??0);
    if (sort==="high") return (b.price??0)-(a.price??0);
    if (sort==="new") return (b.year??0)-(a.year??0);
    if (sort==="km") return (a.km??0)-(b.km??0);
    if (sort==="name") return a.name.localeCompare(b.name);
    return 0;
  });
  const count = Object.values(filters.selected).flat().length +
    [filters.min, filters.max, filters.km, filters.year].filter(v=>v!=null).length + Number(!!filters.saved);
  const search = <label className="shop-search"><Search size={16}/>
    <input type="search" placeholder="Search…" aria-label={"Search "+title.toLowerCase()}
      value={filters.search||""} onChange={e=>change({search:e.target.value})}/>
  </label>;
  const controls = <>
    {groups.map(({key,label,checks},index)=>{
      const values = distinct(items.map(i=>i.attributes[key]));
      const selected = filters.selected[key] || [];
      return <div className="shop-facet" key={key}>
        {!!values.length && <section aria-label={label}>
          <h3>{label}</h3>
          <div className={checks?"shop-checks":"shop-chips"}>
            {values.map(v=>checks ?
              <label key={v}><input type="checkbox" checked={selected.includes(v)} onChange={()=>toggle(key,v)}/>{v}</label> :
              <button key={v} aria-pressed={selected.includes(v)} onClick={()=>toggle(key,v)}>{v}</button>)}
          </div>
        </section>}
        {!index && <PriceRange prices={prices} filters={filters} change={change}/>}
      </div>;
    })}
    {vehicle && <div className="shop-selects">
      <label>Year from<select value={filters.year??""} onChange={e=>change({year:Number(e.target.value)||undefined})}>
        <option value="">Any</option>{distinct(items.map(i=>String(i.year))).map(y=><option key={y}>{y}</option>)}
      </select></label>
      <label>Max mileage<select value={filters.km??""} onChange={e=>change({km:Number(e.target.value)||undefined})}>
        <option value="">Any</option>{[25000,50000,100000,150000,200000,250000].map(n=><option key={n} value={n}>{n.toLocaleString()} km</option>)}
      </select></label>
    </div>}
  </>;
  const active = count>0 || !!filters.search;
  return <div className="shop-layout">
    <aside className="shop-side" aria-label="Filters">
      <div className="shop-heading"><SlidersHorizontal size={19}/> Filters
        {active && <button className="text-link" onClick={reset}>Reset</button>}
      </div>
      {search}{controls}
    </aside>
    <div className="shop-results">
      <div className="shop-heading">
        <h1>{title} <span aria-live="polite">({list.length})</span></h1>
        {tools}
        <div className="shop-options">
          {vehicle && <button className="shop-saved" aria-pressed={!!filters.saved} onClick={()=>change({saved:!filters.saved})}>Saved</button>}
          <label className="shop-sort"><select aria-label="Sort by" value={sort} onChange={e=>setSort(e.target.value)}>
            <option value="featured">{prices.length?"Featured":"Suggested"}</option>
            {prices.length>0 && <><option value="low">Lowest price</option><option value="high">Highest price</option></>}
            {vehicle && <><option value="new">Newest year</option><option value="km">Lowest mileage</option></>}
            <option value="name">Name A–Z</option>
          </select><ArrowDown size={14}/></label>
          <button aria-label="Grid view" aria-pressed={!rows} onClick={()=>setRows(false)}><LayoutGrid size={16}/></button>
          <button aria-label="List view" aria-pressed={rows} onClick={()=>setRows(true)}><Rows2 size={16}/></button>
        </div>
      </div>
      <div className="shop-mobile">{search}
        <button onClick={()=>drawer.current?.showModal()}><SlidersHorizontal size={16}/> Filters {count||""}</button>
      </div>
      {note}
      {active && <div className="shop-active">
        {filters.year && <button onClick={()=>change({year:undefined})}>From {filters.year} <X size={13}/></button>}
        {filters.km && <button onClick={()=>change({km:undefined})}>Up to {filters.km.toLocaleString()} km <X size={13}/></button>}
        {(["min","max"] as const).map(key=>filters[key]!=null && <button key={key} onClick={()=>change({[key]:undefined})}>{key==="min"?"From":"Up to"} {currency.symbol}{Math.round(filters[key]*currency.rate).toLocaleString()} <X size={13}/></button>)}
        {Object.entries(filters.selected).flatMap(([key,choices])=>choices.map(v=>
          <button key={key+v} aria-label={"Remove filter "+v} onClick={()=>toggle(key,v)}>{v} <X size={13}/></button>))}
        <button className="text-link" onClick={reset}>Reset all</button>
      </div>}
      {list.length ? <div className={rows?"shop-grid shop-rows":"shop-grid"}>
        {list.map(i=><Card key={i.id} item={i}/>)}
      </div> : <div className="shop-empty" role="status">
        {status==="loading" ? "Loading…" : status==="error" ? <>Unable to load listings. <button className="text-link" onClick={()=>window.location.reload()}>Try again</button></>
          : filters.saved && !items.some(i=>i.saved) ? "Tap the heart on a vehicle to save it here." :
          active ? "No matches. Try a different search or reset the filters." : "No listings yet."}
      </div>}
      {children}
    </div>
    <dialog ref={drawer} className="drawer" aria-label="Filters">
      <div className="dialog-body">
        <div className="dialog-head"><h2>Filters</h2><button className="icon-btn" aria-label="Close filters" onClick={()=>drawer.current?.close()}><X size={18}/></button></div>
        {controls}
        <div className="shop-apply"><button className="text-link" onClick={reset}>Reset all</button>
          <button className="btn btn-accent" onClick={()=>drawer.current?.close()}>Show results ({list.length})</button>
        </div>
      </div>
    </dialog>
  </div>;
}
