import { Link } from "react-router-dom";
import { ArrowUpRight, Mail, Phone } from "lucide-react";
import { useApp } from "../context/AppContext";
import { WHATSAPP } from "../data";
import { BrandIcon, directions, WhatsAppLink } from "./ContactLinks";

const profiles = [
  ["instagram", "Instagram", "https://www.instagram.com/ayyanmotorsltd"],
  ["tiktok", "TikTok", "https://www.tiktok.com/@ayyanmotorsltd?_r=1"],
  ["x", "X", "https://x.com/ayyanmotors2024"],
] as const;

export default function Footer() {
  const { user } = useApp();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-columns">
          <div className="footer-brand">
            <Link className="footer-name" to="/" aria-label="Ayyan Motors home">
              <img src="/logo.svg" alt="" width={46} height={46}/> Ayyan Motors
            </Link>
            <p>Your trusted partner for vehicle imports and exports in East Africa.</p>
            <nav className="footer-socials" aria-label="Social media">
              {profiles.map(([icon, name, href]) => (
                <a key={icon} href={href} target="_blank" rel="noopener noreferrer"
                  aria-label={"Ayyan Motors on " + name} title={name}>
                  <BrandIcon name={icon}/>
                </a>
              ))}
            </nav>
          </div>

          <nav className="footer-contact" aria-label="Contact links">
            <h2>Contact</h2>
            <WhatsAppLink href={"https://wa.me/" + WHATSAPP}>Chat on WhatsApp</WhatsAppLink>
            <a href="tel:+256758659633"><Phone size={16} aria-hidden/>+256 758 659 633</a>
            <a href="tel:+256787551514"><Phone size={16} aria-hidden/>+256 787 551 514</a>
            <a href="mailto:info@ayanmotors.com"><Mail size={16} aria-hidden/>info@ayanmotors.com</a>
          </nav>

          <div className="footer-visit">
            <h2>Visit us</h2>
            <address>Access Building, Room&nbsp;302<br/>Rubaga Road<br/>Kampala, Uganda</address>
            <a href={directions} target="_blank" rel="noopener noreferrer">
              Get directions <ArrowUpRight size={16} aria-hidden/>
            </a>
          </div>

          <nav className="footer-explore" aria-label="Quick links">
            <h2>Explore</h2>
            <Link to="/vehicles">Vehicles</Link>
            <Link to="/marketplace">Marketplace</Link>
            <Link to="/accessories">Accessories</Link>
            <Link to="/feedback">Feedback</Link>
          </nav>
        </div>

        <div className="footer-base">
          <span>© {new Date().getFullYear()} Ayyan Motors Ltd.</span>
          <span>ayyanmotorsltd.com</span>
          <Link to="/terms">Terms and conditions</Link>
          {user ? <Link to="/dashboard">My dashboard</Link> : <Link to="/login">Sign in</Link>}
        </div>
      </div>
    </footer>
  );
}
