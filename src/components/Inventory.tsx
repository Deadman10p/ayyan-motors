import { useRef } from "react";
import { Link } from "react-router-dom";
import { Heart, Share2, Columns2, X } from "lucide-react";
import { usePreference } from "../preferences";
import { useApp } from "../context/AppContext";
import { comparison as dealerComparison, marketplaceComparison, favourites } from "../store";
import { shareVehicle } from "../shareVehicle";
import { usePublishedVehicles, useCatalogueStatus } from "../adminStore";
import type { Car } from "../data";
import Catalogue, {type Entry} from "./Catalogue";

const illustrations: Record<string,[number,string]> = {
  "mercedes-g-class-2020":[0,"gclass"], "ford-raptor-2025":[1,"raptor"],
  "toyota-chr-2018":[2,"chr"], "toyota-hiace-2018":[3,"hiace"], "toyota-hich-medic":[4,"ambulance"]
};

function illustration(car:Car) {
  const pair = illustrations[car.id];
  return pair && car.gallery[0]?.src==="/images/cars/"+pair[1]+"-1.jpg" ? pair[0] : undefined;
}

export default function Inventory({market=false}: {market?:boolean}) {
  const vehicles = usePublishedVehicles();
  const { fmtPrice, showToast } = useApp();
  const [studio,setStudio] = usePreference("studio",true,"localStorage");
  const saved = favourites.use();
  const comparison = market ? marketplaceComparison : dealerComparison;
  const picked = comparison.use();
  const status = useCatalogueStatus();
  const sheet = useRef<HTMLDialogElement>(null);
  const cars = vehicles.filter(v => market ? v.source === "marketplace" && v.stock : v.source !== "marketplace");
  if (market && !cars.length) return <section className="market-empty">
    <p className="motor-label">Marketplace</p>
    <h1 className="page-title" aria-live="polite">{status === "loading" ? "Loading listings…" :
      status === "ready" ? "No vehicles listed yet" : "Listings are unavailable"}</h1>
    <p className="muted">{status === "ready" ? "Cars from approved private sellers will appear here." : "Check back in a moment."}</p>
    <Link className="btn btn-ghost" to="/vehicles">Browse Ayyan vehicles</Link>
  </section>;
  const compared = cars.filter(c=>picked.includes(c.id));
  const items = cars.slice().sort((a,b)=>
    Number(b.stock)-Number(a.stock) || Number(b.featured)-Number(a.featured) ||
    (illustration(a)??99)-(illustration(b)??99)
  ).map((c):Entry=>{
    const seller = c.seller==="Ayan Motors" ? "Ayyan Motors" : c.seller;
    const art = studio ? illustration(c) : undefined;
    const status = c.stock ? "In stock" : c.availability==="reserved" ? "Reserved" : "Out of stock";
    const liked = saved.includes(c.id);
    const selected = picked.includes(c.id);
    return {
      id:c.id, name:c.name.endsWith(" "+c.year) ? c.name.slice(0,-5) : c.name,
      subtitle:[market ? seller : c.fuel, market ? c.fuel : c.type, !c.stock ? status : art!=null ? "Illustration" : ""].filter(Boolean).join(" · "),
      price:c.price, photo:c.gallery[0]?.src || c.image, art, watermark:c.model,
      facts:[["Year",c.year],["Mileage",c.km.toLocaleString("en-US")+" km"],["Transmission",c.gear]],
      year:c.year, km:c.km, keywords:[c.name,seller,c.color].join(" "), saved:liked,
      attributes:{fuel:c.fuel,make:c.make,type:c.type,model:c.model,gear:c.gear,seller:c.sellerType,status},
      action:{to:"/car/"+encodeURIComponent(c.id)},
      tools:<>
        <button aria-label={"Save "+c.name} title="Save" aria-pressed={liked} onClick={()=>favourites.toggle(c.id)}>
          <Heart size={16} fill={liked?"currentColor":"none"}/>
        </button>
        <button aria-label={"Compare "+c.name} title="Compare" aria-pressed={selected} onClick={()=>comparison.toggle(c.id)}><Columns2 size={16}/></button>
        <button aria-label={"Share "+c.name} title="Share" onClick={()=>shareVehicle(c,showToast)}><Share2 size={16}/></button>
      </>
    };
  });
  return <Catalogue title={market?"Marketplace":"Vehicles"} items={items} vehicle
    groups={[
      {key:"fuel",label:"Fuel type"}, {key:"make",label:"Brands",checks:true},
      ...(market ? [{key:"seller",label:"Seller type"}] : []),
      {key:"type",label:"Body type"}, {key:"model",label:"Model",checks:true},
      {key:"gear",label:"Transmission"}, {key:"status",label:"Availability"}
    ]}
    tools={<>
      {market && <button className="shop-sell" onClick={()=>document.getElementById("sell-h")?.scrollIntoView()}>List your vehicle</button>}
      {!market && <label className="shop-photo"><input type="checkbox" checked={!studio} onChange={e=>setStudio(!e.target.checked)}/>Real photos</label>}
    </>}>
      {compared.length ? (
        <div className="compare-bar">
          <span className="small">{compared.length} of 3 selected: {compared.map((c) => c.name).join(", ")}</span>
          <span style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <button type="button" className="text-link" onClick={comparison.clear}>Clear</button>
            <button type="button" className="btn btn-accent" disabled={compared.length < 2} onClick={() => sheet.current?.showModal()}>{compared.length < 2 ? "Pick one more" : "Compare"}</button>
          </span>
        </div>
      ) : null}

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
  </Catalogue>;
}
