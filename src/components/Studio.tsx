import { useEffect, useRef, useState } from "react";

let sheet: HTMLImageElement | undefined;
const tiles = new Map<number,HTMLCanvasElement>();

// Remove the white studio backdrop only where it reaches the edge of a tile.
// This keeps white bodywork opaque when the theme or hover lighting changes.
function tile(image: HTMLImageElement, index: number) {
  const cached = tiles.get(index);
  if (cached) return cached;
  const canvas = document.createElement("canvas");
  const w = canvas.width = Math.floor(image.naturalWidth/3);
  const h = canvas.height = Math.floor(image.naturalHeight/3);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image,index%3*w,Math.floor(index/3)*h,w,h,0,0,w,h);
  const pixels = ctx.getImageData(0,0,w,h);
  const data = pixels.data;
  const queue = new Int32Array(w*h);
  let end = 0;
  function visit(i:number) {
    const p = i*4;
    if (data[p+3]!==255) return;
    const light = Math.min(data[p],data[p+1],data[p+2]);
    // Retain the contact shadow as translucent black on either theme.
    const ground = i > w*h*(index===3 || index===4 ? .87 : .74) || index>=6;
    if (ground) {
      if (light<(index>=6 ? 126 : 48)) return;
      data[p] = data[p+1] = data[p+2] = 0;
      data[p+3] = Math.max(0,250-light);
    } else {
      if (light<232) return;
      data[p+3] = Math.max(0,(249-light)*14);
    }
    queue[end++] = i;
  }
  for (let x=0;x<w;x++) {visit(x);visit(w*(h-1)+x)}
  for (let y=0;y<h;y++) {visit(y*w);visit(y*w+w-1)}
  // The wheel spokes and roof rails enclose additional clear spaces.
  if (index===6 || index===8) {
    for (let i=0;i<w*h;i++) if (data[i*4]>250) visit(i);
  }
  if (index<3) {
    for (let i=Math.floor(w*h*.77);i<w*h;i++) if (data[i*4]>246) visit(i);
  }
  for (let j=0;j<end;j++) {
    const i = queue[j];
    if (i%w) visit(i-1);
    if (i%w<w-1) visit(i+1);
    visit(i-w);
    visit(i+w);
  }
  ctx.putImageData(pixels,0,0);
  tiles.set(index,canvas);
  return canvas;
}

export default function Studio({index,label}:{index:number; label:string}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [failed,setFailed] = useState(false);
  useEffect(()=>{
    if (!sheet) {
      sheet = new Image();
      sheet.src = "/images/studio.png";
    }
    const canvas = ref.current;
    let active = true;
    const image = sheet;
    image.decode().then(()=>{
      if (!canvas || !active) return;
      const source = tile(image,index);
      canvas.width = source.width;
      canvas.height = source.height;
      canvas.getContext("2d")!.drawImage(source,0,0);
    }).catch(()=>{if (active) setFailed(true)});
    return ()=>{active=false};
  },[index]);
  return <>
    <span aria-hidden>{label}</span>
    <canvas data-part={index>=6 || undefined} ref={ref} role="img" aria-label={label+" illustration"} style={failed ? {
      background:`white url(/images/studio.png) ${index%3*50}% ${Math.floor(index/3)*50}% / 300% 300% no-repeat`
    } : undefined}/>
  </>;
}
