import { useEffect, useRef, useState, type ReactNode } from "react";
import { ImagePlus, Link2, X } from "lucide-react";

export function Modal({title, onClose, children, width=720}: {
  title:string; onClose:()=>void; children:ReactNode; width?:number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [failure,setFailure] = useState("");
  useEffect(()=>{
    const dialog = ref.current!;
    dialog.showModal();
    const handler = (e:Event)=>setFailure((e as CustomEvent<string>).detail);
    window.addEventListener("ayan:api-error",handler);
    return ()=>{
      window.removeEventListener("ayan:api-error",handler);
      dialog.close();
    };
  },[]);
  return <dialog ref={ref} aria-label={title} className="desk-modal" style={{width}} onCancel={onClose}>
    <header><h2>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={onClose}><X size={18}/></button></header>
    {failure && <div className="desk-error" role="alert">{failure}</div>}
    {children}
  </dialog>;
}

export function Field({label,children}:{label:string;children:ReactNode}) {
  return <label className="desk-field"><span>{label}</span>{children}</label>;
}

export function Editor({children,save,submit,cancel,error}:{
  children:ReactNode;save:string;submit:()=>Promise<void>;cancel:()=>void;error:string;
}) {
  const [busy,setBusy] = useState(false);
  return <form className="desk-editor" onSubmit={async e=>{
    e.preventDefault();
    if(busy || e.currentTarget.querySelector('[aria-busy="true"]')) return;
    setBusy(true);
    try { await submit() } finally { setBusy(false) }
  }}>
    <div className="desk-fields">{children}</div>
    <footer>
      {error && <p role="alert">{error}</p>}
      <button type="button" className="btn btn-ghost" disabled={busy} onClick={cancel}>Cancel</button>
      <button type="submit" className="btn btn-accent" disabled={busy}>{busy?"Saving…":save}</button>
    </footer>
  </form>;
}

function readPhoto(file:File):Promise<string> {
  return new Promise((resolve,reject)=>{
    if(!file.type.startsWith("image/")) return reject(new Error("Select an image file."));
    const reader=new FileReader();
    reader.onerror=()=>reject(new Error("Could not read "+file.name));
    reader.onload=async ()=>{
      try {
        const original=String(reader.result);
        const img=new Image();
        img.src=original;
        await img.decode();
        if(file.size<150000) return resolve(original);
        // Bound new phone uploads before serialising the listing to JSON.
        const ratio=Math.min(1,1440/Math.max(img.width,img.height));
        const canvas=document.createElement("canvas");
        canvas.width=Math.max(1,Math.round(img.width*ratio));
        canvas.height=Math.max(1,Math.round(img.height*ratio));
        canvas.getContext("2d")!.drawImage(img,0,0,canvas.width,canvas.height);
        const compressed=canvas.toDataURL("image/webp",.82);
        resolve(compressed.length<original.length ? compressed : original);
      } catch {reject(new Error("Unable to open "+file.name+". Try a JPEG, PNG or WebP photo."))}
    };
    reader.readAsDataURL(file);
  });
}

export function Photos({photos,change,limit,keepCover=false,uploadsOnly=false}:{
  photos:string[];change:(items:string[])=>void;limit:number;keepCover?:boolean;uploadsOnly?:boolean;
}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [url,setUrl]=useState("");
  const [linking,setLinking]=useState(false);
  const single=limit===1;
  function add(next:string[]) {
    const items=single ? next : Array.from(new Set([...photos,...next]));
    if(items.length>limit) return setError("Choose up to "+limit+" photos.");
    change(items);
    setError("");
    setUrl("");
    setLinking(false);
  }
  function fromLink() {
    const links=url.split("\n").map(s=>s.trim()).filter(Boolean);
    if(!links.length || links.some(s=>!/^https?:\/\/[^\s]+$/i.test(s) && !/^\/(?!\/).+/.test(s)))
      return setError("Use an image URL or a site path starting with /.");
    add(links);
  }
  return <div className="desk-photos" aria-busy={busy}>
    <div className="desk-photo-actions">
      <label className="desk-upload"><ImagePlus size={17}/>{busy?"Preparing photos…":single ? "Choose photo" : "Add photos"}
        <input type="file" accept={uploadsOnly ? "image/jpeg,image/png,image/webp,image/avif" : "image/*"} disabled={busy} multiple={!single} onChange={async e=>{
          const files=Array.from(e.currentTarget.files||[]);
          e.currentTarget.value="";
          if(!files.length) return;
          if(files.length>limit) return setError("Choose up to "+limit+" photos.");
          setBusy(true);
          try {
            const list:string[]=[];
            for(const file of files) list.push(await readPhoto(file));
            add(list);
          } catch(err) {setError(err instanceof Error?err.message:"Upload failed.")}
          finally {setBusy(false)}
        }}/>
      </label>
      {!uploadsOnly && <button className="text-link" type="button" disabled={busy} aria-expanded={linking} onClick={()=>setLinking(!linking)}><Link2 size={15}/>Use link</button>}
      {!single && <small>{photos.length} / {limit}</small>}
    </div>
    {linking && <div className="desk-link">
      <textarea className="field" aria-label="Photo links" rows={single?1:2} placeholder={single?"Image URL":"One image URL per line"} value={url}
        onChange={e=>setUrl(e.target.value)}/>
      <button type="button" disabled={busy} className="btn btn-ghost" onClick={fromLink}>Add</button>
    </div>}
    {error && <p role="alert">{error}</p>}
    {!!photos.length && <div className="desk-gallery">
      {photos.map((src,i)=><div key={i}>
        <button type="button" aria-label={i===0?"Cover photo":"Make photo "+(i+1)+" the cover"} disabled={busy || !i}
          onClick={()=>change([src,...photos.filter((_,n)=>n!==i)])}>
          <img src={src} alt={"Photo "+(i+1)} />
          {!i && <span>Cover</span>}
        </button>
        {(!keepCover || photos.length>1) && <button type="button" disabled={busy} aria-label={"Remove photo "+(i+1)}
          onClick={()=>change(photos.filter((_,n)=>i!==n))}><X size={13}/></button>}
      </div>)}
    </div>}
    {photos.length>1 && <small>Select a thumbnail to make it the cover.</small>}
  </div>;
}
