import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useSpring, useMotionValue, useMotionValueEvent, MotionValue } from "framer-motion";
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

/*
  3D carousel card.
  Cards sit on a ring in 3D space: each card is rotated by its step angle,
  then pushed out to the ring radius. The ring itself rotates with scroll,
  so each card in turn comes to the front, centre, facing the viewer.
  backfaceVisibility hides the card at the back of the ring.
*/
function CarouselCard({
  index,
  progress,
  radius,
  cardW,
}: {
  index: number;
  progress: MotionValue<number>;
  radius: number;
  cardW: number;
}) {
  const d = destinations[index];
  // Entry: cards drop in from above with the ring, staggered by index.
  const start = 0.02 + index * 0.03;
  const entryY = useTransform(progress, [start, start + 0.18], [-260 - index * 40, 0]);
  const entryOpacity = useTransform(progress, [start, start + 0.12], [0, 1]);
  const step = 360 / destinations.length;
  return (
    <motion.div
      style={{
        y: entryY,
        opacity: entryOpacity,
        position: "absolute",
        left: "50%",
        top: "50%",
        width: cardW,
        marginLeft: -cardW / 2,
        marginTop: -84,
        transform: `rotateY(${index * step}deg) translateZ(${radius}px)`,
        transformStyle: "preserve-3d",
        backfaceVisibility: "hidden",
        WebkitBackfaceVisibility: "hidden",
      }}
    >
      <Link
        to={d.to}
        className="glass"
        style={{ borderRadius: 20, padding: cardW < 220 ? 16 : 22, display: "block", color: "inherit", minHeight: 168 }}
      >
        <span style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <d.Icon size={26} aria-hidden style={{ color: "var(--accent)" }} />
          <ArrowUpRight size={17} aria-hidden style={{ opacity: 0.7 }} />
        </span>
        <h3 style={{ fontSize: 24, margin: "14px 0 6px" }}>{d.title}</h3>
        <p style={{ fontSize: 14, lineHeight: 1.45, margin: 0, opacity: 0.82 }}>{d.text}</p>
      </Link>
    </motion.div>
  );
}

export default function LandingPage() {
  const { dark } = useApp();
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

  /* 3D carousel rail */
  const { scrollYProgress: railProgress } = useScroll({ target: railRef, offset: ["start start", "end end"] });
  const railSmooth = useSpring(railProgress, { stiffness: 70, damping: 24, mass: 0.5 });

  /* Entry: the ring comes down from above, tilted, and opens up around the viewer. */
  const ringEntryY = useTransform(railSmooth, [0, 0.22], [-320, 0]);
  const ringEntryRotateX = useTransform(railSmooth, [0, 0.22], [58, 10]);
  const ringEntryOpacity = useTransform(railSmooth, [0, 0.12], [0, 1]);
  const ringPush = useTransform(railSmooth, [0.18, 1], [-120, 40]);

  /* Rotation: after entry, scrolling turns the ring one step per destination,
     so each card travels around the viewer and stops at the front, centre. */
  const ringRotateY = useTransform(railSmooth, [0.2, 0.97], [0, -270]);

  const railHeadOpacity = useTransform(railSmooth, [0, 0.14], [0, 1]);
  const railHeadY = useTransform(railSmooth, [0, 0.18], [44, 0]);

  const [active, setActive] = useState(0);
  useMotionValueEvent(railSmooth, "change", (v) => {
    const t = Math.min(1, Math.max(0, (v - 0.2) / 0.77));
    setActive(Math.round(t * 3) % 4);
  });

  const [radius, setRadius] = useState(320);
  const [cardW, setCardW] = useState(264);
  const [perspective, setPerspective] = useState(1050);
  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      setRadius(w < 560 ? 205 : Math.min(330, Math.max(240, w * 0.28)));
      setCardW(w < 560 ? 196 : 264);
      setPerspective(w < 560 ? 720 : 1050);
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
          <motion.div style={{ x: imgMouseX, y: imgMouseY, width: "100%", height: "100%" }}>
            <img
              src={dayLot}
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0, opacity: dark ? 0 : 1, transition: "opacity 900ms ease" }}
            />
            <img
              src={nightLot}
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover", position: "absolute", inset: 0, opacity: dark ? 1 : 0, transition: "opacity 900ms ease" }}
            />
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
              <ArrowDown size={16} aria-hidden /> Scroll — the lot steps back, then the doors open around you.
            </p>
          </motion.div>
        </section>

        {/*
          3D CAROUSEL — scroll-driven ring around the viewer.
          Scroll in: the ring drops from above, tilted, and settles around you.
          Keep scrolling: the ring turns, and each door travels around to the front.
          Images can be added inside each card later.
        */}
        <section ref={railRef} style={{ height: "340vh", position: "relative" }} aria-label="Where to go">
          <div
            style={{
              position: "sticky", top: 0, height: "100vh", overflow: "hidden",
              display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              perspective: perspective, perspectiveOrigin: "50% 42%",
            }}
          >
            <motion.div style={{ opacity: railHeadOpacity, y: railHeadY, textAlign: "center", padding: "0 20px", zIndex: 3, color: ink }}>
              <p style={{ fontSize: 13, fontWeight: 700, letterSpacing: ".22em", textTransform: "uppercase", color: "var(--accent)", margin: "0 0 12px" }}>Start here</p>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "clamp(32px,4.5vw,54px)", margin: 0 }}>You are in the lot.</h2>
              <p style={{ fontSize: 15, margin: "10px 0 0", color: sub }}>Keep scrolling — the doors come around to you.</p>
            </motion.div>

            <motion.div
              style={{
                y: ringEntryY,
                rotateX: ringEntryRotateX,
                opacity: ringEntryOpacity,
                z: ringPush,
                position: "relative",
                width: "100%",
                height: 360,
                marginTop: 10,
                transformStyle: "preserve-3d",
              }}
            >
              <motion.div
                style={{
                  rotateY: ringRotateY,
                  position: "absolute", inset: 0,
                  transformStyle: "preserve-3d",
                }}
              >
                {destinations.map((d, i) => (
                  <CarouselCard key={d.to} index={i} progress={railSmooth} radius={radius} cardW={cardW} />
                ))}

                {/* floor ring guide, in the same 3D space */}
                <div
                  aria-hidden
                  style={{
                    position: "absolute", left: "50%", top: "50%",
                    width: radius * 2 + 40, height: radius * 2 + 40,
                    marginLeft: -(radius * 2 + 40) / 2, marginTop: -(radius * 2 + 40) / 2,
                    borderRadius: "50%",
                    border: "1px solid rgba(255,255,255,.22)",
                    transform: "rotateX(82deg)",
                    pointerEvents: "none",
                  }}
                />
              </motion.div>
            </motion.div>

            <div style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "center", flexWrap: "wrap", padding: "0 16px" }} role="tablist" aria-label="Carousel position">
              {destinations.map((d, i) => (
                <span
                  key={d.to}
                  aria-current={i === active}
                  style={{
                    fontSize: 13, fontWeight: i === active ? 800 : 500,
                    color: i === active ? ink : sub,
                    opacity: i === active ? 1 : 0.75,
                    transition: "opacity 200ms ease",
                  }}
                >
                  {d.title}{i < destinations.length - 1 ? " ·" : ""}
                </span>
              ))}
            </div>
            <p style={{ fontSize: 13, color: sub, marginTop: 8 }}>Keep scrolling — then the footer rises.</p>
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
