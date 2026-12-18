import React, { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Coins, Menu, Moon, ShoppingBasket, Sun, X } from "lucide-react";
import { CURRENCIES, useApp } from "../context/AppContext";

const links = [
  { to: "/vehicles", label: "Vehicles" },
  { to: "/showroom", label: "Showroom" },
  { to: "/marketplace", label: "Marketplace" },
  { to: "/accessories", label: "Accessories" },
  { to: "/auctions", label: "Auctions" },
  { to: "/about", label: "About" },
];

export default function Navbar() {
  const { dark, toggleDark, currency, setCurrency, signedIn, signIn, signOut, name, cartCount, showToast } = useApp();
  const [open, setOpen] = useState(false);
  const [showSignIn, setShowSignIn] = useState(false);
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const submitSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    const who = email.split("@")[0] || "Driver";
    signIn(who.charAt(0).toUpperCase() + who.slice(1));
    setShowSignIn(false);
    showToast("Signed in. Welcome to Ayan Motors.");
  };

  const linkStyle = ({ isActive }: { isActive: boolean }): React.CSSProperties => ({
    fontSize: 15, fontWeight: isActive ? 700 : 500,
    color: isActive ? "var(--accent)" : "var(--text)",
    padding: "6px 8px",
    borderRadius: 24,
  });

  return (
    <header style={{ position: "fixed", top: 12, left: 0, right: 0, zIndex: 50 }}>
      <div className="wrap">
        <nav className="glass" aria-label="Main" style={{ borderRadius: 28, padding: "8px 10px", display: "flex", alignItems: "center", gap: 14, backdropFilter: "blur(12px)" }}>
          <Link to="/" style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, letterSpacing: ".02em", fontSize: 17 }}>
            <img src="/logo.svg" alt="Ayan Motors" height={22} width={22} style={{ display: "block" }} /> AYAN <span style={{ color: "var(--accent)" }}>MOTORS</span>
          </Link>

          <div style={{ display: "flex", gap: 18, marginLeft: "auto" }} className="nav-links">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} style={linkStyle}>{l.label}</NavLink>
            ))}
          </div>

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

            <button type="button" onClick={toggleDark} aria-label={dark ? "Switch to daytime" : "Switch to night"} title={dark ? "Daytime" : "Night"} style={{ background: "transparent", border: "1px solid var(--line)", borderRadius: 12, width: 36, height: 36, display: "grid", placeItems: "center", cursor: "pointer" }}>
              {dark ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}
            </button>

            <button type="button" onClick={() => navigate("/accessories")} aria-label="Basket" style={{ background: "transparent", border: "1px solid var(--line)", borderRadius: 12, width: 36, height: 36, display: "grid", placeItems: "center", cursor: "pointer", position: "relative" }}>
              <ShoppingBasket size={17} aria-hidden />
              {cartCount > 0 ? (
                <span className="num" style={{ position: "absolute", top: -6, right: -6, background: "var(--accent)", color: "#fff", fontSize: 11, fontWeight: 700, borderRadius: 999, padding: "1px 6px" }}>{cartCount}</span>
              ) : null}
            </button>

            {signedIn ? (
              <button type="button" className="btn btn-ghost" style={{ padding: "8px 14px", borderRadius: 12 }} onClick={() => { signOut(); showToast("Signed out."); }}>
                {name} · Sign out
              </button>
            ) : (
              <button type="button" className="btn btn-accent" style={{ padding: "8px 16px", borderRadius: 12 }} onClick={() => setShowSignIn((s) => !s)}>
                Sign in
              </button>
            )}

            <button type="button" aria-label="Menu" onClick={() => setOpen((o) => !o)} style={{ background: "transparent", border: "none", cursor: "pointer", display: "none" }} className="menu-btn">
              {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}
            </button>
          </div>
        </nav>

        <style>{`@media (max-width: 940px){ .nav-links{ display:none !important; } .menu-btn{ display:grid !important; place-items:center; } .nav-actions{ margin-left:auto !important; } } @media (max-width: 480px){ nav[aria-label=Main]{ gap:6px !important; } nav[aria-label=Main] > a{ font-size:13px !important; gap:4px !important; white-space:nowrap; flex-shrink:0; } #cur{ max-width:54px !important; font-size:13px; } .menu-btn{ padding:0; width:28px; } .nav-actions{ gap:4px !important; margin-left:auto !important; } .nav-actions svg.lucide-coins, .nav-actions button[aria-label=Basket]{ display:none !important; } .nav-actions .btn{ padding:6px 10px !important; min-height:36px; white-space:nowrap; font-size:13px; } } @media (max-width: 360px){ nav[aria-label=Main] > a{ font-size:0 !important; } }`}</style>

        {open ? (
          <nav className="glass" aria-label="Mobile" style={{ borderRadius: 20, marginTop: 8, padding: 16, display: "flex", flexDirection: "column", gap: 4 }}>
            {links.map((l) => (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} style={{ padding: "10px 8px", fontWeight: 600, borderBottom: "1px solid var(--line)" }}>{l.label}</Link>
            ))}
          </nav>
        ) : null}

        {showSignIn && !signedIn ? (
          <form onSubmit={submitSignIn} className="glass" style={{ borderRadius: 20, marginTop: 8, padding: 16, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end", justifyContent: "flex-end" }}>
            <div style={{ minWidth: 220, flex: "1 1 220px", maxWidth: 320 }}>
              <label className="flabel" htmlFor="si-email">Email</label>
              <input id="si-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="field" />
            </div>
            <button type="submit" className="btn btn-accent">Continue</button>
          </form>
        ) : null}
      </div>
    </header>
  );
}
