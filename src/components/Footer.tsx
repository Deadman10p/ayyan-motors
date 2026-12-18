import { Link } from "react-router-dom";
import { Mail, MapPin } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function Footer() {
  const { user } = useApp();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 28 }}>
            <div>
              <p style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 18, margin: "0 0 10px" }}>
                <img src="/logo.svg" alt="Ayyan Motors" height={32} width={32} style={{ display: "block" }} /> AYYAN <span style={{ color: "var(--accent)" }}>MOTORS</span>
              </p>
              <p className="muted" style={{ fontSize: 14, margin: 0 }}>Car Import & Export — Your trusted partner for quality vehicles in East Africa.</p>
            </div>
            <nav aria-label="Quick Links">
              <p style={{ fontWeight: 700, margin: "0 0 10px" }}>Quick Links</p>
              <p style={{ margin: "0 0 6px" }}><Link to="/">Home</Link></p>
              <p style={{ margin: "0 0 6px" }}><Link to="/vehicles">Browse Vehicles</Link></p>
              <p style={{ margin: "0 0 6px" }}><Link to="/feedback">Feedback</Link></p>
              <p style={{ margin: "0 0 6px" }}><Link to="/terms">Terms and Conditions</Link></p>
              <p style={{ margin: "0 0 6px" }}>
                {user ? <Link to="/dashboard">My dashboard</Link> : <Link to="/login">Sign in</Link>}
              </p>
            </nav>
            <nav aria-label="Contact links">
              <p style={{ fontWeight: 700, margin: "0 0 10px" }}>Contact</p>
              <p style={{ margin: "0 0 6px" }}><a href="mailto:info@ayanmotors.com">Contact Us</a></p>
              <p style={{ margin: "0 0 6px" }}><a href="https://wa.me/256702994484" target="_blank" rel="noopener noreferrer">WhatsApp Inquiry</a></p>
              <p style={{ margin: "0 0 4px" }}><a href="tel:+256702994484">+256 702 994 484</a></p>
              <p style={{ margin: "0 0 4px" }}><a href="tel:+256787551514">+256 787 551 514</a></p>
              <p style={{ margin: "0 0 4px" }}><a href="tel:+256758659633">+256 758 659 633</a></p>
            </nav>
            <div>
              <p style={{ fontWeight: 700, margin: "0 0 10px" }}>Visit</p>
              <p className="muted" style={{ fontSize: 14, margin: "0 0 6px", display: "flex", gap: 8 }}><MapPin size={16} aria-hidden /> Rubaga Road, Access Building, Rm 302, Kampala</p>
              <p className="muted" style={{ fontSize: 14, margin: 0, display: "flex", gap: 8 }}><Mail size={16} aria-hidden /> info@ayanmotors.com</p>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 13, borderTop: "1px solid var(--line)", paddingTop: 16, margin: "24px 0 0" }}>
            © 2026 Ayyan Motors Ltd. ayyanmotorsltd.com
          </p>
        </div>
      </div>
    </footer>
  );
}
