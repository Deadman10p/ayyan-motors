import { useEffect, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Coins, LogOut, Menu, Moon, ShoppingBasket, Sun, X } from "lucide-react";
import { CURRENCIES, useApp } from "../context/AppContext";

const links = [
  { to: "/vehicles", label: "Vehicles" },
  { to: "/showroom", label: "Showroom" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/accessories", label: "Accessories" },
  { to: "/auctions", label: "Auctions" },
  { to: "/feedback", label: "Feedback" },
  { to: "/about", label: "About" },
];

export default function Navbar() {
  const { dark, toggleDark, currency, setCurrency, signedIn, signOut, name, cartCount, user, showToast } = useApp();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const onScroll = () => setCompact(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={compact ? "site-header is-compact" : "site-header"}>
      <div className="wrap">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <nav className="site-nav glass liquid-glass" aria-label="Main" style={{ flex: 1, backdropFilter: "blur(1px) saturate(1.8) contrast(1.02)", WebkitBackdropFilter: "blur(1px) saturate(1.8) contrast(1.02)", background: "rgba(255,255,255,.2)", boxShadow: "inset 0 1px 1px rgba(255,255,255,.3), inset 0 -1px 1px rgba(255,255,255,.1), 0 8px 24px rgba(0,0,0,.18)" }}>
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, letterSpacing: ".02em", fontSize: 17 }}>
            <img src="/logo.svg" alt="Ayyan Motors" height={32} width={32} style={{ display: "block" }} /> AYYAN <span style={{ color: "var(--accent)" }}>MOTORS</span>
          </Link>

          <div style={{ display: "flex", gap: 16, marginLeft: "auto", color: dark ? "#000" : "var(--ink)" }} className="nav-links">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to}>{l.label}</NavLink>
            ))}
            {user?.role === "admin" ? (
              <NavLink to="/admin">Admin</NavLink>
            ) : null}
          </div>
          <div className="nav-glow" style={{ position: "absolute", inset: 0, borderRadius: "inherit", pointerEvents: "none", zIndex: 0, background: "radial-gradient(120% 140% at 24% 18%, rgba(255,255,255,.18), rgba(255,255,255,.04) 60%, rgba(0,0,0,.06))", boxShadow: "inset 0 1px 1px rgba(255,255,255,.24), inset 0 -1px 1px rgba(255,255,255,.06)" }} />

          <div className="nav-actions" style={{ display: "flex", alignItems: "center", gap: 8, marginLeft: 6 }}>
            <label className="visually-hidden" htmlFor="cur">Currency</label>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }} title="Currency">
              <Coins size={15} aria-hidden />
              <select
                id="cur"
                value={currency.code}
                onChange={(e) => {
                  const c = CURRENCIES.find((x) => x.code === e.target.value) || CURRENCIES[0];
                  setCurrency(c);
                  showToast("Prices now shown in " + c.code + ".");
                }}
                style={{ background: "transparent", border: "none", fontWeight: 600, cursor: "pointer", maxWidth: 86 }}
              >
                {CURRENCIES.map((c) => (<option key={c.code} value={c.code}>{c.code}</option>))}
              </select>
            </span>

            <button type="button" onClick={toggleDark} aria-label={dark ? "Switch to daytime" : "Switch to night"} title={dark ? "Daytime" : "Night"} style={{ background: "transparent", border: "1px solid var(--line)", borderRadius: 12, width: 36, height: 36, display: "grid", placeItems: "center", cursor: "pointer", flexShrink: 0 }}>
              {dark ? <Sun size={17} aria-hidden style={{ width: 17, height: 17 }} /> : <Moon size={17} aria-hidden style={{ width: 17, height: 17 }} />}
            </button>

            <button type="button" onClick={() => navigate("/accessories")} aria-label="Basket" style={{ background: "transparent", border: "1px solid var(--line)", borderRadius: 12, width: 36, height: 36, display: "grid", placeItems: "center", cursor: "pointer", position: "relative" }}>
              <ShoppingBasket size={17} aria-hidden />
              {cartCount > 0 ? (
                <span className="num" style={{ position: "absolute", top: -6, right: -6, background: "var(--accent)", color: "#fff", fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "1px 6px" }}>{cartCount}</span>
              ) : null}
            </button>

            {signedIn ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                <button type="button" className="btn btn-ghost" style={{ padding: "8px 14px", borderRadius: 12 }} title="Open your dashboard" onClick={() => navigate("/dashboard")}>
                  {name || "My account"}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Sign out"
                  title="Sign out"
                  onClick={() => { void signOut().then(() => showToast("Signed out.")); }}
                >
                  <LogOut size={17} aria-hidden />
                </button>
              </span>
            ) : (
              <button type="button" className="btn btn-accent" style={{ padding: "8px 16px", borderRadius: 12 }} onClick={() => navigate("/login")}>
                Sign in
              </button>
            )}

          </div>
        </nav>
        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen((o) => !o)}
          style={{ background: "transparent", border: "1px solid var(--line)", borderRadius: 12, width: 44, height: 44, display: "none", alignItems: "center", justifyContent: "center", cursor: "pointer", flexShrink: 0 }}
          className="menu-btn"
        >
          {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
        </button>
        </div>

        <style>{`@media (max-width: 480px){ nav[aria-label=Main]{ gap:6px !important; } nav[aria-label=Main] > a{ font-size:13px !important; gap:4px !important; white-space:nowrap; flex-shrink:0; } #cur{ max-width:54px !important; font-size:13px; } .menu-btn{ padding:0; width:28px; } .nav-actions{ gap:4px !important; margin-left:auto !important; } .nav-actions svg.lucide-coins, .nav-actions button[aria-label=Basket]{ display:none !important; } .nav-actions .btn{ padding:6px 10px !important; min-height:36px; white-space:nowrap; font-size:13px; } .nav-actions .icon-btn{ width:36px; height:36px; } } @media (max-width: 360px){ nav[aria-label=Main] > a{ font-size:0 !important; } }`}</style>

        {open ? (
          <nav className="nav-menu" aria-label="Mobile" style={{ marginTop: 8, padding: 16, display: "flex", flexDirection: "column", gap: 4 }}>
            {links.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} style={{ padding: "10px 8px", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>{l.label}</Link>
            ))}
            {signedIn ? (
              <Link to="/dashboard" onClick={() => setOpen(false)} style={{ padding: "10px 8px", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>My dashboard</Link>
            ) : (
              <>
                <Link to="/login" onClick={() => setOpen(false)} style={{ padding: "10px 8px", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>Sign in</Link>
                <Link to="/signup" onClick={() => setOpen(false)} style={{ padding: "10px 8px", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>Create account</Link>
              </>
            )}
            {user?.role === "admin" ? (
              <Link to="/admin" onClick={() => setOpen(false)} style={{ padding: "10px 8px", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>Admin</Link>
            ) : null}
            <Link to="/terms" onClick={() => setOpen(false)} style={{ padding: "10px 8px", fontWeight: 600 }}>Terms and Conditions</Link>
          </nav>
        ) : null}
      </div>
    </header>
  );
}
