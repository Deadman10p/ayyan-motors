import { publicVehicle } from "./domain.mjs";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

const dist = path.join(process.cwd(), "dist");
const defaultPhoto = "/images/lot-night.jpg";
const text = (value) => String(value).replace(/[&<>"']/g, c => ({
  "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;"
})[c]);

export function siteOrigin(req) {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers.host || "localhost";
  const url = new URL("https://" + host.replace(/^https?:\/\//i, ""));
  if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(url.hostname) && !process.env.VERCEL) url.protocol = "http:";
  return url.origin;
}

// Never fetch a URL supplied by a listing on the server. Only read public raster
// assets or inline uploads. Third-party HTTPS covers are linked directly.
function cover(car, origin) {
  const src = car?.gallery?.[0]?.src || car?.image || defaultPhoto;
  if (/^data:image\/(jpeg|jpg|png|webp|avif|gif);base64,/i.test(src) && src.length < 17_000_000) {
    return { src, bytes: () => Buffer.from(src.slice(src.indexOf(",") + 1), "base64") };
  }
  try {
    const url = new URL(src, origin);
    if (url.origin !== origin) {
      if (url.protocol === "https:" && !url.username && !url.password) return {src:url.href, remote:true};
    } else {
      const file = path.resolve(dist, "." + decodeURIComponent(url.pathname));
      if (file.startsWith(path.join(dist,"images") + path.sep) && /\.(jpe?g|png|webp|avif|gif)$/i.test(file))
        return {src, bytes: () => readFile(file)};
    }
  } catch { /* Invalid cover. Use the dealership photo. */ }
  return {src:defaultPhoto, bytes: () => readFile(path.join(dist,defaultPhoto))};
}

export async function previewJpeg(buffer) {
  const {default: sharp} = await import("sharp");
  const image = sharp(buffer, {limitInputPixels: 40_000_000}).rotate().flatten({background:"#080e1c"});
  const meta = await image.metadata();
  if (!["jpeg","png","webp","gif","heif"].includes(meta.format)) throw new Error("Unsupported cover");
  // Preserve the entire vehicle even when the original photo was taken in portrait.
  const inset = await image.clone().resize(1200,630,{fit:"inside"}).png().toBuffer();
  const layer = await image.resize(1200,630).blur(32).modulate({brightness:.42}).png().toBuffer();
  const card = sharp(layer).composite([{input:inset,gravity:"centre"}]);
  for (const quality of [86,72,55,38]) {
    const jpeg = await card.clone().jpeg({quality,mozjpeg:true}).toBuffer();
    if (jpeg.length < 580_000) return jpeg;
  }
  throw new Error("Preview too large");
}

function shell(html, origin, car, photo) {
  const name = car ? car.name + " — Ayyan Motors" : "Ayyan Motors — Kampala";
  const description = car
    ? [car.type,car.fuel,car.gear,Number.isFinite(car.km) && car.km.toLocaleString("en-US")+" km",car.stock ? "In stock" : "Check availability"].filter(Boolean).join(" · ")
    : "Browse cars, trucks and vans at Ayyan Motors in Kampala, Uganda.";
  const slug = car ? encodeURIComponent(car.id) : "";
  const canonical = origin + (car ? "/car/" + slug : "/");
  const rev = createHash("sha256").update(photo.src).digest("hex").slice(0,12);
  const image = photo.remote ? photo.src : origin + "/vehicle-preview/" + (slug || "_dealer") + ".jpg?v=" + rev;
  const alt = car && photo.src !== defaultPhoto ? car.name : "Ayyan Motors";
  const fields = {
    "og:type":"website", "og:site_name":"Ayyan Motors", "og:url":canonical,
    "og:title":name, "og:description":description, "og:image":image,
    ...(image.startsWith("https:") && {"og:image:secure_url":image}),
    ...(!photo.remote && {"og:image:type":"image/jpeg","og:image:width":"1200","og:image:height":"630"}),
    "og:image:alt":alt, "twitter:card":"summary_large_image","twitter:title":name,
    "twitter:description":description,"twitter:image":image,"twitter:image:alt":alt
  };
  const tags = Object.entries(fields).map(([key,value]) =>
    '<meta ' + (key.startsWith("og:") ? "property" : "name") + '="' + key + '" content="' + text(value) + '" />');
  tags.unshift("<title>" + text(name) + "</title>", '<link rel="canonical" href="' + text(canonical) + '" />',
    '<meta name="description" content="' + text(description) + '" />');
  return html.replace(/<meta name="description"[^>]*>/i,"").replace(/<title>.*?<\/title>/i,()=>tags.join("\n    "));
}

export async function servePreview(req,res,db,id,image=false) {
  if (!["HEAD","GET"].includes(req.method)) {
    res.writeHead(405,{Allow:"GET, HEAD"});
    return res.end();
  }
  const origin = siteOrigin(req);
  const car = id && id.length <= 256 ? await db.read(data => data.vehicles.find(v=>v.id===id && publicVehicle(data, v))) : null;
  if (image && !car && id) {
    res.writeHead(404,{"Cache-Control":"no-store"});
    return res.end();
  }
  const photo = cover(car, origin);
  let body, status = 200;
  if (image) {
    try {
      body = await previewJpeg(await photo.bytes());
    } catch {
      body = await previewJpeg(await readFile(path.join(dist,defaultPhoto)));
    }
  } else {
    const html = await readFile(path.join(dist,"index.html"),"utf8");
    if (id && !car) status = 404;
    body = Buffer.from(shell(html,origin,car,photo));
  }
  res.writeHead(status,{
    "Content-Type":image ? "image/jpeg" : "text/html; charset=utf-8",
    "Content-Length":body.length,
    "X-Content-Type-Options":"nosniff",
    "Cache-Control":image ? "public, max-age=300, s-maxage=3600" : "no-cache"
  });
  res.end(req.method==="HEAD" ? undefined : body);
}
