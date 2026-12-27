import { createDatabase } from "../server/db.mjs";
import { servePreview } from "../server/preview.mjs";

const db = createDatabase();

export default async function handler(req, res) {
  const url = new URL(req.url, "http://localhost");
  const car = url.pathname.match(/^\/car\/([^/]+)\/?$/);
  const card = url.pathname.match(/^\/vehicle-preview\/([^/]+)\.jpg$/);
  const image = !!card || (!car && (req.query?.format ?? url.searchParams.get("format")) === "jpg");
  let id;
  try {
    id = car || card ? decodeURIComponent((car || card)[1]) : (req.query?.id ?? url.searchParams.get("id"));
    if (typeof id !== "string" || !id) throw new Error();
  } catch {
    res.writeHead(400);
    return res.end("Invalid listing");
  }
  try {
    return await servePreview(req,res,db,image && id === "_dealer" ? null : id,image);
  } catch (err) {
    console.error("Listing preview failed",err.message);
    res.writeHead(503,{"Cache-Control":"no-store"});
    res.end("Listing temporarily unavailable");
  }
}
