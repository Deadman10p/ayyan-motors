import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { X } from "lucide-react";
import { useApp } from "../context/AppContext";

const navLinks = [
  { to: "/vehicles", label: "Vehicles" },
  { to: "/showroom", label: "Showroom" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/accessories", label: "Accessories" },
  { to: "/auctions", label: "Auctions" },
  { to: "/feedback", label: "Feedback" },
  { to: "/about", label: "About" },
  { to: "/terms", label: "Terms and Conditions" },
];

export function Sidebar() {
  const { signedIn } = useApp();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const accountLinks = signedIn
    ? [{ to: "/dashboard", label: "My dashboard" }]
    : [
        { to: "/login", label: "Sign in" },
        { to: "/signup", label: "Create account" },
      ];
  const links = [...navLinks, ...accountLinks];

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      {/* Custom hamburger button - always visible on non-landing pages */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        style={{
          position: "fixed",
          top: compact ? 16 : 24,
          left: 16,
          zIndex: 60,
          width: 40,
          height: 40,
          display: "grid",
          placeItems: "center",
          background: "var(--nav)",
          border: "1px solid var(--line)",
          borderRadius: 12,
          cursor: "pointer",
          backdropFilter: "blur(14px) saturate(1.4)",
          WebkitBackdropFilter: "blur(14px) saturate(1.4)",
          transition: "top 220ms var(--ease-out)",
        }}
      >
        {/* Custom hamburger icon */}
        <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <span style={{ display: "block", width: 18, height: 2, background: "var(--ink)", borderRadius: 1 }} />
          <span style={{ display: "block", width: 14, height: 2, background: "var(--ink)", borderRadius: 1 }} />
          <span style={{ display: "block", width: 18, height: 2, background: "var(--ink)", borderRadius: 1 }} />
        </span>
      </button>

      {/* Backdrop */}
      {open ? (
        <div
          onClick={() => setOpen(false)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,.35)",
            zIndex: 90,
          }}
        />
      ) : null}

      {/* Sidebar panel */}
      <aside
        className="glass"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          width: 260,
          transform: open ? "translateX(0)" : "translateX(-100%)",
          transition: "transform 320ms var(--ease-out)",
          backdropFilter: "blur(18px) saturate(1.5)",
          WebkitBackdropFilter: "blur(18px) saturate(1.5)",
          background: "linear-gradient(135deg, #ffffff3d, #ffffff12)",
          borderRight: "1px solid #ffffff61",
          boxShadow: open ? "4px 0 24px rgba(0,0,0,.18)" : "none",
          zIndex: 100,
          padding: 20,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <span style={{ fontWeight: 800, fontSize: 15, letterSpacing: ".02em" }}>AYAN MOTORS</span>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
            style={{
              background: "transparent",
              border: "none",
              cursor: "pointer",
              padding: 4,
            }}
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              style={{
                padding: "10px 12px",
                fontWeight: 500,
                fontSize: 14,
                borderRadius: 8,
                transition: "background 140ms var(--ease-out)",
              }}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </aside>
    </>
  );
}