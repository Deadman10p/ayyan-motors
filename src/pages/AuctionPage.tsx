import { WhatsAppLink } from "../components/ContactLinks";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, Clock3, Gavel, Minus, Plus, RefreshCw, ShieldCheck, Trophy } from "lucide-react";
import { addApplication } from "../adminStore";
import { CURRENCIES, useApp } from "../context/AppContext";
import { api, messageOf } from "../api";
import { waLink } from "../data";
import "./auction.css";

type Lot = {
  id:string; car:string; image:string; description?:string; live:boolean; opensAt?:string; closesAt:string;
  highMinor?:number; minimum:number; increment:number; leading:boolean; count:number; reserve:boolean|null;
  history:{sequence:number; amountMinor:number; at:string; mine:boolean}[];
};
type Room = {
  serverNow:number; mode:"off"|"preview"|"live"; status?:string; note?:string; channel?:string; lots:Lot[];
  wins:{id:string;car:string;amountMinor:number;reference:string;settled:boolean}[];
};
const usd = (n:number) => (n/100).toLocaleString("en-US",{style:"currency",currency:"USD",minimumFractionDigits:n%100 ? 2 : 0});
const pad = (n:number) => String(n).padStart(2,"0");
const date = (value:string) => new Date(value).toLocaleString(undefined,{month:"short",day:"numeric",hour:"numeric",minute:"2-digit",timeZoneName:"short"});
function clock(delta:number) {
  const s = Math.max(0,Math.ceil(delta/1000));
  return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(pad).join(":");
}

function useRoom() {
  const [room,setRoom] = useState<Room>();
  const [error,setError] = useState("");
  // A lot is immutable while in the room. Only download its photo once per sale.
  const previous = useRef<Room | undefined>(undefined);
  const sequence = useRef(0);
  const baseline = useRef(0);
  const [now,setNow] = useState(0);
  const [visible,setVisible] = useState(!document.hidden);
  const refresh = useCallback(async () => {
    const id = ++sequence.current;
    const before = performance.now();
    try {
      const prior = previous.current;
      const next = await api<Room>("/api/auction/room"+(prior?.channel ? "?known="+encodeURIComponent(prior.channel) : ""));
      if (next.channel && next.channel===prior?.channel) {
        for (const lot of next.lots) lot.image ||= prior.lots.find(a=>a.id===lot.id)?.image || "";
      }
      if (sequence.current !== id) return;
      baseline.current = next.serverNow - (before+performance.now())/2;
      setNow(baseline.current+performance.now());
      previous.current = next;
      setRoom(next);
      setError("");
    } catch (e) {
      if (sequence.current === id) setError(messageOf(e));
    }
  },[]);
  useEffect(()=>{
    void refresh();
    function resume() {
      setVisible(!document.hidden);
      if (!document.hidden) void refresh();
    }
    document.addEventListener("visibilitychange",resume);
    window.addEventListener("online",resume);
    window.addEventListener("pageshow",resume);
    return ()=>{
      sequence.current++;
      document.removeEventListener("visibilitychange",resume);
      window.removeEventListener("online",resume);
      window.removeEventListener("pageshow",resume);
    };
  },[refresh]);

  // No interval, subscription or Realtime bundle while the room is off.
  const channel = room?.channel;
  useEffect(()=>{
    if (!channel || !visible) return;
    let closed = false, connected = false, dispose:()=>void = ()=>{};
    let queued = 0;
    const sync = () => {
      if (!queued && !closed) queued = window.setTimeout(()=>{ queued=0; void refresh(); },120);
    };
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
    if (url && key) void import("@supabase/supabase-js").then(({createClient})=>{
      if (closed) return;
      const client = createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
      const feed = client.channel("auction-"+channel).on("broadcast",{event:"refresh"},sync)
        .subscribe(status=>{ connected = status === "SUBSCRIBED"; if (connected) sync(); });
      dispose = ()=>{ void client.removeChannel(feed); };
    }).catch(()=>{ connected=false; });
    let ticks = 0;
    const timer = window.setInterval(()=>{
      setNow(baseline.current+performance.now());
      if (++ticks >= (connected ? 30 : 5)) { ticks=0; sync(); }
    },1000);
    return ()=>{ closed=true; clearInterval(timer); clearTimeout(queued); dispose(); };
  },[visible,channel,refresh]);

  useEffect(()=>{
    if (!room?.channel || !visible) return;
    const deadline = Math.min(...room.lots.map(l =>
      room.mode==="live" && !l.live && l.opensAt ? Date.parse(l.opensAt) : Date.parse(l.closesAt)));
    const wait = deadline - baseline.current - performance.now();
    if (wait > 2_147_000_000) return;
    const timer = window.setTimeout(()=>void refresh(),Math.max(200,wait+200));
    return ()=>clearTimeout(timer);
  },[room,visible,refresh]);
  return {room,now,error,refresh};
}

function Entrance({room,refresh}:{room?:Room;refresh?:()=>Promise<void>}) {
  const {user} = useApp();
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const approved = room?.status==="approved";
  const apply = !room?.status || ["more-info","rejected","withdrawn"].includes(room.status);
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || busy) return;
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await addApplication("auction",{applicant:String(fields.get("name")),phone:String(fields.get("phone")),
        email:user.email,detail:String(fields.get("detail"))});
      await refresh?.();
    } catch (e) {setError(messageOf(e));}
    finally {setBusy(false);}
  }
  return <div className="sale-entry">
    <div className="sale-portrait">
      <div className="sale-kicker"><span/> Ayyan Motors Ltd</div>
      <h1>The auction<br/><i>room.</i></h1>
      <div className="sale-caption"><Gavel size={18}/> Vehicle auctions <span/> Kampala, Uganda</div>
    </div>
    <section className="sale-gate">
      <div className="sale-kicker"><ShieldCheck size={18}/> Bidder access</div>
      {!user ? <>
        <h2>Take your seat</h2>
        <p>Sign in to apply or return to a sale. Approved buyers can preview vehicles, follow every bid and place offers in real time.</p>
        <ol><li>Apply with your WhatsApp number.</li><li>Wait for approval from our team.</li><li>Join the room when a sale opens.</li></ol>
        <Link to="/login?next=/auctions" className="btn btn-accent">Sign in to continue <ArrowRight size={17}/></Link>
        <Link className="sale-link" to="/signup?next=/auctions">Create an account <ArrowUpRight size={15}/></Link>
      </> : user.role==="admin" ? <>
        <h2>Auction desk</h2><p>Review applications, prepare vehicles and manage the sale from your dashboard.</p>
        <Link to="/admin" className="btn btn-accent">Open dashboard <ArrowRight size={16}/></Link>
      </> : apply ? <>
        <h2>Apply to bid</h2>
        <p>{room?.note || "Our team will review your application before you can enter the room."}</p>
        <form onSubmit={submit}>
          <label>Full name<input className="field" name="name" autoComplete="name" defaultValue={user.name} required maxLength={120}/></label>
          <label>WhatsApp number<input className="field" name="phone" type="tel" autoComplete="tel" placeholder="+256 700 000 000" defaultValue={user.phone} required maxLength={30}/></label>
          <label>What are you looking for?<input className="field" name="detail" placeholder="Vehicle, model or intended use" maxLength={500} required/></label>
          <label className="sale-check"><input type="checkbox" required/> <span>I agree to the <Link to="/terms" target="_blank">auction terms</Link> and understand that a bid is an offer to buy.</span></label>
          {error && <p role="alert">{error}</p>}
          <button className="btn btn-accent" disabled={busy}>{busy?"Sending…":"Submit application"} <ArrowRight size={17}/></button>
        </form>
      </> : <>
        <h2>{approved?"No live auctions":room?.status==="suspended"?"Access suspended":"Under review"}</h2>
        <p>{approved?"You’re approved. Return here for the next preview or live sale.":room?.note || "We’ve received your application. Check back here for the team’s decision."}</p>
        <button className="btn btn-ghost" onClick={refresh}><RefreshCw size={16}/> Check again</button>
        <Link className="sale-link" to="/vehicles">Browse vehicles <ArrowUpRight size={15}/></Link>
      </>}
    </section>
  </div>;
}

function Console({lot,room,now,refresh,offline}:{lot:Lot;room:Room;now:number;refresh:()=>Promise<void>;offline:boolean}) {
  const {currency,setCurrency} = useApp();
  const [steps,setSteps] = useState(0);
  const [review,setReview] = useState<{amount:number;key:string}>();
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState("");
  const total = lot.minimum + steps * lot.increment;
  const preview = room.mode==="preview";
  const target = !lot.live && !preview && lot.opensAt ? lot.opensAt : lot.closesAt;
  const left = Date.parse(target)-now;
  const blocked = !lot.live || left<=0 || offline || lot.leading || busy;
  const changed = review && review.amount !== total;
  async function confirm() {
    if (blocked || !review || changed) return;
    setBusy(true);
    try {
      await api("/api/auction/bid",{method:"POST",body:{lotId:lot.id,key:review.key,amountMinor:review.amount}});
      setNotice("Bid accepted at "+usd(review.amount)+".");
      setSteps(0);
      setReview(undefined);
    } catch (e) {setNotice(messageOf(e));}
    finally {await refresh(); setBusy(false);}
  }
  return <aside className="sale-console">
    <div className={"sale-time"+(left<=120000 && lot.live?" final":"")}>
      <span><Clock3 size={16}/>{preview?"Preview":lot.live?"Time left":"Opens in"}</span>
      <strong>{preview?"View only":clock(left)}</strong>
    </div>
    <div className="sale-offer">
      <div className="sale-kicker">{lot.count?"Highest bid":"Opening price"} · USD</div>
      <div className="sale-price" aria-live="polite">{usd(lot.highMinor ?? lot.minimum)}</div>
      <div className="sale-meta">{lot.count} {lot.count===1?"bid":"bids"} · {lot.reserve===null?"No reserve":lot.reserve?"Reserve met":"Reserve not met"}</div>
      {lot.leading ? <p className="sale-lead"><Check size={18}/> You’re leading</p> : !lot.live ?
        <p>{preview?"Bidding opens when the team starts the sale.":"Opens "+date(target)}</p> :
        <>
          <div className="sale-step">
            <button aria-label="Decrease bid" disabled={!steps || !!review || busy} onClick={()=>setSteps(steps-1)}><Minus size={17}/></button>
            <strong>{usd(total)}</strong>
            <button aria-label="Increase bid" disabled={!!review || busy || total+lot.increment>1e11} onClick={()=>setSteps(steps+1)}><Plus size={17}/></button>
          </div>
          <div className="sale-meta">Increments of {usd(lot.increment)}</div>
          {review ? <div className="sale-review">
            <p>{changed?"The price changed. Review the new minimum.":"Offer "+usd(review.amount)+" USD for "+lot.car+"?"}</p>
            {!changed && <button className="btn btn-accent" disabled={blocked} onClick={confirm}>{busy?"Submitting…":"Confirm "+usd(review.amount)}</button>}
            <button className="sale-link" disabled={busy} onClick={()=>{setReview(undefined);setSteps(0);setNotice("");}}>Back to bidding</button>
          </div> : <button className="btn btn-accent" disabled={blocked} onClick={()=>{setNotice("");setReview({amount:total,key:Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,"0")).join("")});}}><Gavel size={16}/> Review bid</button>}
        </>}
      {notice && <p role="status">{notice}</p>}
      <div className="sale-fx">
        <select aria-label="Display currency" value={currency.code} onChange={e=>setCurrency(CURRENCIES.find(c=>c.code===e.target.value)!)}>
          {CURRENCIES.map(c=><option key={c.code}>{c.code}</option>)}
        </select>
        {currency.code==="USD"?"Bids are in USD":"≈ "+( (lot.leading || !lot.live ? lot.highMinor ?? lot.minimum : total)*currency.rate/100).toLocaleString(undefined,{style:"currency",currency:currency.code})+" estimate"}
      </div>
    </div>
    <p className="sale-rule">A bid in the final two minutes adds two minutes to the closing time.</p>
  </aside>;
}

function BuyerRoom() {
  const {room,now,error,refresh} = useRoom();
  const [selected,setSelected] = useState("");
  const lot = room?.lots.find(a=>a.id===selected) || room?.lots[0];
  return <>
    {error && <div className="sale-warning" role="alert">{error} <button className="btn btn-ghost" onClick={refresh}>Refresh</button></div>}
    {!room ? !error && <p className="account-loading">Checking bidder access…</p> : <>
      {room.wins.map(w=><section className="sale-win" key={w.id}>
        <Trophy size={30}/><div><div className="sale-kicker">{w.settled?"Settled":"Winning bid"} · {w.reference}</div>
        <h2>{w.car} · {usd(w.amountMinor)}</h2></div>
        {!w.settled && <WhatsAppLink className="btn btn-accent" href={waLink("Hello Ayyan Motors, I won "+w.car+" at "+usd(w.amountMinor)+" USD. My reference is "+w.reference+". Please confirm payment and collection details.")}
          onClick={()=>void api("/api/auction/handoff",{method:"POST",body:{lotId:w.id}}).catch(()=>{})}>Continue on WhatsApp</WhatsAppLink>}
      </section>)}
      {!lot ? <Entrance room={room} refresh={refresh}/> : <section className="sale-floor">
        <header><div className="sale-kicker"><span/>{room.mode==="preview"?"Private preview":lot.live?"Live auction":"Scheduled sale"}</div>
          <span>Lot {pad(room.lots.indexOf(lot)+1)} / {pad(room.lots.length)}</span>
          <button className="sale-link" onClick={refresh}><RefreshCw size={15}/> Refresh</button>
        </header>
        {room.lots.length>1 && <nav aria-label="Lots">{room.lots.map((a,i)=><button key={a.id} aria-pressed={lot.id===a.id} onClick={()=>setSelected(a.id)}>{pad(i+1)} · {a.car}</button>)}</nav>}
        <div className="sale-grid">
          <div className="sale-photo"><img className="sale-backdrop" src={lot.image} alt=""/><img src={lot.image} alt={lot.car}/></div>
          <div className="sale-info"><h1>{lot.car}</h1><div className="sale-meta">Closes {date(lot.closesAt)}</div><p>{lot.description}</p></div>
          <Console key={lot.id} lot={lot} room={room} now={now} refresh={refresh} offline={!!error || document.hidden}/>
          <section className="sale-history"><h2>Bid history</h2>
            {!lot.history.length && <p>No bids yet.</p>}
            {lot.history.map(b=><div key={b.sequence}><span>#{pad(b.sequence)}</span>{b.mine?"You":"Bidder"}<time>{new Date(b.at).toLocaleTimeString()}</time><strong>{usd(b.amountMinor)}</strong></div>)}
          </section>
        </div>
      </section>}
    </>}
  </>;
}

export default function AuctionPage() {
  const {user,authLoading} = useApp();
  return <main className="sale">{authLoading ? <p className="account-loading">Checking access…</p> :
    !user || user.role==="admin" ? <Entrance/> : <BuyerRoom key={user.id}/>}</main>;
}
