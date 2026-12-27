import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import "./gearbox.css";

export const destinations = [
  ["/","Home"], ["/vehicles","Vehicles"], ["/showroom","Showroom"],
  ["/marketplace","Marketplace"], ["/auctions","Auctions"], ["/accessories","Accessories"]
];

type Point = { x:number; y:number };
type Grab = { id:number; start:Point; bounds:DOMRect; moved:boolean };
const neutral = {x:50,y:50};
const position = (gear:number):Point => gear<0 ? neutral : {x:Math.floor(gear/2)*50, y:gear%2*100};
const percent = (n:number) => n+"%";
const clamp = (n:number) => Math.max(0,Math.min(n,100));

export default function Gearbox({onSelect}:{onSelect:()=>void}) {
  const {pathname} = useLocation();
  const navigate = useNavigate();
  const active = destinations.findIndex(([to]) => pathname===to || (to==="/vehicles" && pathname.startsWith("/car/")));
  const reduced = useReducedMotion();
  const rails = useRef<HTMLDivElement>(null);
  const grab = useRef<Grab|null>(null);
  const [drag,setDrag] = useState<{point:Point;gear:number}|null>(null);
  const previous = useRef(active);
  const from = position(previous.current);
  const target = drag?.point ?? position(active);
  const crossing = !drag && !reduced && from.x!==target.x;
  useEffect(()=>{previous.current=active},[active]);

  function cancel() {
    grab.current = null;
    setDrag(null);
  }
  useEffect(()=>{
    const escape = (e:KeyboardEvent)=>{if(e.key==="Escape")cancel()};
    window.addEventListener("keydown",escape);
    window.addEventListener("blur",cancel);
    return ()=>{window.removeEventListener("keydown",escape);window.removeEventListener("blur",cancel)};
  },[]);

  function start(e:PointerEvent<HTMLDivElement>) {
    if(e.button!==0 || !e.isPrimary || !rails.current) return;
    const bounds=rails.current.getBoundingClientRect();
    grab.current={id:e.pointerId,bounds,start:{x:e.clientX,y:e.clientY},moved:false};
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  // Move along a vertical slot or the neutral rail. Release in the middle,
  // between slots, or outside the plate to return to the current route.
  function project(e:PointerEvent<HTMLDivElement>, g:Grab) {
    const {width,height,left,top}=g.bounds;
    const x=(e.clientX-left)/width*100, y=(e.clientY-top)/height*100;
    const col=Math.round(clamp(x)/50);
    const inside=x>=-14 && x<=114 && y>=-50 && y<=150;
    const engaged=inside && Math.abs(x-col*50)<14 && Math.abs(y-50)>22;
    return {
      point:engaged ? {x:col*50,y:clamp(y)} : {x:clamp(x),y:50},
      gear:engaged ? col*2+Number(y>50) : -1
    };
  }
  function move(e:PointerEvent<HTMLDivElement>) {
    const g=grab.current;
    if(!g || e.pointerId!==g.id) return;
    if(!g.moved && Math.hypot(e.clientX-g.start.x,e.clientY-g.start.y)<4) return;
    g.moved=true;
    setDrag(project(e,g));
  }
  function release(e:PointerEvent<HTMLDivElement>) {
    const g=grab.current;
    if(!g || e.pointerId!==g.id) return;
    const gear=g.moved ? project(e,g).gear : active;
    cancel();
    if(gear>=0) {
      previous.current=gear;
      navigate(destinations[gear][0]);
      onSelect();
    }
  }
  const selected=drag ? drag.gear : active;
  return <nav className={'gearbox'+(drag?' shifting':'')} aria-label="Primary">
    <div className="gear-rails" ref={rails}>
      <div className="gear-channel" aria-hidden="true"><i/><i/><i/></div>
      {destinations.map(([to,label],i)=>{
        const {x,y}=position(i);
        return <Link key={to} to={to} draggable={false} onClick={onSelect}
          className={"gear-slot"+(i===selected?" selected":"")} style={{left:percent(x),top:percent(y)}}
          aria-current={i===active?"page":undefined} title={"Gear "+(i+1)+" · "+label}
          onKeyDown={e=>{
            const next=({ArrowRight:i+2,ArrowLeft:i-2,ArrowUp:i-i%2,ArrowDown:i-i%2+1,Home:0,End:5} as Record<string,number>)[e.key];
            if(next===undefined||e.metaKey||e.altKey||e.ctrlKey)return;
            e.preventDefault();
            rails.current?.querySelectorAll("a")[next]?.focus();
          }}>
          <span aria-hidden="true">{i+1}</span><strong>{label}</strong>
        </Link>
      })}
      <motion.div className="shift-knob" aria-hidden="true" title="Drag to shift, or choose a page"
        initial={false}
        animate={crossing ? {
          left:[percent(from.x),percent(from.x),percent(target.x),percent(target.x)],
          top:[percent(from.y),"50%","50%",percent(target.y)]
        } : {left:percent(target.x), top:percent(target.y)}}
        transition={reduced||drag ? {duration:0} : crossing ? {duration:.35,times:[0,.26,.74,1],ease:"easeInOut"} : {duration:.17}}
        onPointerDown={start} onPointerMove={move} onPointerUp={release}
        onPointerCancel={cancel} onLostPointerCapture={cancel}>
        <span>{selected<0?"N":selected+1}</span>
      </motion.div>
    </div>
    <p className="gear-hint">{drag ? (selected<0?"Release to cancel":"Release for "+destinations[selected][1]) : "Drag the shifter or tap a page"}</p>
  </nav>;
}
