import { WhatsAppLink } from "../components/ContactLinks";
import { useRef, useState } from "react";
import { ShoppingBasket, X } from "lucide-react";
import Catalogue, {type Entry} from "../components/Catalogue";
import { waLink } from "../data";
import { useCatalogueStatus, usePublishedProducts, type Product } from "../adminStore";
import { useApp } from "../context/AppContext";

const enquiries = [
  {name:"Alloy wheels", category:"Wheels", art:6, detail:"Bolt pattern"},
  {name:"Floor mats", category:"Interior", art:7, detail:"Seat layout"},
  {name:"Roof bars", category:"Exterior", art:8, detail:"Rail spacing"}
];
const ask = (name:string) => waLink("Hello Ayyan Motors, could you check fit, availability and pricing for "+name+"? My vehicle is ");

export default function AccessoriesPage() {
  const { fmtPrice, cart, setQuantity, showToast } = useApp();
  const products = usePublishedProducts();
  const status = useCatalogueStatus();
  const [id,setId] = useState<number>();
  const selected = products.find(p=>p.id===id);
  const sheet = useRef<HTMLDialogElement>(null);
  const enquire = !products.length && status==="ready";
  const add = (p:Product) => {
    const qty = cart[p.id]??0;
    return <button className="btn btn-accent" disabled={qty>=p.stock} onClick={()=>{
      setQuantity(p.id,qty+1);
      showToast(p.name+" added to your basket.");
    }}><ShoppingBasket size={15}/>{!p.stock ? "Out of stock" : qty>=p.stock ? "All in basket" : "Add to basket"}</button>;
  };
  const items:Entry[] = enquire ? enquiries.map(e=>({
    id:e.name, name:e.name, subtitle:e.category+" · By enquiry", watermark:e.category, art:e.art,
    attributes:{category:e.category}, action:{href:ask(e.name)},
    facts:[["Fit check",e.detail],["Quote","WhatsApp"]]
  })) : products.map(p=>{
    const photo = p.img!=="/images/cars/raptor-1.jpg" ? p.img : undefined;
    const art = photo ? undefined : enquiries.find(e=>p.name.toLowerCase()===e.name.toLowerCase())?.art;
    const stock = p.stock ? "In stock" : "Out of stock";
    return {
      id:p.id, name:p.name, subtitle:[p.brand,p.category,art!=null?"Illustration":""].filter(Boolean).join(" · "),
      watermark:p.category, art, photo, price:p.price, keywords:[p.sku,p.note,p.compatibility].join(" "),
      attributes:{category:p.category,brand:p.brand,status:stock},
      action:{open:()=>{setId(p.id);sheet.current?.showModal()}},
      facts:[["Availability",stock],["Order",add(p)]]
    };
  });
  return <main className="wrap page shop">
    <Catalogue title="Accessories" items={items}
      groups={[{key:"category",label:"Category"},{key:"brand",label:"Brands",checks:true},{key:"status",label:"Availability"}]}
      tools={<WhatsAppLink className="shop-sell" aria-label="Ask about a part on WhatsApp" href={ask("a part")}>Ask about a part</WhatsAppLink>}
      note={enquire && <p className="shop-note">Enquiries only. Choose a part to check fit, availability and price on WhatsApp.</p>}>
      <dialog ref={sheet} className="sheet" aria-label="Accessory details">
        <div className="dialog-body">
          <div className="dialog-head"><h2>{selected?.name || "Item unavailable"}</h2>
            <button className="icon-btn" aria-label="Close details" onClick={()=>sheet.current?.close()}><X size={18}/></button>
          </div>
          {selected && <>
            <strong>{fmtPrice(selected.price)}</strong>
            {selected.note && <p>{selected.note}</p>}
            {selected.compatibility && <p>Fits {selected.compatibility}</p>}
            {selected.variants && <p>{selected.variants}</p>}
            <WhatsAppLink className="text-link" href={ask(selected.name)}>Check fit on WhatsApp</WhatsAppLink>
            {add(selected)}
          </>}
        </div>
      </dialog>
    </Catalogue>
  </main>;
}
