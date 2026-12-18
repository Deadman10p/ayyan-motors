import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, MapPin } from "lucide-react";

export default function Footer() {
  return (
    <footer style={{ position: "relative", zIndex: 5 }}>
      <div className="wrap">
        <motion.div
          className="glass"
          style={{ borderRadius: 28, padding: "36px 32px 24px" }}
          initial={{ y: 80, opacity: 0 }}
          whileInView={{ y: 0, opacity: 1 }}
          viewport={{ once: true, margin: "-40px" }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 28 }}>
            <div>
              <p style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 800, fontSize: 18, margin: "0 0 10px" }}>
                <img src="/logo.svg" alt="Ayan Motors" height={22} width={22} style={{ display: "block" }} /> AYAN <span style={{ color: "var(--accent)" }}>MOTORS</span>
              </p>
              <p className="muted" style={{ fontSize: 14, margin: 0 }}>Car Import & Export — Your trusted partner for quality vehicles in East Africa.</p>
            </div>
            <nav aria-label="Quick Links">
              <p style={{ fontWeight: 700, margin: "0 0 10px" }}>Quick Links</p>
              <p style={{ margin: "0 0 6px" }}><Link to="/">Home</Link></p>
              <p style={{ margin: "0 0 6px" }}><Link to="/vehicles">Browse Vehicles</Link></p>
              <p style={{ margin: "0 0 6px" }}><a href="mailto:info@ayanmotors.com">Contact Us</a></p>
              <p style={{ margin: "0 0 6px" }}><a href="https://wa.me/256702994484" target="_blank" rel="noopener noreferrer">WhatsApp Inquiry</a></p>
              <p style={{ margin: "0 0 4px" }}><a href="tel:+256702994484">+256 702 994 484</a></p>
              <p style={{ margin: "0 0 4px" }}><a href="tel:+256787551514">+256 787 551 514</a></p>
              <p style={{ margin: "0 0 4px" }}><a href="tel:+256758659633">+256 758 659 633</a></p>
            </nav>
            <div>
              <p style={{ fontWeight: 700, margin: "0 0 10px" }}>Contact</p>
              <p className="muted" style={{ fontSize: 14, margin: "0 0 6px", display: "flex", gap: 8 }}><MapPin size={16} aria-hidden /> Rubaga Road, Access Building, Rm 302, Kampala</p>
              <p className="muted" style={{ fontSize: 14, margin: 0, display: "flex", gap: 8 }}><Mail size={16} aria-hidden /> info@ayanmotors.com</p>
            </div>
          </div>
          <p className="muted" style={{ fontSize: 13, borderTop: "1px solid rgba(255,255,255,.35)", paddingTop: 16, margin: "24px 0 0" }}>
            © 2026 Ayyan Motors Ltd. ayyanmotorsltd.com
          </p>
        </motion.div>
      </div>
      <div style={{ height: 24 }} />
    </footer>
  );
}
