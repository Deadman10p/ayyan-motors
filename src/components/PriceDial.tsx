import { useRef, type PointerEvent } from "react";
import { useApp } from "../context/AppContext";

type Bound = "min" | "max";
type Range = Partial<Record<Bound, number>>;
const angle = (fraction:number) => fraction * 204 - 102;
function position(fraction:number, radius:number) {
  const a = angle(fraction) * Math.PI / 180;
  return {x:120 + radius*Math.sin(a), y:114 - radius*Math.cos(a)};
}
const clamp = (n:number) => Math.max(0,Math.min(1,n));
const compact = new Intl.NumberFormat("en-US", {notation:"compact",maximumFractionDigits:1});

export default function PriceDial({prices, filters, change}: {
  prices:number[]; filters:Range; change:(patch:Range)=>void;
}) {
  const {currency} = useApp();
  const drag = useRef<{id:number; key:Bound} | null>(null);
  const display = (price:number) => Math.round(price*currency.rate);
  const values = prices.map(display);
  const start = Math.min(...values);
  const end = Math.max(...values);
  if (!values.length || start===end) return null;
  const lower = filters.min==null ? start : display(filters.min);
  const upper = filters.max==null ? end : display(filters.max);
  const fraction = (value:number) => clamp((value-start)/(end-start));
  const low = fraction(lower);
  const high = fraction(upper);
  const bounds = ["min","max"] as const;
  const label = (key:Bound) => key==="min" ? "Minimum price" : "Maximum price";
  const setLimit = (key:Bound,value:number) => {
    const amount = key==="min" ? Math.min(value,Math.max(start,upper)) : Math.max(value,Math.min(end,lower));
    change({[key]:amount===(key==="min"?start:end) ? undefined : amount/currency.rate});
  };

  function point(e:PointerEvent<SVGSVGElement>) {
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const {x,y} = new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    if (Math.hypot(x-120,y-114)<27) return;
    const degrees = Math.atan2(x-120,114-y)*180/Math.PI;
    const value = clamp((degrees+102)/204);
    if (e.type==="pointerdown") {
      if (!e.isPrimary || e.button!==0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      const key = value < (low+high)/2 || (low===1 && high===1) ? "min" : "max";
      drag.current = {id:e.pointerId,key};
    }
    if (drag.current?.id!==e.pointerId) return;
    // Round to a readable step while leaving both exact endpoints reachable.
    const step = 10 ** Math.max(0,Math.floor(Math.log10((end-start)/100)));
    const raw = start + value*(end-start);
    const rounded = Math.max(start,Math.min(end,Math.round(raw/step)*step));
    setLimit(drag.current.key, value===0 ? start : value===1 ? end : rounded);
  }
  const left = position(0,99);
  const right = position(1,99);
  const arc = "M"+left.x+" "+left.y+" A99 99 0 1 1 "+right.x+" "+right.y;
  return <section className="shop-range" aria-label="Price range">
    <h3>Price · {currency.code}</h3>
    <div className="price-instrument">
      {bounds.map(key=><input key={key} type="range" aria-label={label(key)+" slider"}
        min={start} max={end} value={key==="min"?lower:upper}
        aria-valuetext={currency.symbol+(key==="min"?lower:upper).toLocaleString("en-US")}
        onChange={e=>setLimit(key,Number(e.target.value))}/>)}
      <svg viewBox="0 0 240 156" aria-hidden="true" onPointerDown={point} onPointerMove={point}
        onLostPointerCapture={e=>{if (drag.current?.id===e.pointerId) drag.current=null}}>
        <path d={arc} fill="none" stroke="#33363c" strokeWidth="5" strokeLinecap="round"/>
        {high>low && <path d={arc} fill="none" stroke="#f33246" strokeWidth="4" pathLength="100"
          strokeDasharray={'0 '+low*100+' '+(high-low)*100+' 101'}/>}
        {Array.from({length:49},(_,i)=>{
          const f=i/48;
          const major=i%6===0;
          const p=position(f,67);
          return <g key={i}>
            <line transform={"rotate("+angle(f)+" 120 114)"} x1="120" x2="120" y1="23" y2={major?34:28}
              stroke={f>=low && f<=high ? major?"#ffffff":"#adb0b6" : "#56585e"} strokeWidth={major?2:1}/>
            {i%12===0 && <text x={p.x} y={p.y+4} textAnchor="middle" fill="#ececf0" fontSize="11" fontWeight="600" paintOrder="stroke" stroke="#111216" strokeWidth="2">
              {compact.format(Math.round(start+(end-start)*f))}
            </text>}
          </g>;
        })}
        <path d="M118 118 L120 63 L122 118 Z" transform={"rotate("+angle(low)+" 120 114)"} fill="#e5e6ed"/>
        <path d="M117 123 L120 60 L123 123 Z" transform={"rotate("+angle(high)+" 120 114)"} fill="#ff3349"/>
        <circle cx="120" cy="114" r="9" fill="#1f2026" stroke="#8e929c" strokeWidth="1.5"/>
        <circle cx="120" cy="114" r="4" fill="#030305"/>
        <text x="120" y="143" textAnchor="middle" fill="#ccd0d7" fontSize="10" letterSpacing="2">{currency.code}</text>
        {bounds.map(key=>{
          const p=position(key==="min"?low:high,99);
          return <circle key={key} className={"dial-"+key} cx={p.x} cy={p.y} r="7"
            fill={key==="min"?"#fff":"#fa213a"} stroke="#09090b" strokeWidth="2"/>;
        })}
      </svg>
    </div>
    <div className="shop-bounds">
      {bounds.map(key=><label key={key}><span>{key==="min"?"From":"To"}</span>
        <div>{currency.symbol}<input aria-label={label(key)} inputMode="numeric"
          placeholder={(key==="min"?start:end).toLocaleString("en-US")}
          value={filters[key]==null ? "" : display(filters[key]).toLocaleString("en-US")}
          onChange={e=>{
            const n=e.target.value.replace(/\D/g,"").slice(0,12);
            change({[key]:n ? Number(n)/currency.rate : undefined});
          }}/></div>
      </label>)}
    </div>
    {lower>upper && <small role="alert">Check the price range.</small>}
  </section>;
}
