import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Inventory from "../components/Inventory";
import { addApplication, refreshContent, type ApplicationStatus, type Vehicle } from "../adminStore";
import { useApp, type AuthUser } from "../context/AppContext";
import { api, messageOf } from "../api";
import { Field, Modal, Photos } from "./AdminFields";

type Seller = {
  status: ApplicationStatus | null;
  note?: string;
  listings: Pick<Vehicle,"id"|"name"|"price"|"publication"|"availability">[];
};
const endpoint = "/api/me/marketplace";

function SellerPanel({user}:{user:AuthUser}) {
  const {fmtPrice,showToast} = useApp();
  const [seller,setSeller] = useState<Seller>();
  const [creating,setCreating] = useState(false);
  const [photos,setPhotos] = useState<string[]>([]);
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");
  const [reload,setReload] = useState(0);

  useEffect(()=>{
    let current = true;
    api<Seller>(endpoint).then(data=>{if(current) setSeller(data)})
      .catch(e=>{if(current) setError(messageOf(e,"Unable to load your application."))});
    return ()=>{current=false};
  },[reload]);

  function refresh() {
    setError("");
    setReload(n=>n+1);
    void refreshContent().catch(()=>undefined);
  }
  function close() {
    if (busy) return;
    setCreating(false);
    setPhotos([]);
    setError("");
  }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || event.currentTarget.querySelector('[aria-busy="true"]')) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setBusy(true);
    try {
      if (creating) {
        if (!photos.length) return setError("Add at least one photo of your vehicle.");
        if (photos.join("").length > 3900000) return setError("Please choose fewer or smaller photos.");
        setSeller(await api<Seller>(endpoint,{method:"POST",body:{...fields,photos}}));
        setCreating(false);
        setPhotos([]);
        showToast("Listing sent for review.");
      } else {
        await addApplication("seller",{applicant:String(fields.name), email:user.email,
          phone:String(fields.phone), detail:"Car: "+String(fields.car)});
        setSeller({status:"submitted",listings:[]});
        showToast("Seller application received.");
      }
    } catch(e) {
      setError(messageOf(e,"Could not submit. Please try again."));
    } finally {setBusy(false)}
  }
  async function withdraw(id:string) {
    if (busy || !window.confirm("Withdraw this listing from Marketplace?")) return;
    setBusy(true);
    setError("");
    try {
      setSeller(await api<Seller>(endpoint,{method:"DELETE",body:{id}}));
      await refreshContent().catch(()=>undefined);
      showToast("Listing withdrawn.");
    } catch(e) {
      setError(messageOf(e,"Unable to withdraw. Please refresh."));
    } finally {setBusy(false)}
  }

  const status = seller?.status;
  const apply = seller && (!status || ["rejected","more-info","withdrawn"].includes(status));
  const retry = <button className="text-link" disabled={busy} onClick={refresh}>Refresh status</button>;
  return <>
    {error && !creating && <p className="form-error" role="alert">{error}</p>}
    {!seller ? (error ? retry : <p>Checking your application…</p>) :
      status === "approved" ? <>
        <div className="market-actions">
          <button className="btn btn-accent" disabled={busy} onClick={()=>{setError("");setCreating(true)}}>List a vehicle <ArrowRight size={16}/></button>
          {retry}
        </div>
        {seller.listings.map(v=>{
          const live = v.publication === "published" && v.availability === "available";
          return <div key={v.id} className="market-row">
            <div>{live ? <Link className="text-link" to={"/car/"+v.id}>{v.name}</Link> : <strong>{v.name}</strong>}
              <small>{fmtPrice(v.price)} · {live ? "Published" : v.publication==="draft" ? "In review" :
                v.publication==="archived" ? "Archived" : v.availability}</small>
            </div>
            {v.publication !== "archived" && <button className="text-link" disabled={busy} onClick={()=>withdraw(v.id)}>Withdraw</button>}
          </div>
        })}
        {creating && <Modal title="List a vehicle" onClose={close}>
          <form className="desk-editor" onSubmit={submit}>
            <div className="desk-fields">
              <fieldset>
                <Field label="Make"><input className="field" name="make" required maxLength={80}/></Field>
                <Field label="Model"><input className="field" name="model" required maxLength={120}/></Field>
                <Field label="Year"><input className="field" name="year" type="number" min="1900" max="2100" required/></Field>
                <Field label="Body type"><input className="field" name="type" placeholder="SUV" required/></Field>
                <Field label="Fuel"><input className="field" name="fuel" placeholder="Petrol" required/></Field>
                <Field label="Transmission"><input className="field" name="gear" placeholder="Automatic" required/></Field>
                <Field label="Colour"><input className="field" name="color" required/></Field>
                <Field label="Mileage (km)"><input className="field" name="km" type="number" min="0" required/></Field>
                <Field label="Asking price (USD)"><input className="field" name="price" type="number" min="0.01" step="0.01" required/></Field>
              </fieldset>
              <Field label="Condition and history"><textarea className="field" rows={3} name="desc" maxLength={5000} required/></Field>
              <Photos photos={photos} change={setPhotos} uploadsOnly limit={5}/>
              <small>Upload 1–5 photos. Ayyan Motors reviews each car before it appears in Marketplace.</small>
            </div>
            <footer>
              {error && <p role="alert">{error}</p>}
              <button type="button" className="btn btn-ghost" disabled={busy} onClick={close}>Cancel</button>
              <button className="btn btn-accent" disabled={busy}>{busy?"Sending…":"Send for review"}</button>
            </footer>
          </form>
        </Modal>}
      </> : apply ? <>
        {status && <p>{status === "rejected" ? "Application declined." : "Please update your details."} {seller.note}</p>}
        <form className="market-apply" onSubmit={submit}>
          <Field label="Name"><input className="field" name="name" defaultValue={user.name} required maxLength={120}/></Field>
          <Field label="Account email"><input className="field" type="email" value={user.email} readOnly/></Field>
          <Field label="WhatsApp number"><input className="field" type="tel" name="phone" defaultValue={user.phone} placeholder="+256…" required/></Field>
          <Field label="Vehicle"><input className="field" name="car" placeholder="Year, make and model" required maxLength={180}/></Field>
          <button className="btn btn-accent" disabled={busy}>{busy?"Sending…":"Apply to sell"}</button>
        </form>
      </> : <>
        <p role="status">{status==="suspended" ? "Selling access suspended." : "Your seller application is under review."} {seller.note}</p>
        {retry}
      </>}
  </>;
}

export default function MarketplacePage() {
  const {user,authLoading} = useApp();
  return <main className="wrap page shop">
    <Inventory market/>
    <section className="panel shop-application" aria-labelledby="sell-h">
      <div>
        <h2 id="sell-h">Sell with Ayyan Motors</h2>
        <p className="muted">Apply for a seller account. Once approved, you can submit your car for review and track your listings here.</p>
      </div>
      {authLoading ? <p>Checking account…</p> : !user ?
        <div className="market-actions">
          <Link className="btn btn-accent" to="/login?next=/marketplace">Sign in to sell <ArrowRight size={16}/></Link>
          <Link className="text-link" to="/signup?next=/marketplace">Create account</Link>
        </div> : user.role==="admin" ? <Link className="text-link" to="/admin">Open admin centre <ArrowRight size={16}/></Link> :
        <div><SellerPanel key={user.id} user={user}/></div>}
    </section>
  </main>;
}
