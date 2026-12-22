import { createDatabase } from "../server/db.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.join(HERE, "..", "dist");

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export default async function handler(req, res) {
  const url = new URL(req.url || "/", "http://localhost");
  const id = decodeURIComponent(url.searchParams.get("id") || "");

  let car = null;
  try {
    const db = createDatabase();
    const content = await db.read((data) => ({
      vehicles: (data.vehicles || []).filter((v) => v.publication === "published"),
    }));
    car = (content.vehicles || []).find((v) => v.id === id);
  } catch (err) {
    console.error("[car-og] db error:", err && err.message);
  }

  if (!car || !fs.existsSync(path.join(DIST, "index.html"))) {
    // Fall back to the plain SPA shell.
    if (fs.existsSync(path.join(DIST, "index.html"))) {
      const html = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const origin = (req.headers["x-forwarded-proto"] || "https") + "://" + (req.headers.host || "localhost");
  const imgSrc = (car.gallery && car.gallery[0] && car.gallery[0].src) || car.image;
  const imgUrl = imgSrc && imgSrc.startsWith("http") ? imgSrc : origin + (imgSrc && imgSrc.startsWith("/") ? imgSrc : "/" + (imgSrc || ""));
  const title = car.name + " — Ayyan Motors";
  const desc = (car.desc || "").slice(0, 160) || (car.name + " available at Ayyan Motors.");

  let html = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
  const meta =
    '    <meta property="og:type" content="website" />\n' +
    '    <meta property="og:title" content="' + escapeHtml(title) + '" />\n' +
    '    <meta property="og:description" content="' + escapeHtml(desc) + '" />\n' +
    '    <meta property="og:image" content="' + escapeHtml(imgUrl) + '" />\n' +
    '    <meta property="og:url" content="' + escapeHtml(origin + "/car/" + id) + '" />\n' +
    '    <meta name="twitter:card" content="summary_large_image" />\n' +
    '    <meta name="twitter:title" content="' + escapeHtml(title) + '" />\n' +
    '    <meta name="twitter:description" content="' + escapeHtml(desc) + '" />\n' +
    '    <meta name="twitter:image" content="' + escapeHtml(imgUrl) + '" />\n' +
    '    <title>' + escapeHtml(title) + '</title>';
  html = html.replace("</head>", meta + "\n  </head>");

  res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
  res.end(html);
}