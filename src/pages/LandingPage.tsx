import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion, useInView, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin, MessageCircle, Navigation, Pause, Phone, Play } from "lucide-react";
import { useApp } from "../context/AppContext";
import { usePublishedVehicles, useCatalogueStatus } from "../adminStore";
import { usePreference } from "../preferences";
import CarCard from "../components/CarCard";
import { waLink, type Car } from "../data";
import "./discovery.css";

const slideDuration = 6500;
const slides = [
  {image:"midnight", title:["Cars worth","the drive."], copy:"Vehicle imports and exports from Kampala, Uganda.", label:"Browse vehicles", url:"/vehicles"},
  {image:"gwagon", title:["Inside the","showroom."], copy:"Take a closer look at our trucks, SUVs and vans.", label:"Explore the showroom", url:"/showroom"},
  {image:"mercedes", title:["Your car,","our marketplace."], copy:"Apply to sell your car through Ayyan Motors.", label:"List your vehicle", url:"/marketplace"},
  {image:"bmw", title:["Ready to bid?"], copy:"Apply for bidder access and preview upcoming sales.", label:"View auctions", url:"/auctions"}
];
const services = [
  ["Showroom","/showroom","Browse the collection by make and model."],
  ["Marketplace","/marketplace","Apply to list your own vehicle."],
  ["Auctions","/auctions","Register to bid or enter the auction room."],
  ["Accessories","/accessories","Find parts and extras for your car."]
];
const questions = [
  ["Can I see the actual vehicle?", "Open any listing to see the dealer’s photo gallery. On the vehicles page, switch on Real photos to browse the listings without illustrations."],
  ["How do I arrange a test drive?", "Choose a vehicle, then select Book a test drive. WhatsApp opens with the vehicle already in your message. Suggest a day and time and wait for the team to confirm."],
  ["What should I ask about delivery?", "Send the listing and your destination to the team. Ask for the delivery cost, expected arrival date and which documents are included before you agree to buy."],
  ["Can I sell my own car?", "Use the seller application in Marketplace. Include your contact information and vehicle details so the team can follow up."],
];

function Compare({cars}:{cars:Car[]}) {
  const {fmtPrice}=useApp();
  const [pair,setPair]=useState(["",""]);
  const first=cars.find(c=>c.id===pair[0]) ?? cars.find(c=>cars.some(other=>other!==c && other.type===c.type)) ?? cars[0];
  const second=cars.find(c=>c.id===pair[1] && c!==first) ?? cars.find(c=>c!==first && c.type===first.type) ?? cars.find(c=>c!==first);
  if(!first || !second) return null;
  return <section className="home-compare" aria-labelledby="compare-title">
    <div className="compare-intro">
      <p className="motor-label">Side by side</p>
      <h2 id="compare-title">Which one fits?</h2>
      <p className="muted">Pick two vehicles to compare their prices, mileage and specifications.</p>
      <Link className="text-link" to="/showroom">Explore the showroom <ArrowRight size={16}/></Link>
    </div>
    {[first,second].map((car,i)=>{
      const other=i===0 ? second : first;
      return <div className="compare-choice" key={i}>
        <select aria-label={i===0?"First vehicle":"Second vehicle"} value={car.id}
          onChange={e=>setPair(i===0?[e.target.value,other.id]:[other.id,e.target.value])}>
          {cars.map(c=><option key={c.id} value={c.id} disabled={c===other}>{c.make} {c.model} · {c.year}</option>)}
        </select>
        <Link to={"/car/"+car.id} className="compare-photo">
          <img loading="lazy" key={car.id} src={car.gallery[0]?.src || car.image} alt={car.name} style={{objectPosition:car.gallery[0]?.pos || car.pos}}/>
        </Link>
        <strong className="num">{fmtPrice(car.price)}</strong>
        <dl>{[["Year",car.year],["Mileage",car.km.toLocaleString("en-US")+" km"],["Fuel",car.fuel],["Transmission",car.gear]].map(([label,value])=>
          <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
        <Link to={"/car/"+car.id} className="text-link">View details <ArrowUpRight size={16}/></Link>
      </div>
    })}
  </section>;
}

function SaleCards({ cars }: { cars: Car[] }) {
  const [compact, setCompact] = useState(() => matchMedia("(max-width: 760px)").matches);
  useEffect(() => {
    const media = matchMedia("(max-width: 760px)");
    const resize = () => setCompact(media.matches);
    media.addEventListener("change", resize);
    return () => media.removeEventListener("change", resize);
  }, []);

  if (compact && cars.length > 1) return <SaleDeck cars={cars}/>;
  return <div className="grid-cars">{cars.slice(0,3).map(c=><CarCard key={c.id} car={c}/>)}</div>;
}

function SaleDeck({ cars }: { cars: Car[] }) {
  const reduced = useReducedMotion();
  const [{page, direction}, setSlide] = useState({page:0,direction:1});
  const swiping = useRef(false);
  const wrap = (n:number) => ((n % cars.length) + cars.length) % cars.length;
  const index = wrap(page);

  function turn(step:number) {
    setSlide(previous => ({page:previous.page+step, direction:step}));
  }

  return <div className="sale-deck" role="region" aria-roledescription="carousel" aria-label="Vehicles for sale"
    onKeyDown={e=>{
      if (e.key==="ArrowLeft" || e.key==="ArrowRight") {
        e.preventDefault();
        e.currentTarget.querySelector<HTMLButtonElement>(e.key==="ArrowLeft"?".deck-prev":".deck-next")?.focus({preventScroll:true});
        turn(e.key==="ArrowLeft"?-1:1);
      }
    }}>
    <div className="deck-stack" onDragStart={e=>e.preventDefault()}
      onClickCapture={e=>{
        if (swiping.current && e.detail) {e.preventDefault();e.stopPropagation();}
      }} onPointerDownCapture={()=>{swiping.current=false}}>
      <AnimatePresence initial={false} custom={direction}>
        {cars.slice(0,3).map((_,depth)=>{
          const car = cars[wrap(page+depth)];
          const front = depth === 0;
          return <motion.div key={front?page:"back-"+depth} className="deck-card" inert={!front}
            style={{zIndex:3-depth,touchAction:front?"pan-y pinch-zoom":undefined}}
            initial={reduced?false:{opacity:.75,scale:.955,y:10}}
            animate={{opacity:1-depth*.25,scale:1-depth*.045,y:depth*10,x:0}}
            variants={{depart:(step:number)=>({x:step>0?"-110%":"110%",rotate:step*-7,opacity:0,zIndex:4,pointerEvents:"none" as const})}}
            exit={reduced?{opacity:0}:"depart"}
            transition={{duration:reduced?0:.28,ease:[.2,.75,.24,1]}}
            drag={front?"x":false} dragConstraints={{left:0,right:0}} dragElastic={.86} dragMomentum={false}
            onDragStart={()=>{swiping.current=true}}
            onDragEnd={(_,info)=>{
              const {x,y}=info.offset;
              if(Math.abs(x)>Math.abs(y) && (Math.abs(x)>52 || (Math.abs(x)>18 && Math.abs(info.velocity.x)>420)))
                turn(x<0?1:-1);
            }}>
            <CarCard car={car}/>
          </motion.div>;
        })}
      </AnimatePresence>
    </div>
    <div className="deck-controls">
      <button type="button" className="icon-btn deck-prev" aria-label="Previous vehicle" onClick={()=>turn(-1)}><ArrowLeft size={19}/></button>
      <span aria-live="polite" aria-atomic="true">
        <span className="visually-hidden">{cars[index].name}, vehicle </span>
        <strong>{String(index+1).padStart(2,"0")}</strong> / {String(cars.length).padStart(2,"0")}
      </span>
      <button type="button" className="icon-btn deck-next" aria-label="Next vehicle" onClick={()=>turn(1)}><ArrowRight size={19}/></button>
    </div>
  </div>;
}

// Centre the preview and the two Google Maps actions on the same building.
const office = {lat:0.30792, lng:32.56334};
const destination = encodeURIComponent(office.lat+","+office.lng);
const maps = "https://www.google.com/maps/";
const zoom = 16;
const tileCount = 2 ** zoom;
const tileX = (office.lng + 180) / 360 * tileCount;
const tileY = (1 - Math.asinh(Math.tan(office.lat*Math.PI/180))/Math.PI) / 2 * tileCount;
const tileLeft = Math.round(tileX)-1;
const tileTop = Math.round(tileY)-1;
const tiles = [0,1,2,3].map(i =>
  "https://tile.openstreetmap.org/"+zoom+"/"+(tileLeft+i%2)+"/"+(tileTop+Math.floor(i/2))+".png"
);

function OfficeMap() {
  const [unavailable,setUnavailable] = useState(false);
  return <div className="visit-map">
    <a href={maps+"search/?api=1&query="+destination} target="_blank" rel="noopener" aria-label="Open Access Building in Google Maps">
      {!unavailable && <div className="visit-tiles" aria-hidden
        style={{transform:"translate("+((tileLeft-tileX)*50)+"%,"+((tileTop-tileY)*50)+"%)"}}>
        {tiles.map(url=><img key={url} src={url} alt="" width="256" height="256" loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin" onError={()=>setUnavailable(true)}/>)}
      </div>}
      <div className="office-pin"><strong>Access Building</strong><MapPin size={38} aria-hidden/></div>
      <span className="visit-open">Open in Google Maps <ArrowUpRight size={16}/></span>
    </a>
    {!unavailable && <a className="visit-credit" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap contributors</a>}
  </div>;
}

function Visit({dark}:{dark:boolean}) {
  return <section className="home-visit" aria-labelledby="visit-title">
    <div className="visit-info">
      <p className="motor-label">Kampala · Uganda</p>
      <h2 id="visit-title">Meet us on Rubaga Road.</h2>
      <p>Access Building, Room 302</p>
      <a className="text-link" href={maps+"dir/?api=1&destination="+destination} target="_blank" rel="noopener noreferrer">
        <Navigation size={16}/> Get directions <ArrowUpRight size={15}/>
      </a>
    </div>
    <OfficeMap/>
    <Link className="visit-photo" to="/showroom">
      <img loading="lazy" src={dark?"/images/lot-night.jpg":"/images/lot-day.jpg"} alt=""/>
      <span>Explore the showroom <ArrowUpRight size={20}/></span>
    </Link>
    <div className="visit-info visit-contact">
      <h3>Contact us</h3>
      <p>Tell us which car you’d like to see so we can confirm where to meet you.</p>
      <div>
        <a className="btn btn-accent" href={waLink("Hello Ayyan Motors, I would like to arrange a vehicle viewing.")} target="_blank" rel="noopener noreferrer"><MessageCircle size={17}/> WhatsApp</a>
        <a className="text-link" href="tel:+256758659633"><Phone size={16}/> +256 758 659 633</a>
      </div>
    </div>
  </section>;
}

export default function LandingPage() {
  const {dark} = useApp();
  const catalogueStatus = useCatalogueStatus();
  const cars = usePublishedVehicles().filter(car=>car.stock).sort((a,b)=>Number(b.featured)-Number(a.featured));
  const [body,setBody] = useState("");
  const types = [...new Set(cars.map(car=>car.type))];
  const filter = types.includes(body) ? body : "";
  const matches = filter ? cars.filter(car=>car.type===filter) : cars;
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
      {cars.length>=2 && <Compare cars={cars}/>}
      <motion.section initial={reduced?false:{opacity:0,y:20}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.08}} transition={{duration:.55}}>
        <p className="motor-label">Ayyan Motors · Kampala</p>
        <div className="motor-heading"><h2>For sale now</h2><Link className="text-link" to={filter?"/vehicles?type="+encodeURIComponent(filter):"/vehicles?all=1"}>{filter?"See all in "+filter:"All vehicles"} <ArrowRight size={16}/></Link></div>
        {types.length>1 && <div className="body-options" role="group" aria-label="Browse by body type">
          {["",...types].map(t=><button key={t} aria-pressed={filter===t} onClick={()=>setBody(t)}>
            {t || "All types"} <span>{t?cars.filter(c=>c.type===t).length:cars.length}</span>
          </button>)}
        </div>}
        <SaleCards key={filter} cars={matches}/>
        {!cars.length && <p className="muted">{catalogueStatus==="loading" ? "Loading vehicles…" : "Ask us about current availability or explore the showroom."}</p>}
      </motion.section>
      <Visit dark={dark}/>
      <section aria-label="Services" className="motor-services">{services.map(([label,url,copy],i)=>
        <motion.div key={label} initial={reduced?false:{opacity:0,y:18}} whileInView={{opacity:1,y:0}} viewport={{once:true}} transition={{delay:i*.06}}>
          <Link to={url}><span>{label}<small>{copy}</small></span><ArrowUpRight/></Link>
        </motion.div>)}</section>
      <section className="home-faq">
        <div><p className="motor-label">Buyer’s guide</p><h2>Before you visit</h2>
          <a className="text-link" href={waLink("Hello Ayyan Motors, I have a question about buying a car.")} target="_blank" rel="noopener noreferrer">Ask us on WhatsApp <ArrowUpRight size={16}/></a>
        </div>
        <div>{questions.map(([title,answer])=><details key={title}>
          <summary>{title}</summary><p>{answer}</p>
        </details>)}</div>
      </section>
    </div>
  </main>;
}
