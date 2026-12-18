import { Link } from "react-router-dom";
import { usePublishedVehicles } from "../adminStore";
import { useApp } from "../context/AppContext";

/* Collections are grouped by body type only, so every grouping is a fact. */
const collections = [
  { title: "Trucks and SUVs", types: ["Truck", "SUV"] },
  { title: "Vans and ambulance", types: ["Van", "Ambulance"] },
];

export default function ShowroomPage() {
  const { fmtPrice } = useApp();
  const salesCars = usePublishedVehicles();
  return (
    <main className="wrap page">
      <h1 className="page-title">Showroom</h1>
      <p className="muted page-intro">A closer look at what Ayyan Motors has for sale. To search and compare, use the <Link to="/vehicles" className="text-link">vehicle catalogue</Link></p>

      {collections.map((group) => {
        const cars = salesCars.filter((c) => group.types.includes(c.type));
        return cars.length ? (
          <section key={group.title} className="collection">
            <h2>{group.title}</h2>
            {cars.map((c) => (
              <article key={c.id} className="feature">
                <Link to={"/car/" + c.id} tabIndex={-1} aria-hidden><img src={c.image} alt="" loading="lazy" /></Link>
                <div>
                  <h3>{c.name}</h3>
                  <p className="muted num">{c.year} · {c.km.toLocaleString()} km · {c.fuel} · {c.color}</p>
                  <p className="feature__price num">{fmtPrice(c.price)}</p>
                  <Link to={"/car/" + c.id} className="btn btn-ghost">See all {c.gallery.length} photos</Link>
                </div>
              </article>
            ))}
          </section>
        ) : null;
      })}
    </main>
  );
}
