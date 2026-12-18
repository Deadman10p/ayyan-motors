import dayLot from "../assets/lot-day.jpg";
import nightLot from "../assets/lot-night.jpg";
import { Link } from "react-router-dom";

export default function SplashScreen() {
  const dark = false;

  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: dark ? "#070a12" : "#dfe7ee",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Day/night background cross-fade */}
      <div style={{
        position: "absolute",
        inset: 0,
        zIndex: 0,
        backgroundImage: `url(${dayLot}), url(${nightLot})`,
        backgroundSize: "cover",
        backgroundPosition: "0 0",
        transition: `opacity 1.5s ease ${dark ? "" : "0s"}`,
        opacity: dark ? 1 : 0,
      }}>
        <img
          src={dayLot}
          alt="Ayyan lot daytime"
          style={{ width: "100%", height: "100%", objectFit: "cover" }}
        />
        <img
          src={nightLot}
          alt="Ayyan lot nighttime"
          style={{ width: "100%", height: "100%", objectFit: "cover", opacity: dark ? 1 : 0 }}
        />
      </div>

      {/* Logo splash */}
      <div style={{
        position: "absolute",
        top: 40,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 10,
      }}>
        <img
          src="/logo.svg"
          alt="Ayyan Motors logo"
          height={80}
          width={80}
        />
      </div>

      {/* Main content */}
      <div style={{
        position: "relative",
        zIndex: 10,
        textAlign: "center",
        color: dark ? "#f3f1ea" : "#14161a",
      }}>
        <h1 style={{
          fontSize: "clamp(40px,8vw,72px)",
          margin: "0 0 12px",
          fontFamily: "var(--serif)",
          lineHeight: 0.98,
        }}>
          Ayyan Motors
        </h1>
        <p style={{
          fontSize: 20,
          margin: "0 0 32px",
          maxWidth: 600,
          lineHeight: 1.5,
        }}>
          Professional car marketplace with verified sellers, live auctions,
          and one lot — day and night.
        </p>
        <div style={{
          display: "flex",
          gap: 24,
          justifyContent: "center",
          flexWrap: "wrap",
        }}>
          <Link
            to="/showroom"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "14px 28px",
              fontSize: 16,
              fontWeight: 600,
              borderRadius: 999,
              background: "var(--accent)",
              color: "#fff",
            }}
          >
            Browse Showroom
            <svg
              width={17}
              height={17}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
            >
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </Link>
          <Link
            to="/about"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "14px 28px",
              fontSize: 16,
              fontWeight: 600,
              border: "1px solid currentColor",
              borderRadius: 999,
              color: dark ? "#14161a" : "#f3f1ea",
            }}
          >
            About Us
            <svg
              width={17}
              height={17}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden
            >
              <circle cx="12" cy="12" r="10" />
              <path d="m8 14 4 4 4-4" />
            </svg>
          </Link>
        </div>
      </div>
    </div>
  );
}