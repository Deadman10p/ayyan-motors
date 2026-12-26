import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowUpRight, ChevronDown, Heart, LogOut, Menu, Moon, ShoppingBasket, Sun, UserRound, X } from "lucide-react";
import { CURRENCIES, useApp } from "../context/AppContext";
import { favourites } from "../store";
import { waLink } from "../data";
import { usePublishedProducts } from "../adminStore";

const links = [
  ["/","Home"], ["/vehicles","Vehicles"], ["/showroom","Showroom"],
  ["/marketplace","Marketplace"], ["/auctions","Auctions"], ["/accessories","Accessories"]
];
const secondary = [["/about","About us"],["/feedback","Feedback"],["/terms","Terms & conditions"]];

export default function Navbar() {
  const { dark, toggleDark, currency, setCurrency, fmtPrice, user, authLoading, signOut, cart, setQuantity } = useApp();
  const saved = favourites.use();
  const products = usePublishedProducts();
  const { pathname, key } = useLocation();
  const root = useRef<HTMLElement>(null);
  const [open,setOpen] = useState<"menu" | "basket" | "account" | null>(null);
  const close = () => setOpen(null);
  const toggle = (v: typeof open) => setOpen(open === v ? null : v);
  useEffect(close, [key]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: Event) => { if (!root.current?.contains(e.target as Node)) close(); };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        root.current?.querySelector<HTMLButtonElement>('[aria-expanded="true"]')?.focus();
        close();
      }
    };
    document.addEventListener("pointerdown",dismiss);
    document.addEventListener("focusin",dismiss);
    document.addEventListener("keydown",esc);
    return () => {
      document.removeEventListener("pointerdown",dismiss);
      document.removeEventListener("focusin",dismiss);
      document.removeEventListener("keydown",esc);
    };
  },[open]);
  const nav = (items: string[][]) => items.map(([to,label]) =>
    <NavLink key={to} to={to} end className={({isActive}) =>
      isActive || (to === "/vehicles" && pathname.startsWith("/car/")) ? "current" : ""}>{label}</NavLink>);
  const entries = Object.entries(cart);
  const count = entries.reduce((s,[,n]) => s+n,0);
  const items = products.filter(p => cart[p.id]);
  const valid = items.length === entries.length && items.every(p=>p.stock>=cart[p.id]);
  const currencyPicker = <select value={currency.code} aria-label="Currency" onChange={e=>setCurrency(CURRENCIES.find(c=>c.code===e.target.value)!)}>
    {CURRENCIES.map(c=><option key={c.code}>{c.code}</option>)}</select>;
  return <header ref={root} className="motor-bar">
    <Link to="/" className="motor-wordmark" aria-label="Ayyan Motors home"><img src="/logo.svg" alt="" width="34" height="34"/>Ayyan Motors</Link>
    <nav className="motor-links" aria-label="Primary">{nav(links)}</nav>
    <div className="motor-tools">
      <button type="button" aria-label={dark?"Switch to day":"Switch to night"} title={dark?"Day mode":"Night mode"} onClick={toggleDark}>{dark?<Sun/>:<Moon/>}</button>
      <button type="button" aria-label={"Basket, "+count+" items"} aria-expanded={open==="basket"} onClick={()=>toggle("basket")}><ShoppingBasket/>{count>0&&<sup>{count}</sup>}</button>
      <a className="motor-chat" href={waLink("Hello Ayyan Motors, I would like to ask about a vehicle.")} target="_blank" rel="noopener noreferrer">Let's chat <ArrowUpRight/></a>
      <button type="button" className="avatar" aria-label="Account" aria-expanded={open==="account"} onClick={()=>toggle("account")}>{user?.name.trim()[0]?.toUpperCase() || <UserRound/>}</button>
      <button type="button" aria-label={open==="menu"?"Close menu":"Open menu"} aria-expanded={open==="menu"} onClick={()=>toggle("menu")}>
        {open==="menu"?<X/>:<><Menu className="small-menu"/><ChevronDown className="wide-menu"/></>}
      </button>
    </div>
    {open && <div className="motor-popover" onClick={e=>{if ((e.target as Element).closest("a")) close()}}>
      {open==="menu" && <>
        <nav aria-label="All pages">{nav(links)}{nav(secondary)}</nav>
        <a href={waLink("Hello Ayyan Motors, I have a question.")} target="_blank" rel="noopener noreferrer">Let's chat <ArrowUpRight/></a>
        <label>Currency {currencyPicker}</label>
      </>}
      {open==="account" && <>
        {authLoading?<span>Checking account…</span>:user?<><strong>{user.name}</strong>
          <Link to="/dashboard">My dashboard</Link>
          {user.role==="admin" && <Link to="/admin">Administration</Link>}</>:<>{nav([["/login","Sign in"],["/signup","Create account"]])}</>}
        <Link to="/vehicles?saved=1"><Heart/> Saved vehicles ({saved.length})</Link>
        <label>Currency {currencyPicker}</label>
        {user&&<button onClick={()=>{close();void signOut()}}><LogOut/>Sign out</button>}
      </>}
      {open==="basket" && <>
        <strong>Basket ({count})</strong>
        {entries.length===0?<p className="muted">Your basket is empty.</p>:<>
          {entries.map(([id,n])=>{
            const item=products.find(p=>String(p.id)===id);
            return <div className="basket-line" key={id}>
              <span>{item?.name || "Unavailable item"}<small>{item&&fmtPrice(item.price*n)} {item&&n>item.stock?" · Check stock":""}</small></span>
              <button aria-label="Reduce quantity" onClick={()=>setQuantity(+id,n-1)}>−</button>{n}
              <button aria-label="Increase quantity" disabled={!item||n>=item.stock} onClick={()=>setQuantity(+id,n+1)}>+</button>
            </div>
          })}
          {valid&&<><strong>Subtotal {fmtPrice(items.reduce((s,p)=>s+p.price*cart[p.id],0))}</strong>
            <a href={waLink("Please confirm fit and availability for "+items.map(p=>cart[p.id]+" × "+p.name).join(", "))} target="_blank" rel="noopener noreferrer">Check availability <ArrowUpRight/></a></>}
        </>}
        <Link to="/accessories">Browse accessories</Link>
      </>}
    </div>}
  </header>;
}
