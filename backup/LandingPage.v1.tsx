import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useSpring, useMotionValue, MotionValue } from "framer-motion";
import { ArrowDown, ArrowRight, ArrowUpRight, CalendarClock, Gavel, KeyRound, Store, Wrench } from "lucide-react";
import { useApp } from "../context/AppContext";
import { salesCars } from "../data";
import CarCard from "../components/CarCard";
import dayLot from "../assets/lot-day.jpg";
import nightLot from "../assets/lot-night.jpg";

const destinations = [
  { to: "/showroom", title: "Showroom", text: "New Ayan cars, in stock and ready to drive.", Icon: KeyRound },
  { to: "/marketplace", title: "Marketplace", text: "Verified cars from private sellers and affiliates.", Icon: Store },
  { to: "/accessories", title: "Accessories", text: "Parts, fittings and care for your car.", Icon: Wrench },
  { to: "/auctions", title: "Auctions", text: "Apply, get accepted, then bid on open lots.", Icon: Gavel },
];

const headlightGlows = [
  { left: "13%", top: "71%", size: 120 },
  { left: "31%", top: "79%", size: 150 },
  { left: "52%", top: "84%", size: 170 },
  { left: "71%", top: "78%", size: 140 },
  { left: "86%", top: "70%", size: 110 },
];

function OrbitCard({
  index,
  progress,
  radius,
  cardW,
  children,
}: {
  index: number;
  progress: MotionValue<number>;
  radius: number;
  cardW: number;
  children: React.ReactNode;
}) {
  const angle = (index / 4) * Math.PI * 2 - Math.PI / 2;
  const circleX = Math.cos(angle) * radius;
  const circleY = Math.sin(angle) * radius;
  const rowX = (index - 1.5) * (cardW * 0.72);
  const x = useTransform(progress, [0, 0.38, 1], [rowX, rowX, circleX]);
  const y = useTransform(progress, [0, 0.38, 1], [-320, 0, circleY]);
  const rotate = useTransform(progress, [0, 0.38, 1], [index * 4 - 6, 0, 0]);
  const opacity = useTransform(progress, [0, 0.12, 0.38], [0, 1, 1]);
  const scale = useTransform(progress, [0, 0.38, 1], [0.86, 1, 1]);
  return (
    <motion.div
      style={{
        x, y, rotate, opacity, scale,
        position: "absolute", left: "50%", top: "50%",
        width: cardW, marginLeft: -cardW / 2, marginTop: -64,
      }}
    >
      {children}
    </motion.div>
  );
}

export default function LandingPage() {
  const { dark } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);
  const orbitRef = useRef<HTMLDivElement>(null);

  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const mouseX = useSpring(mx, { stiffness: 50, damping: 18, mass: 0.6 });
  const mouseY = useSpring(my, { stiffness: 50, damping: 18, mass: 0.6 });
  const baseMouseX = useTransform(mouseX, (v) => v * -14);
  const baseMouseY = useTransform(mouseY, (v) => v * -9);
  const foreMouseX = useTransform(mouseX, (v) => v * -34);
  const foreMouseY = useTransform(mouseY, (v) => v * -20);

  const { scrollYProgress } = useScroll({ target: rootRef, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 80, damping: 26, mass: 0.5 });
  const skyY = useTransform(smooth, [0, 0.5], [0, -60]);
  const skyScale = useTransform(smooth, [0, 0.5], [1.16, 1.3]);
  const foreScrollY = useTransform(smooth, [0, 0.5], [0, 70]);
  const foreScale = useTransform(smooth, [0, 0.5], [1.22, 1.38]);
  const heroOpacity = useTransform(smooth, [0, 0.18], [1, 0]);
  const heroY = useTransform(smooth, [0, 0.18], [0, -70]);
  const shadeOpacity = useTransform(smooth, [0.25, 0.7], [0.45, 0.82]);

  const { scrollYProgress: orbitProgress } = useScroll({ target: orbitRef, offset: ["start start", "end end"] });
  const orbitSmooth = useSpring(orbitProgress, { stiffness: 70, damping: 24, mass: 0.5 });
  const hubScale = useTransform(orbitSmooth, [0.55, 0.9], [0.4, 1]);
  const hubOpacity = useTransform(orbitSmooth, [0.55, 0.8], [0, 1]);
  const orbitHeadOpacity = useTransform(orbitSmooth, [0, 0.15], [0, 1]);
  const orbitHeadY = useTransform(orbitSmooth, [0, 0.2], [40, 0]);

  const [radius, setRadius] = useState(250);
  const [cardW, setCardW] = useState(220);
  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      setRadius(Math.min(270, Math.max(135, w * 0.3)));
      setCardW(w < 560 ? 158 : 220);
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const onMouseMove = (e: React.MouseEvent) => {
    mx.set((e.clientX / window.innerWidth - 0.5) * 2);
    my.set((e.clientY / window.innerHeight - 0.5) * 2);
  };

  const ink = dark ? "#f3f1ea" : "#14161a";
  const sub = dark ? "#c9cdd4" : "#3d4148";

  return (
    <div ref={rootRef} onMouseMove={onMouseMove} style={{ position: "relative" }}>
      {/* 2.5D lot scene: base image, faster foreground strip, headlight glow at night */}
      <div style={{ position: "fixed", inset: 0, zIndex: 0, overflow: "hidden", background: dark ? "#070a12" : "#dfe7ee" }} aria-hidden>
        <motion.div style={{ y: skyY, scale: skyScale, position: "absolute", inset: -40 }}>
          <motion.div style={{ x: baseMouseX, y: baseMouseY, width: "100%", height: "100%" }}>
            <img src={dayLot} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0, opacity: dark ? 0 : 1, transition: "opacity 900ms ease" }} />
            <img src={nightLot} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0, opacity: dark ? 1 : 0, transition: "opacity 900ms ease" }} />
          </motion.div>
        </motion.div>

        <motion.div
          style={{
            y: foreScrollY, scale: foreScale, position: "absolute", left: -30, right: -30, bottom: -30, height: "46%",
            WebkitMaskImage: "linear-gradient(to top, black 55%, transparent 98%)",
            maskImage: "linear-gradient(to top, black 55%, transparent 98%)",
          }}
        >
          <motion.div style={{ x: foreMouseX, y: foreMouseY, width: "100%", height: "100%" }}>
            <img src={dayLot} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 88%", position: "absolute", inset: 0, opacity: dark ? 0 : 1, transition: "opacity 900ms ease" }} />
            <img src={nightLot} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 88%", position: "absolute", inset: 0, opacity: dark ? 1 : 0, transition: "opacity 900ms ease" }} />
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
          <motion.div style={{ opacity: heroOpacity, y: heroY }} className="wrap">
            <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".22em", textTransform: "uppercase", color: "var(--accent)", margin: "0 0 18px" }}>
              Ayan Motors · One lot, one standard
            </p>
            <h1 style={{ fontSize: "clamp(52px, 8vw, 104px)", lineHeight: 0.98, margin: "0 0 22px", maxWidth: 860, color: ink, textShadow: dark ? "0 4px 40px rgba(0,0,0,.55)" : "0 1px 0 rgba(255,255,255,.5)" }}>
              Cars worth<br />the drive.
            </h1>
            <p style={{ fontSize: 20, lineHeight: 1.5, maxWidth: 540, margin: "0 0 30px", color: sub }}>
              New Ayan cars, verified sellers, parts and live auctions — arranged on one lot, day and night.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <Link className="btn btn-accent" to="/showroom">Browse the showroom <ArrowRight size={17} aria-hidden /></Link>
              <Link className="btn glass" style={{ color: ink }} to="/auctions"><Gavel size={17} aria-hidden /> See auctions</Link>
            </div>

            <div className="glass" style={{ display: "inline-flex", gap: 26, flexWrap: "wrap", borderRadius: 18, padding: "14px 22px", marginTop: 42, color: ink }}>
              {[
                ["6", "showroom cars"],
                ["6", "marketplace listings"],
                ["3", "auctions open"],
              ].map(([n, label]) => (
                <span key={label} style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
                  <strong className="num" style={{ fontSize: 22 }}>{n}</strong>
                  <span style={{ fontSize: 13, color: sub }}>{label}</span>
                </span>
              ))}
            </div>

            <p style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, marginTop: 28, color: sub }}>
              <ArrowDown size={16} aria-hidden /> Scroll — the doors open, then the options take their places.
            </p>
          </motion.div>
        </section>

        <section ref={orbitRef} style={{ height: "260vh", position: "relative" }} aria-label="Where to go">
          <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <motion.div style={{ opacity: orbitHeadOpacity, y: orbitHeadY, textAlign: "center", padding: "0 20px", zIndex: 3 }}>
              <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".22em", textTransform: "uppercase", color: "var(--accent)", margin: "0 0 12px" }}>Start here</p>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "clamp(32px,4.5vw,54px)", margin: 0, color: ink }}>Where to, then?</h2>
            </motion.div>

            <div style={{ position: "relative", width: "100%", height: radius * 2 + 170, marginTop: 6 }} aria-hidden={false}>
              {destinations.map((d, i) => (
                <OrbitCard key={d.to} index={i} progress={orbitSmooth} radius={radius} cardW={cardW}>
                  <Link to={d.to} className="glass" style={{ borderRadius: 20, padding: cardW < 200 ? 16 : 20, display: "block", color: ink }}>
                    <span style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                      <d.Icon size={24} aria-hidden style={{ color: "var(--accent)" }} />
                      <ArrowUpRight size={17} aria-hidden style={{ opacity: 0.7 }} />
                    </span>
                    <h3 style={{ fontSize: 21, margin: "12px 0 5px" }}>{d.title}</h3>
                    <p style={{ fontSize: 13.5, lineHeight: 1.45, margin: 0, color: sub }}>{d.text}</p>
                  </Link>
                </OrbitCard>
              ))}
              <motion.div
                style={{
                  opacity: hubOpacity, scale: hubScale, x: "-50%", y: "-50%", position: "absolute", left: "50%", top: "50%",
                  width: 138, height: 138, borderRadius: "50%",
                  display: "grid", placeItems: "center", textAlign: "center", padding: 16,
                }}
                className="glass"
              >
                <span style={{ fontWeight: 800, letterSpacing: ".08em", fontSize: 14, lineHeight: 1.4, color: ink }}>
                  AYAN<br />MOTORS
                </span>
              </motion.div>
            </div>
            <p style={{ fontSize: 13, color: sub, margin: 0 }}>Keep scrolling — then the footer rises.</p>
          </div>
        </section>

        <section style={{ padding: "20px 0 110px" }}>
          <div className="wrap">
            <div style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 16, flexWrap: "wrap", marginBottom: 22 }}>
              <div>
                <h2 style={{ fontSize: "clamp(32px,4vw,48px)", margin: "0 0 6px", color: ink }}>On the lot this week</h2>
                <p style={{ margin: 0, color: sub }}>Three from the showroom floor. Open one for photos, details and price.</p>
              </div>
              <Link className="btn glass" style={{ color: ink }} to="/showroom">All showroom cars <ArrowRight size={16} aria-hidden /></Link>
            </div>
            <div className="grid-cars">
              {salesCars.slice(0, 3).map((car) => (
                <CarCard key={car.id} car={car} />
              ))}
            </div>

            <div className="glass" style={{ borderRadius: 24, padding: 26, marginTop: 28, display: "flex", gap: 18, flexWrap: "wrap", alignItems: "center", color: ink }}>
              <CalendarClock size={30} aria-hidden style={{ color: "var(--accent)" }} />
              <div style={{ flex: "1 1 260px" }}>
                <h3 style={{ fontSize: 24, margin: "0 0 4px" }}>Book a test drive</h3>
                <p style={{ margin: 0, fontSize: 15, color: sub }}>Pick a car in the showroom and we will have it warm and waiting on the lot.</p>
              </div>
              <Link className="btn btn-accent" to="/showroom">Choose a car <ArrowRight size={17} aria-hidden /></Link>
            </div>
            <p style={{ fontSize: 12.5, color: sub, marginTop: 18 }}>Photography: the Ayan lot by day, overcast, and by night under floodlights — as supplied. Toggle day / night in the top bar.</p>
          </div>
        </section>
      </main>
    </div>
  );
}
