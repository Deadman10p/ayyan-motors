import { useState } from "react";
import { Link } from "react-router-dom";
import { Gavel, Trophy, Clock } from "lucide-react";
import { auctions, type Auction } from "../data";
import { useApp } from "../context/AppContext";

function AuctionCard({ a }: { a: Auction }) {
  const { fmtPrice, showToast, signedIn } = useApp();
  const [bid, setBid] = useState(a.currentBid + 500);
  const [placed, setPlaced] = useState(false);
  const [current, setCurrent] = useState(a.currentBid);

  const place = (e: React.FormEvent) => {
    e.preventDefault();
    if (bid <= current) { showToast("Your bid must be higher than the current bid."); return; }
    setCurrent(bid);
    setPlaced(true);
    showToast("Bid placed on the " + a.car + ". You are the highest bidder.");
  };

  return (
    <article className="car-card" style={{ cursor: "default" }}>
      <div style={{ position: "relative" }}>
        <img className="cover" src={a.image} alt={a.car} style={{ objectPosition: a.pos }} />
        <span className={a.status === "Open" ? "chip chip-accent" : "chip"} style={{ position: "absolute", top: 12, left: 12 }}>{a.status}</span>
      </div>
      <div className="body">
        <h3 style={{ fontSize: 21, margin: "0 0 4px" }}>{a.car}</h3>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 12px", display: "flex", gap: 6, alignItems: "center" }}>
          <Clock size={15} aria-hidden /> {a.ends} · {a.bids} bids
        </p>
        <p className="num" style={{ fontWeight: 800, fontSize: 19, margin: "0 0 14px" }}>
          Current bid {fmtPrice(current)}
        </p>

        {a.status === "Open" ? (
          <form onSubmit={place}>
            <label className="flabel" htmlFor={"bid-" + a.id}>Your bid</label>
            <div className="input-row">
              <input id={"bid-" + a.id} type="number" min={current + 1} className="field num" style={{ flex: "1 1 130px" }} value={bid} onChange={(e) => setBid(Number(e.target.value))} />
              <button type="submit" className="btn btn-accent" style={{ padding: "10px 18px" }}>
                <Gavel size={16} aria-hidden /> Place bid
              </button>
            </div>
            {placed ? <p role="status" style={{ fontSize: 13, fontWeight: 600, color: "var(--accent)", marginTop: 10 }}>You are winning. If you win, we will message you on WhatsApp with next steps.</p> : null}
            {!signedIn ? <p className="muted" style={{ fontSize: 13, marginTop: 8 }}>Sign in first so we can reach the winning bidder.</p> : null}
          </form>
        ) : a.status === "Upcoming" ? (
          <Link to="#register" className="btn btn-ghost" style={{ width: "100%", justifyContent: "center" }}>Register to bid when it opens</Link>
        ) : (
          <p style={{ display: "flex", gap: 8, alignItems: "center", fontWeight: 600, margin: 0 }}>
            <Trophy size={18} aria-hidden /> Closed — sold for {fmtPrice(a.currentBid)}
          </p>
        )}
      </div>
    </article>
  );
}

export default function AuctionPage() {
  const { showToast } = useApp();
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", interest: "" });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSent(true);
    showToast("Application received. If accepted, you can join auctions with your email.");
  };

  return (
    <div className="wrap" style={{ padding: "110px 20px 70px" }}>
      <h1 style={{ fontSize: "clamp(34px,5vw,54px)", margin: "0 0 8px" }}>Auctions</h1>
      <p className="muted" style={{ maxWidth: 600 }}>
        Live cars, open bidding. To bid you must first apply and be accepted — then place your bid on any open auction below.
        Winners are told here and then contacted on WhatsApp with collection details.
      </p>

      <div className="grid-cars" style={{ marginTop: 28 }}>
        {auctions.map((a) => <AuctionCard key={a.id} a={a} />)}
      </div>

      <section id="register" className="panel" style={{ padding: 26, marginTop: 44 }} aria-labelledby="reg-h">
        <h2 id="reg-h" style={{ fontSize: 28, margin: "0 0 8px" }}>Apply to bid</h2>
        <p className="muted" style={{ maxWidth: 600 }}>Fill this form once. An admin reviews every application. On acceptance you can enter open auctions and place bids.</p>
        {sent ? (
          <p role="status" style={{ fontWeight: 600, color: "var(--accent)" }}>
            Thank you, {form.name.split(" ")[0]}. Your application is with our team. Watch your email for acceptance.
          </p>
        ) : (
          <form onSubmit={submit} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 14, maxWidth: 900 }}>
            <div>
              <label className="flabel" htmlFor="a-name">Full name</label>
              <input id="a-name" required className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <label className="flabel" htmlFor="a-email">Email</label>
              <input id="a-email" required type="email" className="field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="flabel" htmlFor="a-phone">Phone / WhatsApp</label>
              <input id="a-phone" required className="field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <label className="flabel" htmlFor="a-interest">Auction you are interested in</label>
              <select id="a-interest" className="field" value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })}>
                <option value="">Any open auction</option>
                {auctions.map((a) => <option key={a.id} value={a.car}>{a.car}</option>)}
              </select>
            </div>
            <div style={{ display: "flex", alignItems: "end" }}>
              <button type="submit" className="btn btn-accent" style={{ width: "100%", justifyContent: "center" }}>Submit application</button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
