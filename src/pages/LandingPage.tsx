import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, CalendarDays, Car, Heart, Pause, Play, Search, Truck } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePublishedVehicles } from "../adminStore";
import { usePreference } from "../preferences";
import CarCard from "../components/CarCard";

const slideDuration = 6500;
const slides = [
  {image:"midnight", title:["Cars worth","the drive."], copy:"Vehicle imports and exports from Kampala, Uganda.", label:"Browse vehicles", url:"/vehicles"},
  {image:"gwagon", title:["Inside the","showroom."], copy:"Take a closer look at our trucks, SUVs and vans.", label:"Explore the showroom", url:"/showroom"},
  {image:"mercedes", title:["Your car,","our marketplace."], copy:"Apply to sell your car through Ayyan Motors.", label:"List your vehicle", url:"/marketplace"},
  {image:"bmw", title:["Ready to bid?"], copy:"Explore auction lots and apply for bidder access.", label:"View auctions", url:"/auctions"}
];
const steps = [
  {icon:Search, label:"Browse vehicles"},{icon:Car,label:"Check the details"},
  {icon:Heart,label:"Show interest"},{icon:CalendarDays,label:"Book a test drive"},{icon:Truck,label:"Arrange delivery"}
];
const services = [["Showroom","/showroom"],["Marketplace","/marketplace"],["Auctions","/auctions"],["Accessories","/accessories"]];

export default function LandingPage() {
  const {dark} = useApp();
  const cars = usePublishedVehicles();
  const reduced = useReducedMotion();
  const [slide, setSlide] = usePreference("slide",0,"sessionStorage",v=>typeof v==="number" && Number.isInteger(v) && !!slides[v]);
  const [paused,setPaused] = usePreference("carousel-manually-paused",false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(document.hidden);
  const [touching, setTouching] = useState(false);
  const hero = useRef<HTMLElement>(null);
  const inView = useInView(hero, {amount: .3});
  const playing = inView && !hidden && !paused && !reduced && !focused && !touching;
  const touch = useRef<number|null>(null);
  const x = useMotionValue(0);
  const offset = useSpring(x,{stiffness:65,damping:20});
  const {scrollYProgress} = useScroll({target:hero, offset:["start start","end start"]});
  const drift = useTransform(scrollYProgress,[0,1],[0,85]);
  const item = slides[slide];
  function advance(n:number) {
    setSlide(s=>(s+n+slides.length)%slides.length);
  }
  useEffect(()=>{
    const sync = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  },[]);
  useEffect(()=>{
    if (!playing) return;
    const id = window.setTimeout(()=>setSlide((slide + 1) % slides.length), slideDuration);
    return () => window.clearTimeout(id);
  },[playing,slide,setSlide]);
  return <main>
    <section className={slide===0?"motor-hero lead-slide":"motor-hero"} aria-label="Featured destinations" aria-roledescription="carousel" ref={hero}
      onPointerMove={e=>{if(!reduced && e.pointerType==="mouse") x.set((e.clientX/window.innerWidth-.5)*-18)}}
      onPointerLeave={()=>x.set(0)}
      onTouchStart={e=>{setTouching(true);touch.current=e.touches.length===1 ? e.touches[0].clientX : null}}
      onTouchCancel={()=>{setTouching(false);touch.current=null}}
      onTouchEnd={e=>{
        setTouching(false);
        if(touch.current!==null){
          const dx=e.changedTouches[0].clientX-touch.current;
          if(Math.abs(dx)>60) advance(dx<0?1:-1);
        }
        touch.current=null;
      }}>
      <motion.div className="motor-scene" style={reduced?{}:{x:offset,y:drift}} aria-hidden>
        {slides.map((s,i)=><img key={s.image} alt="" className={i===slide?"visible":""}
          fetchPriority={i===slide?"high":"low"}
          src={i===0?(dark?"/cars-hero/midnight.png":"/cars-hero/daylight.png"):"/cars-hero/"+s.image+"-"+(dark?"night":"day")+".jpg"}/>)}
      </motion.div>
      <div className="hero-message" key={slide} aria-live={playing?"off":"polite"}>
        <h1>{item.title.map(line=><span key={line}>{line}</span>)}</h1>
        <p>{item.copy}</p>
        <Link to={item.url} className="motor-cta" onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}>{item.label}<ArrowUpRight size={19}/></Link>
      </div>
      <div className="hero-progress"><span>0{slide+1}</span> / 0{slides.length}</div>
      <div className="hero-controls">
        <button aria-label="Previous slide" onClick={()=>advance(-1)}><ArrowLeft/></button>
        <div>{slides.map((s,i)=><button aria-label={"Show "+s.label} key={s.image} aria-pressed={slide===i} onClick={()=>advance(i-slide)}>
          <span>{playing && slide===i && <i aria-hidden style={{animationDuration:slideDuration+"ms"}}/>}</span>
        </button>)}
          {!reduced&&<button aria-label={paused?"Play carousel":"Pause carousel"} onClick={()=>setPaused(v=>!v)}>{paused?<Play size={15}/>:<Pause size={15}/>}</button>}
        </div>
        <button aria-label="Next slide" onClick={()=>advance(1)}><ArrowRight/></button>
      </div>
    </section>
    <div className="wrap home-content">
      <motion.section initial={reduced?false:{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.08}} transition={{duration:.55}}>
        <p className="motor-label">Ayyan Motors · Kampala</p>
        <div className="motor-heading"><h2>For sale now</h2><Link className="text-link" to="/vehicles">All vehicles <ArrowRight size={16}/></Link></div>
        <div className="grid-cars">{cars.slice(0,3).map(c=><CarCard key={c.id} car={c}/>)}</div>
        {!cars.length && <p className="muted">Ask us about current availability or explore the showroom.</p>}
      </motion.section>
      <section>
        <p className="motor-label">How it works</p>
        <div className="motor-heading"><h2>From search to delivery</h2><Link to="/vehicles" className="text-link">Choose a test drive <ArrowRight size={16}/></Link></div>
        <ol className="motor-steps">{steps.map(({icon:Icon,label},i)=>
          <motion.li key={label} initial={reduced?false:{opacity:0,y:22}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.15}} transition={{duration:.5,delay:i*.07}}>
            <Icon size={21}/><span>0{i+1}</span><strong>{label}</strong>
          </motion.li>)}</ol>
      </section>
      <section className="motor-services">{services.map(([label,url],i)=>
        <motion.div key={label} initial={reduced?false:{opacity:0,y:18}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*.06}}>
          <Link to={url}>{label}<ArrowUpRight/></Link>
        </motion.div>)}</section>
    </div>
  </main>;
}
