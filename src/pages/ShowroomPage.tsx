import { Link, useNavigate } from "react-router-dom";
import { Search } from "lucide-react";
import { usePublishedVehicles } from "../adminStore";
import { useApp } from "../context/AppContext";
import CarCard from "../components/CarCard";

export default function ShowroomPage() {
  const {dark} = useApp();
  const navigate = useNavigate();
  const cars = usePublishedVehicles();
  const groups = [
    ["Trucks and SUVs",cars.filter(c=>["Truck","SUV"].includes(c.type))],
    ["Vans and ambulances",cars.filter(c=>["Van","Ambulance"].includes(c.type))],
    ["Other vehicles",cars.filter(c=>!["Truck","SUV","Van","Ambulance"].includes(c.type))]
  ] as const;
  return <main className="wrap page">
    <section className="motor-banner">
      <img src={dark?"/cars-hero/gwagon-night.jpg":"/cars-hero/gwagon-day.jpg"} alt=""/>
      <div><p className="motor-label">Ayyan Motors · Kampala</p><h1 className="page-title">The <em>showroom.</em></h1>
        <p>Explore each collection, then open a vehicle to see its photos and specifications.</p>
        <Link className="btn btn-ghost" to="/vehicles">View inventory</Link></div>
    </section>
    <form className="motor-search" onSubmit={e=>{
      e.preventDefault();
      const query = new URLSearchParams();
      new FormData(e.currentTarget).forEach((value,key)=>{if(value)query.set(key,String(value))});
      navigate("/vehicles?"+query.toString(),{state:{showroom:true}});
    }}>
      {(["make","type","fuel"] as const).map((key,i)=><label key={key}>{["Make","Body type","Fuel"][i]}
        <select className="field" name={key}><option value="">Any</option>
        {Array.from(new Set(cars.map(c=>c[key]))).sort().map(v=><option key={v}>{v}</option>)}</select></label>)}
      <button className="btn btn-accent"><Search size={17}/>Search vehicles</button>
    </form>
    {groups.map(([title,items])=>items.length>0&&<section key={title} className="collection">
      <h2>{title}</h2><div className="grid-cars">{items.map(c=><CarCard key={c.id} car={c}/>)}</div>
    </section>)}
  </main>;
}
