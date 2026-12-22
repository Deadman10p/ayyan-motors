import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useMotionValue } from "framer-motion";
import { ArrowRight, Gavel, Search, Eye, Heart, CalendarClock, Truck, KeyRound, Store, Wrench } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePublishedVehicles } from "../adminStore";
import CarCard from "../components/CarCard";

const headlightGlows = [
  { left: "13%", top: "71%", size: 120 },
  { left: "31%", top: "79%", size: 150 },
  { left: "52%", top: "84%", size: 170 },
  { left: "71%", top: "78%", size: 140 },
  { left: "86%", top: "70%", size: 110 },
];

const orderSteps = [
  { label: "Browse vehicles", Icon: Search },
  { label: "View details", Icon: Eye },
  { label: "Show interest", Icon: Heart },
  { label: "Test drive", Icon: CalendarClock },
  { label: "Delivery", Icon: Truck },
];

const services = [
  { to: "/showroom", title: "Showroom", text: "Trucks, SUVs, a van and an ambulance, photographed in detail.", Icon: KeyRound },
  { to: "/marketplace", title: "Marketplace", text: "Apply to list your car as a private seller or affiliate.", Icon: Store },
  { to: "/accessories", title: "Accessories", text: "Tell us your car and the part you need.", Icon: Wrench },
  { to: "/auctions", title: "Auctions", text: "Apply to bid. Winners are contacted on WhatsApp.", Icon: Gavel },
];

function FlowStep({ step, index, total, railSmooth, ink, sub, isMobile }: {
  step: { label: string; Icon: any };
  index: number;
  total: number;
  railSmooth: any;
  ink: string;
  sub: string;
  isMobile?: boolean;
}) {
  const Icon = step.Icon;
  let entryStart: number;
  let entryEnd: number;
  let fadeStart = 0.9;
  if (isMobile) {
    entryStart = 0 + index * 0.05;
    entryEnd = entryStart + 0.15;
    fadeStart = 0.45;
  } else {
    entryStart = 0.05 + index * 0.05;
    entryEnd = entryStart + 0.1;
    fadeStart = 0.9;
  }
  const opacity = useTransform(railSmooth, (v: number) => {
    let o = 0;
    if (v >= entryEnd) o = 1;
    else if (v >= entryStart) o = (v - entryStart) / (entryEnd - entryStart);
    if (v >= fadeStart) {
      const t = (v - fadeStart) / (1 - fadeStart);
      o = o * (1 - Math.min(1, t));
    }
    return Math.max(0, Math.min(1, o));
  });
  const y = useTransform(railSmooth, (v: number) => {
    let yv = 40;
    if (v >= entryEnd) yv = 0;
    else if (v >= entryStart) yv = 40 * (1 - (v - entryStart) / (entryEnd - entryStart));
    if (v >= fadeStart) {
      const t = (v - fadeStart) / (1 - fadeStart);
      yv = yv - 20 * Math.min(1, t);
    }
    return yv;
  });
  return (
    <motion.div style={{ opacity, y, display: "flex", alignItems: "center", gap: 10 }}>
      <div className="glass" style={{ borderRadius: 16, padding: "14px 18px", display: "flex", flexDirection: "column", alignItems: "center", gap: 8, minWidth: 110, color: ink }}>
        <Icon size={22} aria-hidden style={{ color: "var(--accent)" }} />
        <span style={{ fontSize: 13, fontWeight: 600, textAlign: "center" }}>{step.label}</span>
      </div>
      {index < total - 1 ? <ArrowRight size={20} aria-hidden style={{ color: sub, flexShrink: 0 }} /> : null}
    </motion.div>
  );
}

function ServiceCard({ s, index, railSmooth, ink, sub, isMobile }: {
  s: { to: string; title: string; text: string; Icon: any };
  index: number;
  railSmooth: any;
  ink: string;
  sub: string;
  isMobile?: boolean;
}) {
  const Icon = s.Icon;
  let entryStart: number;
  let entryEnd: number;
  let fadeStart = 0.92;
  if (isMobile) {
    entryStart = 0.5 + index * 0.05;
    entryEnd = entryStart + 0.15;
    fadeStart = 0.95;
  } else {
    entryStart = 0.32 + index * 0.06;
    entryEnd = entryStart + 0.1;
    fadeStart = 0.92;
  }
  const opacity = useTransform(railSmooth, (v: number) => {
    let o = 0;
    if (v >= entryEnd) o = 1;
    else if (v >= entryStart) o = (v - entryStart) / (entryEnd - entryStart);
    if (v >= fadeStart) {
      const t = (v - fadeStart) / (1 - fadeStart);
      o = o * (1 - Math.min(1, t));
    }
    return Math.max(0, Math.min(1, o));
  });
  const y = useTransform(railSmooth, (v: number) => {
    let yv = 40;
    if (v >= entryEnd) yv = 0;
    else if (v >= entryStart) yv = 40 * (1 - (v - entryStart) / (entryEnd - entryStart));
    if (v >= fadeStart) {
      const t = (v - fadeStart) / (1 - fadeStart);
      yv = yv - 20 * Math.min(1, t);
    }
    return yv;
  });
  return (
    <motion.div style={{ opacity, y }}>
      <Link
        to={s.to}
        className="glass"
        style={{ borderRadius: 16, padding: "14px 18px", display: "flex", flexDirection: "column", gap: 6, minWidth: 150, color: ink, textDecoration: "none" }}
      >
        <span style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <Icon size={22} aria-hidden style={{ color: "var(--accent)" }} />
          <ArrowRight size={14} aria-hidden style={{ opacity: 0.7 }} />
        </span>
        <h3 style={{ fontSize: 18, margin: "6px 0 2px", fontFamily: "var(--serif)" }}>{s.title}</h3>
        <p style={{ fontSize: 12, lineHeight: 1.4, margin: 0, opacity: 0.82, color: sub }}>{s.text}</p>
      </Link>
    </motion.div>
  );
}

export default function LandingPage() {
  const { dark } = useApp();
  const salesCars = usePublishedVehicles();

  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handler);
    return () => window.removeEventListener("resize", handler);
  }, []);

  const lightSlides = ["/cars-hero/bmw-day.jpg", "/cars-hero/mercedes-day.jpg", "/cars-hero/gwagon-day.jpg"];
  const darkSlides = ["/cars-hero/bmw-night.jpg", "/cars-hero/mercedes-night.jpg", "/cars-hero/gwagon-night.jpg"];
  const [slide, setSlide] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSlide((s) => (s + 1) % lightSlides.length), 5000);
    return () => clearInterval(id);
  }, [lightSlides.length]);
  const rootRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  /* Mouse parallax — moves the ONE hero image a few pixels. No second copy. */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const mouseX = useSpring(mx, { stiffness: 50, damping: 18, mass: 0.6 });
  const mouseY = useSpring(my, { stiffness: 50, damping: 18, mass: 0.6 });
  const imgMouseX = useTransform(mouseX, (v) => v * -16);
  const imgMouseY = useTransform(mouseY, (v) => v * -10);

  const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 80, damping: 26, mass: 0.5 });
  /* Depth on the same single image: slow zoom + drift as the user scrolls. */
  const heroScale = useTransform(smooth, [0, 0.5], [1.14, 1.3]);
  const heroY = useTransform(smooth, [0, 0.5], [0, -46]);
  const heroOpacity = useTransform(smooth, [0, 0.18], [1, 0]);
  const heroTextY = useTransform(smooth, [0, 0.18], [0, -70]);
  const shadeOpacity = useTransform(smooth, [0.25, 0.7], [0.45, 0.82]);

  /* Scroll-driven section: title + flow + services. */
  const { scrollYProgress: railProgress } = useScroll({ target: railRef, offset: ["start start", "end end"] });
  const railSmooth = useSpring(railProgress, { stiffness: 70, damping: 24, mass: 0.5 });

  const railHeadOpacity = useTransform(railSmooth, [0, 0.16], [0, 1]);
  const railHeadY = useTransform(railSmooth, [0, 0.2], [44, 0]);
  /* Individual groups animate on their own timelines; the shared container stays visible. */
  const entryY = useTransform(railSmooth, [0, 1], [0, 0]);
  const entryOpacity = useTransform(railSmooth, [0, 1], [1, 1]);

  const onMouseMove = (e: React.MouseEvent) => {
    mx.set((e.clientX / window.innerWidth - 0.5) * 2);
    my.set((e.clientY / window.innerHeight - 0.5) * 2);
  };

  const ink = dark ? "#f3f1ea" : "#14161a";
  const sub = dark ? "#c9cdd4" : "#3d4148";

  return (
    <div ref={rootRef} onMouseMove={onMouseMove} style={{ position: "relative" }}>
      {/*
        HERO SCENE — one image, shown once.
        Day and night are the same frame cross-faded (the photo switches,
        it is never tiled, cropped into a strip, or faded over itself).
        Depth comes from scale + drift on that single image.
      */}
      <div
        style={{ position: "fixed", inset: 0, zIndex: 0, overflow: "hidden", background: dark ? "#070a12" : "#dfe7ee" }}
        aria-hidden
      >
        <motion.div style={{ scale: heroScale, y: heroY, position: "absolute", inset: -30 }}>
          <motion.div style={{ x: imgMouseX, y: imgMouseY, width: "100%", height: "100%", position: "relative" }}>
            <AnimatePresence mode="sync">
              <motion.img
                key={`${dark ? "dark" : "light"}-${slide}`}
                src={dark ? darkSlides[slide] : lightSlides[slide]}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0 }}
                initial={{ opacity: 0, scale: 1.08 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.04 }}
                transition={{ opacity: { duration: 1.2 }, scale: { duration: 6, ease: "easeOut" } }}
              />
            </AnimatePresence>
          </motion.div>
        </motion.div>

        {headlightGlows.map((g, i) => (
          <div
            key={i}
            style={{
              position: "absolute", left: g.left, top: g.top, width: g.size, height: g.size,
              transform: "translate(-50%,-50%)", borderRadius: "50%",
              background: "radial-gradient(circle, rgba(255,214,140,.55) 0%, rgba(255,190,100,.18) 45%, transparent 70%)",
              filter: "blur(6px)", mixBlendMode: "screen",
              opacity: dark ? 0.9 : 0, transition: "opacity 900ms ease",
            }}
          />
        ))}

        <motion.div
          style={{
            opacity: shadeOpacity, position: "absolute", inset: 0,
            background: dark
              ? "linear-gradient(to top, rgba(7,9,14,.92) 0%, rgba(7,9,14,.35) 42%, transparent 75%)"
              : "linear-gradient(to top, rgba(244,242,236,.94) 0%, rgba(244,242,236,.38) 42%, transparent 75%)",
          }}
        />
      </div>

      <main style={{ position: "relative", zIndex: 2 }}>
        <section style={{ minHeight: "100vh", display: "flex", alignItems: "flex-end", padding: "130px 0 110px" }}>
          <motion.div style={{ opacity: heroOpacity, y: heroTextY }} className="wrap">
            <h1 className="reveal" style={{ fontSize: "clamp(52px, 8vw, 104px)", lineHeight: 0.98, margin: "0 0 22px", maxWidth: 860, color: ink, textShadow: dark ? "0 4px 40px rgba(0,0,0,.55)" : "0 1px 0 rgba(255,255,255,.5)" }}>
              Cars worth<br />the drive.
            </h1>
            <p style={{ fontSize: 20, lineHeight: 1.5, maxWidth: 540, margin: "0 0 30px", color: sub }}>
              Ayyan Motors imports and exports vehicles from Kampala. {salesCars.length} are for sale now.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link className="btn btn-accent" to="/vehicles">Browse vehicles <ArrowRight size={17} aria-hidden /></Link>
              <Link className="btn btn-ghost" to="/auctions"><Gavel size={17} aria-hidden /> See auctions</Link>
            </div>

          </motion.div>
        </section>

        <section ref={railRef} style={{ height: "340vh", position: "relative" }} aria-label="Ordering process and services">
          <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 32, padding: "0 20px" }}>
            <motion.div style={{ opacity: railHeadOpacity, y: railHeadY, textAlign: "center", color: ink }}>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "clamp(32px,4.5vw,54px)", margin: 0 }}>How it works</h2>
              <p style={{ fontSize: 15, margin: "10px 0 0", color: sub }}>From browsing to delivery, step by step.</p>
            </motion.div>

            <motion.div style={{ opacity: entryOpacity, y: entryY, width: "100%", maxWidth: 1100, display: "flex", flexDirection: isMobile ? "column" : "column", gap: 32, alignItems: "center", position: "relative", minHeight: isMobile ? 260 : undefined }}>
              <div style={isMobile ? { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, flexWrap: "wrap" } : { display: "flex", alignItems: "center", justifyContent: "center", gap: 6, flexWrap: "wrap" }}>
                {orderSteps.map((step, i) => (
                  <FlowStep key={step.label} step={step} index={i} total={orderSteps.length} railSmooth={railSmooth} ink={ink} sub={sub} isMobile={isMobile} />
                ))}
              </div>

              {!isMobile && <div style={{ width: "100%", height: 1, background: "var(--line)", maxWidth: 900 }} />}

              <div style={isMobile ? { position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "100%" } : undefined}>
                {!isMobile && <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".22em", textTransform: "uppercase", color: "var(--accent)", margin: "0 0 14px", textAlign: "center" }}>Other services</p>}
                <div style={{ display: "flex", alignItems: "stretch", justifyContent: "center", gap: 12, flexWrap: "wrap" }}>
                  {services.map((s, i) => (
                    <ServiceCard key={s.to} s={s} index={i} railSmooth={railSmooth} ink={ink} sub={sub} isMobile={isMobile} />
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        <section style={{ padding: "20px 0 110px" }}>
          <div className="wrap">
            <div style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 22 }}>
              <div>
                <h2 style={{ fontSize: "clamp(32px,4vw,48px)", margin: "0 0 6px", color: ink }}>For sale now</h2>
                <p style={{ margin: 0, color: sub }}>Open a vehicle for every photo, its details and price.</p>
              </div>
              <Link className="btn btn-ghost" to="/vehicles">All {salesCars.length} vehicles <ArrowRight size={16} aria-hidden /></Link>
            </div>
            <div className="grid-cars">
              {salesCars.slice(0, 3).map((car) => (
                <CarCard key={car.id} car={car} />
              ))}
            </div>

            <div className="panel" style={{ padding: 26, marginTop: 28, display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center", color: ink }}>
              <div style={{ flex: "1 1 260px" }}>
                <h3 style={{ fontSize: 24, margin: "0 0 4px" }}>Book a test drive</h3>
                <p style={{ margin: 0, fontSize: 15, color: sub }}>Choose a vehicle and send us the request on WhatsApp.</p>
              </div>
              <Link className="btn btn-accent" to="/vehicles">Choose a vehicle <ArrowRight size={17} aria-hidden /></Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}