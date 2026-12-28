import { useState } from "react";
import { Gavel, Plus, RefreshCw } from "lucide-react";
import { api, messageOf } from "../api";
import { useApp } from "../context/AppContext";
import { loadAdminState, useAdminState, type AuctionRecord } from "../adminStore";

const price = (n:number)=>n.toLocaleString("en-US",{style:"currency",currency:"USD",minimumFractionDigits:0});

export function AuctionDesk({open}:{open:(lot?:AuctionRecord)=>void}) {
  const {sale,auctions,applications,auctionReady} = useAdminState();
  const {showToast} = useApp();
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const previous = sale?.mode || "off";
  const staged = auctions.filter(a=>a.lifecycle==="scheduled" && (!sale || sale.id===a.saleId)).length;
  const prompts:Record<string,string> = {
    live:"Enable bidding on "+staged+" scheduled lot(s)? Future lots will open at their listed time.",
    off:"End all open lots and finalise winning bids? Future lots will return to the schedule.",
    close:"End this lot now and finalise its result?",
    settle:"Mark this deal as settled? Confirm the handover with the sales team first.",
  };
  async function command(mode:string,lotId?:string) {
    if (busy || (prompts[mode] && !window.confirm(prompts[mode]))) return;
    setBusy(true);
    setError("");
    try {
      if (mode!=="refresh") await api("/api/admin/auction",{method:"POST",body:{mode,lotId,sessionId:sale?.id || null,previous}});
      await loadAdminState();
      showToast(mode==="refresh"?"Auction desk refreshed.":"Auction updated.");
    } catch(e) {
      setError(messageOf(e));
      await loadAdminState().catch(()=>{});
    } finally {setBusy(false);}
  }
  return <div className="auction-desk">
    <section className="desk-sale">
      <div>
        <span><Gavel size={16}/> Auction room · {previous==="off"?"Off":previous==="preview"?"Private preview":"On"}</span>
        <h2>{previous==="live"?"Sale in progress":staged+" "+(staged===1?"lot":"lots")+" scheduled"}</h2>
        <p>{!auctionReady?"Live access is disabled. Configure private auction storage before opening the room.":
          previous==="live"?"The room closes after the final lot. Bids in the last two minutes extend that lot by two minutes.":
          previous==="preview"?"Approved bidders can see the vehicles. Enable bidding to begin.":"Only scheduled lots enter a sale. Review applications below."}</p>
      </div>
      <div className="desk-switch">
        {previous==="off" && <button className="btn btn-ghost" disabled={busy || !staged || !auctionReady} onClick={()=>command("preview")}>Preview only</button>}
        {previous!=="live" && <button className="btn btn-accent" disabled={busy || !staged || !auctionReady} onClick={()=>command("live")}>Enable bidding</button>}
        {previous!=="off" && <button className="btn btn-ghost" disabled={busy} onClick={()=>command("off")}>{previous==="preview"?"Hide preview":"End sale"}</button>}
      </div>
    </section>
    {error && <p role="alert">{error}</p>}
    <header><h2>Sale catalogue</h2>
      <button aria-label="Refresh auction desk" className="icon-btn" disabled={busy} onClick={()=>command("refresh")}><RefreshCw size={16}/></button>
      <button className="btn btn-accent" onClick={()=>open()}><Plus size={16}/> New auction</button>
    </header>
    {!auctions.length && <p className="muted">Add the first vehicle, set a minimum increment and choose a closing time.</p>}
    {auctions.map(lot=>{
      const winner = lot.winner && applications.find(a=>a.kind==="auction" && a.userId===lot.winner);
      return <article key={lot.id}>
        <img src={lot.image} alt=""/>
        <div><small>{lot.lifecycle}{lot.saleId && lot.saleId===sale?.id?" · In room":""}</small><h3>{lot.car}</h3>
          {lot.closesAt && <p>{lot.closedAt?"Closed":"Closes"} {new Date(lot.closedAt || lot.closesAt).toLocaleString()}</p>}
          {lot.reference && <p><strong>{lot.reference}</strong> · {winner && winner.applicant} · {winner && winner.phone}</p>}
        </div>
        <div><strong>{price(lot.currentBid)}</strong> · {lot.bids} bids
          <p>{lot.reservePrice?"Reserve "+price(lot.reservePrice):"No reserve"}</p></div>
        {lot.lifecycle==="live" && lot.saleId && <button className="btn btn-ghost" disabled={busy} onClick={()=>command("close",lot.id)}>End lot</button>}
        {!lot.saleId && ["draft","scheduled"].includes(lot.lifecycle) && <button className="btn btn-ghost" onClick={()=>open(lot)}>Edit lot</button>}
        {lot.lifecycle==="ended" && (lot.reference ? <button className="btn btn-ghost" disabled={busy} onClick={()=>command("settle",lot.id)}>Mark settled</button>: <span>Unsold</span>)}
      </article>;
    })}
  </div>;
}
