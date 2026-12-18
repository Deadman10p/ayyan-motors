import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useScroll, useTransform, useSpring, useMotionValue, useMotionValueEvent, MotionValue } from "framer-motion";
import { ArrowRight, Gavel } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePublishedVehicles } from "../adminStore";
import CarCard from "../components/CarCard";
import dayLot from "../assets/lot-day.jpg";
import nightLot from "../assets/lot-night.jpg";

const destinations = [
  { to: "/showroom", title: "Showroom", text: "Trucks, SUVs, a van and an ambulance, photographed in detail.", photo: "gclass" },
  { to: "/marketplace", title: "Marketplace", text: "Apply to list your car as a private seller or affiliate.", photo: "chr" },
  { to: "/accessories", title: "Accessories", text: "Tell us your car and the part you need.", photo: "hiace" },
  { to: "/auctions", title: "Auctions", text: "Apply to bid. Winners are contacted on WhatsApp.", photo: "raptor" },
];

const headlightGlows = [
  { left: "13%", top: "71%", size: 120 },
  { left: "31%", top: "79%", size: 150 },
  { left: "52%", top: "84%", size: 170 },
  { left: "71%", top: "78%", size: 140 },
  { left: "86%", top: "70%", size: 110 },
];

/*
  One item from the 3D carousel example:
  a 3D frame with a front face and two side faces (left and right).
  The frame turns in 3D: the item in the centre faces you flat,
  items to its left turn one way, items to its right turn the other way.
  Images can be placed in the front face later.
*/
function CarouselItem({
  index,
  pos,
  itemW,
  itemH,
}: {
  index: number;
  pos: MotionValue<number>;
  itemW: number;
  itemH: number;
}) {
  const d = destinations[index];
  const rotateY = useTransform(pos, (v) => {
    const diff = Math.max(-1, Math.min(1, index - v));
    return -40 * diff;
  });
  return (
    <div className="carousel__slider__item" style={{ width: itemW, height: itemH }}>
      <motion.div className="item__3d-frame" style={{ rotateY, transformPerspective: 1200 }}>
        <div className="item__3d-frame__box item__3d-frame__box--front">
          <Link to={d.to} style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", padding: itemW < 260 ? 18 : 24, color: "inherit" }}>
            <img src={"/images/cars/" + d.photo + "-1.jpg"} alt="" style={{ width: "100%", flex: "1 1 0", minHeight: 0, objectFit: "cover", borderRadius: 10 }} />
            <h3 style={{ fontSize: 24, margin: "14px 0 6px" }}>{d.title}</h3>
            <p style={{ fontSize: 15, lineHeight: 1.5, margin: 0, opacity: 0.85 }}>{d.text}</p>
            <span style={{ marginTop: 12, fontSize: 14, fontWeight: 700, color: "var(--accent)" }}>Open {d.title.toLowerCase()} <ArrowRight size={15} aria-hidden style={{ verticalAlign: "-2px" }} /></span>
          </Link>
        </div>
        <div className="item__3d-frame__box item__3d-frame__box--left" aria-hidden />
        <div className="item__3d-frame__box item__3d-frame__box--right" aria-hidden />
      </motion.div>
    </div>
  );
}

export default function LandingPage() {
  const { dark } = useApp();
  const salesCars = usePublishedVehicles();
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

  /* Scroll-driven 3D carousel (from the supplied example).
     The carousel comes in from above first, then scrolling moves
     the row sideways, one item at a time, until it is done.
     After it is done, the page continues to the footer. */
  const { scrollYProgress: railProgress } = useScroll({ target: railRef, offset: ["start start", "end end"] });
  const railSmooth = useSpring(railProgress, { stiffness: 70, damping: 24, mass: 0.5 });

  const [size, setSize] = useState({ itemW: 320, itemH: 380 });
  useEffect(() => {
    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      setSize({
        itemW: Math.max(260, Math.min(340, w * 0.25)),
        itemH: Math.max(320, Math.min(430, h * 0.5)),
      });
    };
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const trackW = size.itemW * destinations.length;

  /* Entry from above: the whole carousel drops down into the screen. */
  const entryY = useTransform(railSmooth, [0, 0.28], [-460, 0]);
  const entryRotateX = useTransform(railSmooth, [0, 0.28], [48, 0]);
  const entryOpacity = useTransform(railSmooth, [0, 0.18], [0, 1]);
  const railHeadOpacity = useTransform(railSmooth, [0, 0.16], [0, 1]);
  const railHeadY = useTransform(railSmooth, [0, 0.2], [44, 0]);

  /* Sideways move after entry: pos goes 0 to last item, in item steps. */
  const pos = useTransform(railSmooth, [0.28, 0.97], [0, destinations.length - 1]);
  const trackX = useTransform(pos, (v) => {
    const vw = typeof window !== "undefined" ? window.innerWidth : 1200;
    return vw / 2 - size.itemW / 2 - v * size.itemW;
  });

  const [active, setActive] = useState(0);
  useMotionValueEvent(pos, "change", (v) => setActive(Math.round(v)));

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

        {/*
          3D CAROUSEL — comes down from above, then moves sideways on scroll.
          The item in the centre faces flat. Items left and right turn in 3D.
          When the last item is reached, scrolling continues to the footer.
          Images can be placed in the front face of each item later.
        */}
        <section ref={railRef} style={{ height: "340vh", position: "relative" }} aria-label="Where to go">
          <div style={{ position: "sticky", top: 0, height: "100vh", overflow: "hidden", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <motion.div style={{ opacity: railHeadOpacity, y: railHeadY, textAlign: "center", padding: "0 20px", zIndex: 3, color: ink }}>
              <h2 style={{ fontFamily: "var(--serif)", fontSize: "clamp(32px,4.5vw,54px)", margin: 0 }}>Where to?</h2>
            </motion.div>

            <motion.div
              style={{ y: entryY, rotateX: entryRotateX, opacity: entryOpacity, width: "100%", marginTop: 18, perspective: 1200 }}
              className="carousel__body"
            >
              <motion.div
                className="carousel__slider"
                style={{ x: trackX, width: trackW, transformStyle: "preserve-3d" }}
              >
                {destinations.map((d, i) => (
                  <CarouselItem key={d.to} index={i} pos={pos} itemW={size.itemW} itemH={size.itemH} />
                ))}
              </motion.div>
            </motion.div>

            <div style={{ display: "flex", gap: 10, alignItems: "center", justifyContent: "center", flexWrap: "wrap", padding: "0 16px", marginTop: 18 }} aria-label="Carousel position">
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
                  {d.title}{i < destinations.length - 1 ? " \u00b7" : ""}
                </span>
              ))}
            </div>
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
