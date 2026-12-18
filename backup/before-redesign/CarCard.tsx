import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import type { Car } from "../data";

export default function CarCard({ car }: { car: Car }) {
  const { fmtPrice } = useApp();
  return (
    <Link to={"/car/" + car.id} className="car-card" style={{ display: "block", textDecoration: "none" }}>
      <div style={{ position: "relative", borderRadius: 16, overflow: "hidden" }}>
        <img
          className="cover"
          src={car.gallery[0].src}
          alt={car.name}
          style={{ width: "100%", objectFit: "cover", display: "block" }}
        />
        <div
          style={{
            position: "absolute",
            top: 10,
            left: 10,
            display: "flex",
            gap: 6,
            fontSize: 11,
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.05em",
          }}
        >
          {car.badge ? (
            <span
              style={{
                background: "rgba(255,255,255,.2)",
                padding: "2px 6px",
                borderRadius: 8,
              }}
            >
              {car.badge}
            </span>
          ) : null}
          {!car.stock ? (
            <span
              style={{
                background: "rgba(255,255,255,.2)",
                padding: "2px 6px",
                borderRadius: 8,
              }}
            >
              No longer in stock
            </span>
          ) : null}
        </div>
      </div>
      <div className="body" style={{ padding: 16 }}>
        <p className="muted" style={{ fontSize: 12, margin: "0 0 8px", color: "rgba(255,255,255,.6)" }}>
          {car.year} · {car.km.toLocaleString()} km · {car.fuel} · {car.gear}
        </p>
        <h3
          style={{
            fontSize: 18,
            margin: "0 0 4px",
            fontFamily: "var(--serif)",
            lineHeight: 1.3,
          }}
        >
          {car.name}
        </h3>
        <p
          style={{
            margin: "0 0 4px",
            fontWeight: 800,
            fontSize: 16,
            color: "var(--accent)",
          }}
          className="num"
        >
          {fmtPrice(car.price)}
        </p>
        {car.oldPrice && (
          <p
            style={{
              textDecoration: "line-through",
              fontWeight: 500,
              fontSize: 13,
              marginLeft: 4,
              color: "rgba(255,255,255,.5)",
            }}
          >
            {fmtPrice(car.oldPrice)}
          </p>
        )}
        <p className="muted" style={{ fontSize: 11, margin: 0, color: "rgba(255,255,255,.5)" }}>
          {car.seller} · {car.sellerType}
        </p>
      </div>
    </Link>
  );
}