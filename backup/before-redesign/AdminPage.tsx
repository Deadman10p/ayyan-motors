import { useState } from "react";
import { BarChart3, Check, Gavel, Images, ShoppingBag, Store, X } from "lucide-react";
import { accessories, auctions, salesCars, marketCars } from "../data";
import { useApp } from "../context/AppContext";

type Row = { id: string; label: string; detail: string; status: string };

const initialSellers: Row[] = [
  { id: "s1", label: "John Doe — Toyota Camry Hybrid", detail: "Private seller · applied 2 days ago", status: "Pending" },
  { id: "s2", label: "Jane Smith — Ford F-150 Lariat", detail: "Affiliate dealer · applied 5 days ago", status: "Approved" },
  { id: "s3", label: "Mike Johnson — Honda Accord Touring", detail: "Private seller · applied today", status: "Pending" },
];
const initialBidders: Row[] = [
  { id: "b1", label: "David Brown", detail: "Wants Ayan GT Coupe · WhatsApp on file", status: "Pending" },
  { id: "b2", label: "Emma Davis", detail: "Wants BMW M3 Competition · verified email", status: "Approved" },
  { id: "b3", label: "Sarah Wilson", detail: "Wants Porsche 911 Carrera S · applied yesterday", status: "Pending" },
];

export default function AdminPage() {
  const { showToast, fmtPrice } = useApp();
  const [sellers, setSellers] = useState(initialSellers);
  const [bidders, setBidders] = useState(initialBidders);
  const [hidden, setHidden] = useState<string[]>([]);
  const [tab, setTab] = useState<"overview" | "listings" | "approvals" | "auctions">("overview");

  const setStatus = (kind: "sellers" | "bidders", id: string, status: string) => {
    const upd = (items: Row[]) => items.map((r) => (r.id === id ? { ...r, status } : r));
    if (kind === "sellers") setSellers(upd(sellers)); else setBidders(upd(bidders));
    showToast("Updated to " + status + ".");
  };

  const pendingTotal = [...sellers, ...bidders].filter((r) => r.status === "Pending").length;
  const auctionRevenue = auctions.filter((a) => a.status === "Closed").reduce((s, a) => s + a.currentBid, 0);

  const renderRows = (kind: "sellers" | "bidders", items: Row[]) => (
    <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
      <table>
        <thead><tr><th scope="col">Applicant</th><th scope="col">Detail</th><th scope="col">Status</th><th scope="col">Action</th></tr></thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id}>
              <td style={{ fontWeight: 600 }}>{r.label}</td>
              <td className="muted">{r.detail}</td>
              <td>{r.status}</td>
              <td>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button type="button" className="btn btn-accent" style={{ padding: "6px 12px", fontSize: 13 }} onClick={() => setStatus(kind, r.id, "Approved")}>
                    <Check size={14} aria-hidden /> Approve
                  </button>
                  <button type="button" className="btn btn-ghost" style={{ padding: "6px 12px", fontSize: 13 }} onClick={() => setStatus(kind, r.id, "Rejected")}>
                    <X size={14} aria-hidden /> Reject
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="wrap" style={{ padding: "110px 20px 70px" }}>
      <h1 style={{ fontSize: "clamp(32px,4.5vw,48px)", margin: "0 0 8px" }}>Admin</h1>
      <p className="muted" style={{ maxWidth: 620 }}>
        Control listings, photos and approvals. Seller applications, auction bidder applications, marketplace cars, showroom cars and accessories all live here.
      </p>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "22px 0" }} role="tablist" aria-label="Admin sections">
        {([
          ["overview", "Overview", BarChart3],
          ["listings", "Listings and images", Images],
          ["approvals", "Approvals", Check],
          ["auctions", "Auctions", Gavel],
        ] as const).map(([key, label, Icon]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={tab === key ? "chip chip-accent" : "chip"} style={{ cursor: "pointer", font: "inherit", display: "inline-flex", gap: 6, alignItems: "center" }}>
            <Icon size={15} aria-hidden /> {label}
            {key === "approvals" && pendingTotal > 0 ? <span className="num">({pendingTotal} pending)</span> : null}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 16 }}>
            <div className="panel" style={{ padding: 20 }}>
              <p className="muted" style={{ margin: "0 0 6px", fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><ShoppingBag size={15} aria-hidden /> Showroom cars</p>
              <p className="num" style={{ fontSize: 34, fontWeight: 800, margin: 0 }}>{salesCars.length}</p>
              <p className="muted" style={{ fontSize: 13, margin: "4px 0 0" }}>{salesCars.filter((c) => c.stock).length} in stock</p>
            </div>
            <div className="panel" style={{ padding: 20 }}>
              <p className="muted" style={{ margin: "0 0 6px", fontSize: 13, display: "flex", gap: 6, alignItems: "center" }}><Store size={15} aria-hidden /> Marketplace cars</p>
              <p className="num" style={{ fontSize: 34, fontWeight: 800, margin: 0 }}>{marketCars.length}</p>
              <p className="muted" style={{ fontSize: 13, margin: "4px 0 0" }}>{marketCars.filter((c) => c.stock).length} available</p>
            </div>
            <div className="panel" style={{ padding: 20 }}>
              <p className="muted" style={{ margin: "0 0 6px", fontSize: 13 }}>Accessories</p>
              <p className="num" style={{ fontSize: 34, fontWeight: 800, margin: 0 }}>{accessories.length}</p>
              <p className="muted" style={{ fontSize: 13, margin: "4px 0 0" }}>Across {new Set(accessories.map((a) => a.category)).size} categories</p>
            </div>
            <div className="panel" style={{ padding: 20 }}>
              <p className="muted" style={{ margin: "0 0 6px", fontSize: 13 }}>Pending approvals</p>
              <p className="num" style={{ fontSize: 34, fontWeight: 800, margin: 0 }}>{pendingTotal}</p>
              <p className="muted" style={{ fontSize: 13, margin: "4px 0 0" }}>Sellers and bidders waiting</p>
            </div>
          </div>

          <h2 style={{ fontSize: 26, margin: "30px 0 12px" }}>Auction results</h2>
          <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
            <table>
              <thead><tr><th scope="col">Car</th><th scope="col">Status</th><th scope="col">Bids</th><th scope="col">Current / sold price</th></tr></thead>
              <tbody>
                {auctions.map((a) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 600 }}>{a.car}</td>
                    <td>{a.status}</td>
                    <td className="num">{a.bids}</td>
                    <td className="num">{fmtPrice(a.currentBid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ marginTop: 12, fontSize: 14 }}>Closed auction revenue: <strong className="num" style={{ color: "var(--ink)" }}>{fmtPrice(auctionRevenue)}</strong>. Winners are notified in the app and on WhatsApp.</p>
        </div>
      ) : null}

      {tab === "listings" ? (
        <div>
          <h2 style={{ fontSize: 26, margin: "0 0 12px" }}>Showroom cars</h2>
          <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
            <table>
              <thead><tr><th scope="col">Car</th><th scope="col">Price</th><th scope="col">Stock</th><th scope="col">Photos</th><th scope="col">Action</th></tr></thead>
              <tbody>
                {salesCars.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td className="num">{fmtPrice(c.price)}</td>
                    <td>{c.stock ? "In stock" : "Out of stock"}</td>
                    <td className="num">{c.gallery.length}</td>
                    <td>
                      <button type="button" className="btn btn-ghost" style={{ padding: "6px 12px", fontSize: 13 }} onClick={() => showToast("Photo manager opened for the " + c.name + ". Replace day or night shots here.")}>
                        <Images size={14} aria-hidden /> Manage photos
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2 style={{ fontSize: 26, margin: "26px 0 12px" }}>Marketplace cars</h2>
          <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
            <table>
              <thead><tr><th scope="col">Car</th><th scope="col">Seller</th><th scope="col">Visibility</th><th scope="col">Action</th></tr></thead>
              <tbody>
                {marketCars.map((c) => {
                  const isHidden = hidden.includes(c.id);
                  return (
                    <tr key={c.id}>
                      <td style={{ fontWeight: 600 }}>{c.name}</td>
                      <td>{c.seller} · {c.sellerType}</td>
                      <td>{isHidden ? "Hidden" : "Live"}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "6px 12px", fontSize: 13 }}
                          onClick={() => {
                            setHidden(isHidden ? hidden.filter((x) => x !== c.id) : [...hidden, c.id]);
                            showToast(isHidden ? c.name + " is live again." : c.name + " hidden from the marketplace.");
                          }}
                        >
                          {isHidden ? "Show listing" : "Hide listing"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h2 style={{ fontSize: 26, margin: "26px 0 12px" }}>Accessories</h2>
          <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
            <table>
              <thead><tr><th scope="col">Item</th><th scope="col">Category</th><th scope="col">Price</th></tr></thead>
              <tbody>
                {accessories.map((a) => (
                  <tr key={a.id}><td style={{ fontWeight: 600 }}>{a.name}</td><td>{a.category}</td><td className="num">{fmtPrice(a.price)}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {tab === "approvals" ? (
        <div>
          <h2 style={{ fontSize: 26, margin: "0 0 12px" }}>Seller applications</h2>
          <p className="muted" style={{ fontSize: 14 }}>People who applied to sell on the marketplace. Approve to let them list; their cars still need your listing check above.</p>
          {renderRows("sellers", sellers)}
          <h2 style={{ fontSize: 26, margin: "26px 0 12px" }}>Auction applications</h2>
          <p className="muted" style={{ fontSize: 14 }}>People who filled the auction form. Approve to let them bid; winners get a WhatsApp message.</p>
          {renderRows("bidders", bidders)}
        </div>
      ) : null}

      {tab === "auctions" ? (
        <div>
          <h2 style={{ fontSize: 26, margin: "0 0 12px" }}>Auction control</h2>
          <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
            <table>
              <thead><tr><th scope="col">Car</th><th scope="col">Status</th><th scope="col">Ends / opens</th><th scope="col">Bids</th><th scope="col">Leader price</th></tr></thead>
              <tbody>
                {auctions.map((a) => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 600 }}>{a.car}</td>
                    <td>{a.status}</td>
                    <td>{a.ends}</td>
                    <td className="num">{a.bids}</td>
                    <td className="num">{fmtPrice(a.currentBid)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 14, marginTop: 12 }}>Open auctions accept bids in the app once a bidder is approved. Closed lots show the sold car and price, and the winner is contacted on WhatsApp.</p>
        </div>
      ) : null}
    </div>
  );
}
