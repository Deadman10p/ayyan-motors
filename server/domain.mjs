import { createAppSeed, APP_COLLECTIONS } from "./seed.mjs";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const nowIso = () => new Date().toISOString();
const uid = (prefix) =>
  prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);

function fail(status, message) {
  throw new ApiError(status, message);
}

function text(value, label, max = 400) {
  if (typeof value !== "string" || !value.trim()) fail(400, label + " is required.");
  if (value.length > max) fail(400, label + " is too long.");
  return value.trim();
}

function optionalText(value, max = 4000) {
  if (value === undefined || value === null) return "";
  return String(value).trim().slice(0, max);
}

function num(value, label) {
  const n = Number(value);
  if (!Number.isFinite(n)) fail(400, label + " must be a number.");
  return n;
}

function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function audit(draft, actor, action, target, detail) {
  draft.audit.unshift({
    id: uid("audit"),
    at: nowIso(),
    admin: actor?.name || "Administrator",
    action,
    target,
    detail,
  });
  draft.audit = draft.audit.slice(0, 500);
}

/* ------------------------------------------------------------------ */
/* Vehicles                                                            */
/* ------------------------------------------------------------------ */

const DEFAULT_PHOTO = "/images/cars/raptor-1.jpg";
const VEHICLE_AVAILABILITY = ["available", "reserved", "sold", "unavailable"];
const VEHICLE_PUBLICATION = ["draft", "published", "archived"];

function vehicleInput(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  if (num(input.year, "Year") < 1900 || num(input.year, "Year") > 2100) fail(400, "Enter a valid year.");
  if (num(input.price, "Price") <= 0) fail(400, "Price must be greater than zero.");
  if (num(input.km ?? 0, "Mileage") < 0) fail(400, "Mileage cannot be negative.");
  if (!VEHICLE_AVAILABILITY.includes(input.availability)) fail(400, "Choose a valid availability.");
  if (!VEHICLE_PUBLICATION.includes(input.publication)) fail(400, "Choose a valid publication state.");
  return {
    make: text(input.make, "Make", 80),
    model: text(input.model, "Model", 120),
    year: Math.round(num(input.year, "Year")),
    trim: optionalText(input.trim, 120) || undefined,
    vin: optionalText(input.vin, 80) || undefined,
    type: text(input.type, "Body type", 60),
    fuel: text(input.fuel, "Fuel", 60),
    gear: text(input.gear, "Gearbox", 60),
    engine: optionalText(input.engine, 120) || undefined,
    km: Math.max(0, Math.round(num(input.km ?? 0, "Mileage"))),
    drive: optionalText(input.drive, 80) || undefined,
    color: text(input.color, "Colour", 80),
    price: num(input.price, "Price"),
    oldPrice: input.oldPrice ? num(input.oldPrice, "Old price") : undefined,
    priceNegotiable: Boolean(input.priceNegotiable),
    photos: Array.isArray(input.photos)
      ? input.photos.map((p) => String(p).trim()).filter(Boolean).slice(0, 40)
      : [],
    desc: optionalText(input.desc, 5000),
    availability: input.availability,
    publication: input.publication,
    featured: Boolean(input.featured),
  };
}

function uniqueVehicleId(draft, base) {
  let id = slugify(base) || "vehicle-" + Date.now();
  let n = 2;
  while (draft.vehicles.some((v) => v.id === id)) {
    id = slugify(base) + "-" + n++;
  }
  return id;
}

function buildVehicle(id, input, existing) {
  const name = [input.make, input.model, input.year].filter(Boolean).join(" ").trim();
  const gallery =
    input.photos.length > 0
      ? input.photos.map((src, i) => ({
          src,
          pos: "50% 55%",
          label: name + ", photo " + (i + 1),
        }))
      : existing?.gallery || [{ src: DEFAULT_PHOTO, pos: "50% 55%", label: name + ", photo 1" }];
  return {
    id,
    name,
    make: input.make,
    model: input.model,
    price: input.price,
    oldPrice: input.oldPrice,
    type: input.type,
    year: input.year,
    km: input.km,
    fuel: input.fuel,
    gear: input.gear,
    color: input.color,
    source: existing?.source ?? "dealer",
    sellerApplicationId: existing?.sellerApplicationId,
    withdrawnAt: existing?.withdrawnAt,
    seller: existing?.seller ?? "Ayyan Motors",
    sellerType: existing?.sellerType ?? "Official dealer",
    desc: input.desc,
    stock: input.availability === "available",
    availability: input.availability,
    publication: input.publication,
    featured: existing?.source === "marketplace" ? false : input.featured,
    createdAt: existing?.createdAt ?? nowIso(),
    trim: input.trim,
    vin: input.vin,
    engine: input.engine,
    drive: input.drive,
    priceHistory: existing?.priceHistory ?? [{ date: nowIso(), price: input.price }],
    gallery,
    image: gallery[0].src,
    pos: gallery[0].pos,
  };
}

// Applications are stored newest first. A matching email never grants selling rights.
export function sellerRequest(data, userId) {
  return userId && data.applications.find(a => a.kind === "seller" && a.userId === userId);
}

function approvedOwner(data, vehicle) {
  const a = data.applications.find(a => a.id === vehicle.sellerApplicationId);
  return a?.status === "approved" && sellerRequest(data, a.userId)?.id === a.id;
}

export function publicVehicle(data, vehicle) {
  if (vehicle.publication !== "published") return false;
  if (vehicle.source === "marketplace") return vehicle.stock && approvedOwner(data, vehicle);
  // Dealer inventory created before the source field was introduced.
  return vehicle.sellerType === "Official dealer" && !vehicle.sellerApplicationId;
}

function checkPublication(data, vehicle, publication) {
  if (vehicle.source !== "marketplace" || publication !== "published") return;
  if (vehicle.withdrawnAt || !approvedOwner(data, vehicle))
    fail(409, "Only current listings from approved sellers can be published.");
}

export function sellerOverview(data, user) {
  const a = sellerRequest(data, user.id);
  if (!a) return { status: null, listings: [] };
  const listings = data.vehicles
    .filter(v => v.source === "marketplace" && v.sellerApplicationId === a.id)
    .map(({id, name, price, publication, availability}) => ({id, name, price, publication, availability}));
  return { status: a.status, note: a.notes?.[0]?.text, listings };
}

export function requireSeller(data, user) {
  const a = sellerRequest(data, user.id);
  if (user.role !== "customer" || a?.status !== "approved") fail(403, "Seller approval is required.");
  return a;
}

// Decode and re-encode uploads before storing them. Strip metadata and bound the
// image payload shared by the catalogue, admin editor and preview renderer.
export async function prepareListing(raw) {
  const {make, model, type, fuel, gear, color, year, km, price, desc, photos} = raw;
  const input = vehicleInput({make, model, type, fuel, gear, color, year, km, price, desc,
    availability: "available", publication: "draft"});
  if (!Array.isArray(photos) || !photos.length || photos.length > 5)
    fail(400, "Choose between one and five photos.");
  const {default: sharp} = await import("sharp");
  for (const photo of photos) {
    if (typeof photo !== "string" || !/^data:image\/(jpeg|png|webp|avif);base64,/i.test(photo))
      fail(400, "Upload a JPEG, PNG, WebP or AVIF photo.");
    try {
      const image = sharp(Buffer.from(photo.slice(photo.indexOf(",") + 1), "base64"), {limitInputPixels: 40000000});
      if (!["jpeg","png","webp","heif"].includes((await image.metadata()).format)) throw new Error();
      const bytes = await image.rotate().resize(1280, 960, {fit:"inside", withoutEnlargement:true})
        .webp({quality:78}).toBuffer();
      input.photos.push("data:image/webp;base64," + bytes.toString("base64"));
    } catch {
      fail(400, "Unable to read the photo. Try a smaller JPEG or WebP.");
    }
  }
  if (input.photos.join("").length > 1500000) fail(400, "Choose fewer or smaller photos.");
  return input;
}

export function submitListing(draft, user, input) {
  const a = requireSeller(draft, user);
  const id = uniqueVehicleId(draft, ["market", input.make, input.model, input.year].join("-"));
  const car = {...buildVehicle(id, input), source:"marketplace", sellerApplicationId:a.id,
    seller:"Private seller", sellerType:"Private seller"};
  draft.vehicles.unshift(car);
  audit(draft, user, "Listing submitted for review", id, car.name);
  return sellerOverview(draft, user);
}

export function withdrawListing(draft, user, id) {
  const a = requireSeller(draft, user);
  const v = findVehicle(draft, id);
  if (v.source !== "marketplace" || v.sellerApplicationId !== a.id) fail(403, "This is not your listing.");
  v.publication = "archived";
  v.withdrawnAt = nowIso();
  audit(draft, user, "Listing withdrawn", id, v.name);
  return sellerOverview(draft, user);
}

function findVehicle(draft, id) {
  const v = draft.vehicles.find((x) => x.id === id);
  if (!v) fail(404, "Vehicle not found.");
  return v;
}

/* ------------------------------------------------------------------ */
/* Products                                                            */
/* ------------------------------------------------------------------ */

const DEFAULT_PRODUCT_IMG = "/images/cars/raptor-1.jpg";
const PRODUCT_PUBLICATION = ["draft", "published", "archived"];

function productInput(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  if (num(input.price, "Price") <= 0) fail(400, "Price must be greater than zero.");
  if (num(input.stock ?? 0, "Stock") < 0) fail(400, "Stock cannot be negative.");
  if (num(input.lowStockThreshold ?? 5, "Low stock threshold") < 0) {
    fail(400, "Low stock threshold cannot be negative.");
  }
  if (!PRODUCT_PUBLICATION.includes(input.publication)) fail(400, "Choose a valid publication state.");
  return {
    name: text(input.name, "Product name", 160),
    sku: text(input.sku, "SKU", 80),
    category: text(input.category, "Category", 80),
    brand: optionalText(input.brand, 80),
    description: optionalText(input.description, 4000),
    images: Array.isArray(input.images)
      ? input.images.map((p) => String(p).trim()).filter(Boolean).slice(0, 20)
      : [],
    price: num(input.price, "Price"),
    discountedPrice: input.discountedPrice ? num(input.discountedPrice, "Discounted price") : undefined,
    stock: Math.max(0, Math.round(num(input.stock ?? 0, "Stock"))),
    lowStockThreshold: Math.max(0, Math.round(num(input.lowStockThreshold ?? 5, "Low stock threshold"))),
    variants: optionalText(input.variants, 500) || undefined,
    compatibility: optionalText(input.compatibility, 1000) || undefined,
    weight: optionalText(input.weight, 80) || undefined,
    dimensions: optionalText(input.dimensions, 80) || undefined,
    publication: input.publication,
  };
}

function findProduct(draft, id) {
  const p = draft.products.find((x) => Number(x.id) === Number(id));
  if (!p) fail(404, "Product not found.");
  return p;
}

/* ------------------------------------------------------------------ */
/* Auctions                                                            */
/* ------------------------------------------------------------------ */

const AUCTION_LIFECYCLES = ["draft", "scheduled"];

function lifecycleToPublicStatus(lifecycle) {
  if (lifecycle === "live") return "Open";
  if (lifecycle === "scheduled" || lifecycle === "draft") return "Upcoming";
  return "Closed";
}

function auctionInput(raw) {
  const input = raw && typeof raw === "object" ? raw : {};
  if (!input.image) fail(400,"A vehicle photo is required.");
  if (!AUCTION_LIFECYCLES.includes(input.lifecycle)) fail(400, "Choose a valid auction lifecycle.");
  if (num(input.startingPrice, "Starting price") <= 0) fail(400, "Starting price must be greater than zero.");
  if (num(input.increment ?? 0, "Bid increment") <= 0) fail(400, "Enter a positive bid increment.");
  if (!(Date.parse(input.closesAt) > Date.now()) || (input.opensAt && !(Date.parse(input.opensAt) < Date.parse(input.closesAt))))
    fail(400, "Choose a future closing time after opening.");
  for (const amount of [input.startingPrice,input.increment,input.reservePrice || 1]) {
    const n = Number(amount);
    if (!(n > 0 && n <= 1e9 && Math.round(n*100)/100 === n)) fail(400, "Enter positive prices in USD with up to two decimal places.");
  }
  return {
    car: text(input.car, "Vehicle name", 160),
    image: input.image ? text(input.image, "Auction image", 10_000_000) : "",
    startingPrice: num(input.startingPrice, "Starting price"),
    reservePrice: input.reservePrice ? num(input.reservePrice, "Reserve price") : undefined,
    increment: Math.max(0, num(input.increment ?? 0, "Bid increment")),
    opensAt: optionalText(input.opensAt, 80) || undefined,
    closesAt: optionalText(input.closesAt, 80) || undefined,
    lifecycle: input.lifecycle,
    description: optionalText(input.description, 4000) || undefined,
  };
}

function findAuction(draft, id) {
  const a = draft.auctions.find((x) => x.id === id);
  if (!a) fail(404, "Auction not found.");
  return a;
}

/* ------------------------------------------------------------------ */
/* Applications                                                        */
/* ------------------------------------------------------------------ */

const APPLICATION_STATUSES = [
  "submitted",
  "under-review",
  "more-info",
  "approved",
  "rejected",
  "suspended",
  "withdrawn",
];

function findApplication(draft, id) {
  const a = draft.applications.find((x) => x.id === id);
  if (!a) fail(404, "Application not found.");
  return a;
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

const FEEDBACK_STATUSES = ["new", "under-review", "responded", "resolved", "escalated", "archived"];
const FEEDBACK_CATEGORIES = ["website", "vehicle", "service"];

function findFeedback(draft, id) {
  const f = draft.feedback.find((x) => x.id === id);
  if (!f) fail(404, "Feedback not found.");
  return f;
}

export function buildFeedbackRecord(data, options = {}) {
  const input = data && typeof data === "object" ? data : {};
  const category = FEEDBACK_CATEGORIES.includes(input.category) ? input.category : "website";
  let rating;
  if (input.rating !== undefined && input.rating !== null && input.rating !== "") {
    rating = Math.round(num(input.rating, "Rating"));
    if (rating < 1 || rating > 5) fail(400, "Rating must be from 1 to 5.");
  }
  return {
    id: uid("feedback"),
    customer: text(input.customer, "Name", 120),
    email: options.email || optionalText(input.email, 160) || undefined,
    userId: options.userId || undefined,
    category,
    subject: text(input.subject, "Subject", 180),
    message: text(input.message, "Message", 4000),
    rating,
    status: options.status || "new",
    createdAt: nowIso(),
    notes: [],
  };
}

export function buildApplicationRecord(kind, data, options = {}) {
  if (!["seller", "auction"].includes(kind)) fail(400, "Unknown application type.");
  const input = data && typeof data === "object" ? data : {};
  const applicant = text(input.applicant, "Name", 120);
  const email = text(input.email, "Email", 160).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail(400, "Enter a valid email address.");
  return {
    id: uid(kind === "seller" ? "seller" : "bidder"),
    kind,
    applicant,
    email,
    phone: text(input.phone, "Phone", 60),
    detail: text(input.detail, "Details", 3000),
    applicantType: ["individual", "business"].includes(input.applicantType)
      ? input.applicantType
      : undefined,
    status: "submitted",
    userId: options.userId || undefined,
    createdAt: nowIso(),
    notes: [],
  };
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

const NOTIFICATION_AUDIENCES = ["all", "auction-bidders", "sellers", "saved-vehicles"];
const NOTIFICATION_CHANNELS = ["in-app", "email", "sms"];

function findNotification(draft, id) {
  const n = draft.notifications.find((x) => x.id === id);
  if (!n) fail(404, "Notification not found.");
  return n;
}

/* ------------------------------------------------------------------ */
/* Admin action map                                                    */
/* ------------------------------------------------------------------ */

export const adminActions = {
  addVehicle(draft, payload, actor) {
    const input = vehicleInput(payload?.input);
    const id = uniqueVehicleId(draft, [input.make, input.model, input.year].join("-"));
    draft.vehicles.unshift(buildVehicle(id, input));
    audit(
      draft,
      actor,
      "Vehicle added",
      id,
      [input.make, input.model, input.year].join(" ") + " — " + input.availability + ", " + input.publication
    );
    return { id };
  },

  updateVehicle(draft, payload, actor) {
    const existing = findVehicle(draft, payload?.id);
    const input = vehicleInput(payload?.input);
    checkPublication(draft, existing, input.publication);
    const updated = buildVehicle(existing.id, input, existing);
    if (existing.price !== updated.price) {
      updated.priceHistory = [...existing.priceHistory, { date: nowIso(), price: updated.price }];
    }
    draft.vehicles[draft.vehicles.indexOf(existing)] = updated;
    audit(
      draft,
      actor,
      "Vehicle updated",
      existing.id,
      "Updated " + updated.name +
        (existing.price !== updated.price ? " — price " + existing.price + " → " + updated.price : "")
    );
    return { id: existing.id };
  },

  updateVehiclePrice(draft, payload, actor) {
    const v = findVehicle(draft, payload?.id);
    const price = num(payload?.price, "Price");
    if (price <= 0) fail(400, "Price must be greater than zero.");
    const old = v.price;
    v.price = price;
    v.priceHistory = [...(v.priceHistory || []), { date: nowIso(), price }];
    audit(draft, actor, "Price changed", v.id, v.name + " — " + old + " → " + price);
  },

  setVehicleAvailability(draft, payload, actor) {
    const v = findVehicle(draft, payload?.id);
    if (!VEHICLE_AVAILABILITY.includes(payload?.availability)) fail(400, "Choose a valid availability.");
    const old = v.availability;
    v.availability = payload.availability;
    v.stock = v.availability === "available";
    audit(draft, actor, "Availability changed", v.id, v.name + " — " + old + " → " + v.availability);
  },

  setVehiclePublication(draft, payload, actor) {
    const v = findVehicle(draft, payload?.id);
    if (!VEHICLE_PUBLICATION.includes(payload?.publication)) fail(400, "Choose a valid publication state.");
    checkPublication(draft, v, payload.publication);
    const old = v.publication;
    v.publication = payload.publication;
    audit(draft, actor, "Publication changed", v.id, v.name + " — " + old + " → " + v.publication);
  },

  setVehicleFeatured(draft, payload, actor) {
    const v = findVehicle(draft, payload?.id);
    v.featured = Boolean(payload?.featured);
    audit(draft, actor, v.featured ? "Vehicle featured" : "Vehicle unfeatured", v.id, v.name);
  },

  archiveVehicle(draft, payload, actor) {
    const v = findVehicle(draft, payload?.id);
    v.publication = "archived";
    v.availability = "unavailable";
    v.stock = false;
    audit(draft, actor, "Vehicle archived", v.id, v.name);
  },

  addProduct(draft, payload, actor) {
    const input = productInput(payload?.input);
    let id = Date.now();
    while (draft.products.some((p) => p.id === id)) id += 1;
    draft.products.unshift({
      id,
      name: input.name,
      price: input.price,
      category: input.category,
      img: input.images[0] || DEFAULT_PRODUCT_IMG,
      extraImages: input.images.slice(1),
      pos: "50% 55%",
      note: input.description,
      sku: input.sku,
      brand: input.brand,
      stock: input.stock,
      lowStockThreshold: input.lowStockThreshold,
      publication: input.publication,
      variants: input.variants,
      compatibility: input.compatibility,
      weight: input.weight,
      dimensions: input.dimensions,
      createdAt: nowIso(),
    });
    audit(draft, actor, "Product added", input.name, "SKU " + input.sku + " — stock " + input.stock + ", " + input.publication);
    return { id };
  },

  updateProduct(draft, payload, actor) {
    const existing = findProduct(draft, payload?.id);
    const input = productInput(payload?.input);
    const idx = draft.products.indexOf(existing);
    draft.products[idx] = {
      ...existing,
      name: input.name,
      price: input.price,
      category: input.category,
      img: input.images[0] || existing.img,
      extraImages: input.images.slice(1),
      note: input.description,
      sku: input.sku,
      brand: input.brand,
      lowStockThreshold: input.lowStockThreshold,
      publication: input.publication,
      variants: input.variants,
      compatibility: input.compatibility,
      weight: input.weight,
      dimensions: input.dimensions,
    };
    if (existing.stock !== input.stock) {
      const diff = input.stock - existing.stock;
      draft.products[idx].stock = input.stock;
      draft.stockMoves.unshift({
        id: uid("move"),
        productId: existing.id,
        productName: input.name,
        qty: diff,
        reason: "Product edit correction",
        admin: actor?.name || "Administrator",
        at: nowIso(),
      });
    }
    audit(draft, actor, "Product updated", input.name, "SKU " + input.sku);
    return { id: existing.id };
  },

  adjustStock(draft, payload, actor) {
    const p = findProduct(draft, payload?.id);
    const qty = Math.round(num(payload?.qty, "Quantity"));
    if (!qty) fail(400, "Quantity must not be zero.");
    const reason = optionalText(payload?.reason, 300) || "Manual adjustment";
    p.stock = Math.max(0, p.stock + qty);
    draft.stockMoves.unshift({
      id: uid("move"),
      productId: p.id,
      productName: p.name,
      qty,
      reason,
      admin: actor?.name || "Administrator",
      at: nowIso(),
    });
    audit(draft, actor, "Stock adjusted", p.name, (qty > 0 ? "+" : "") + qty + " — " + reason);
  },

  setProductStock(draft, payload, actor) {
    const p = findProduct(draft, payload?.id);
    const stock = Math.round(num(payload?.stock, "Stock"));
    if (stock < 0) fail(400, "Stock cannot be negative.");
    const qty = stock - p.stock;
    if (!qty) return;
    p.stock = stock;
    const reason = optionalText(payload?.reason, 300) || "Stock count";
    draft.stockMoves.unshift({
      id: uid("move"),
      productId: p.id,
      productName: p.name,
      qty,
      reason,
      admin: actor?.name || "Administrator",
      at: nowIso(),
    });
    audit(draft, actor, "Stock set", p.name, p.stock + " units — " + reason);
  },

  setProductPublication(draft, payload, actor) {
    const p = findProduct(draft, payload?.id);
    if (!PRODUCT_PUBLICATION.includes(payload?.publication)) fail(400, "Choose a valid publication state.");
    p.publication = payload.publication;
    audit(draft, actor, "Product publication changed", p.name, p.publication);
  },

  addAuction(draft, payload, actor) {
    const input = auctionInput(payload?.input);
    const id = uid("auction");
    draft.auctions.unshift({
      id,
      car: input.car,
      image: input.image,
      pos: "50% 55%",
      status: lifecycleToPublicStatus(input.lifecycle),
      lifecycle: input.lifecycle,
      currentBid: input.startingPrice,
      startingPrice: input.startingPrice,
      reservePrice: input.reservePrice,
      increment: input.increment,
      bids: 0,
      ends: input.closesAt ? new Date(input.closesAt).toLocaleDateString() : "—",
      opensAt: input.opensAt,
      closesAt: input.closesAt,
      description: input.description,
      createdAt: nowIso(),
    });
    audit(draft, actor, "Auction created", input.car, input.lifecycle + " — start " + input.startingPrice);
    return { id };
  },

  setAuctionLifecycle(draft, payload, actor) {
    const a = findAuction(draft, payload?.id);
    if (a.saleId || a.bids || !AUCTION_LIFECYCLES.includes(a.lifecycle)) fail(409,"Active and closed lots cannot be edited.");
    if (!AUCTION_LIFECYCLES.includes(payload?.lifecycle)) fail(400, "Choose a valid auction lifecycle.");
    const old = a.lifecycle;
    a.lifecycle = payload.lifecycle;
    a.status = lifecycleToPublicStatus(a.lifecycle);
    audit(draft, actor, "Auction status changed", a.car, old + " → " + a.lifecycle);
  },

  updateAuction(draft, payload, actor) {
    const a = findAuction(draft, payload?.id);
    if (a.saleId || a.bids || !AUCTION_LIFECYCLES.includes(a.lifecycle)) fail(409,"Active and closed lots cannot be edited.");
    const input = auctionInput(payload?.input);
    a.car = input.car;
    a.image = input.image || a.image;
    a.currentBid = a.startingPrice = input.startingPrice;
    a.reservePrice = input.reservePrice;
    a.increment = input.increment;
    a.opensAt = input.opensAt;
    a.closesAt = input.closesAt;
    a.lifecycle = input.lifecycle;
    a.status = lifecycleToPublicStatus(input.lifecycle);
    a.description = input.description;
    if (input.closesAt) a.ends = new Date(input.closesAt).toLocaleDateString();
    audit(draft, actor, "Auction updated", a.car, input.lifecycle);
  },

  setApplicationStatus(draft, payload, actor) {
    const a = findApplication(draft, payload?.id);
    if (!APPLICATION_STATUSES.includes(payload?.status)) fail(400, "Choose a valid application status.");
    if (payload.status === "approved" && (!a.userId ||
      draft.applications.find(x => x.kind === a.kind && x.userId === a.userId)?.id !== a.id))
      fail(409,"Approve the latest signed-in application only.");
    const old = a.status;
    a.status = payload.status;
    if (a.kind === "seller" && a.status !== "approved") {
      for (const v of draft.vehicles) {
        if (v.source === "marketplace" && v.sellerApplicationId === a.id && v.publication === "published")
          v.publication = "draft";
      }
    }
    const note = optionalText(payload?.note, 1000);
    if (note) a.notes.unshift({ at: nowIso(), by: actor?.name || "Administrator", text: note });
    audit(
      draft,
      actor,
      a.kind === "seller" ? "Seller application updated" : "Auction application updated",
      a.applicant,
      old + " → " + a.status + (note ? " — " + note : "")
    );
  },

  setApplicationPayment(draft, payload, actor) {
    const a = findApplication(draft, payload?.id);
    if (!["pending", "confirmed"].includes(payload?.paymentStatus)) fail(400, "Choose a valid payment status.");
    a.paymentStatus = payload.paymentStatus;
    audit(draft, actor, "Payment status changed", a.applicant, a.paymentStatus);
  },

  assignApplication(draft, payload, actor) {
    const a = findApplication(draft, payload?.id);
    a.assignedTo = optionalText(payload?.assignedTo, 120) || undefined;
    audit(draft, actor, "Application assigned", a.applicant, a.assignedTo || "Unassigned");
  },

  addFeedback(draft, payload, actor) {
    const record = buildFeedbackRecord(payload);
    draft.feedback.unshift({ ...record, status: "new" });
    audit(draft, actor, "Feedback received", record.customer, record.subject);
    return { id: record.id };
  },

  setFeedbackStatus(draft, payload, actor) {
    const f = findFeedback(draft, payload?.id);
    if (!FEEDBACK_STATUSES.includes(payload?.status)) fail(400, "Choose a valid feedback status.");
    const old = f.status;
    f.status = payload.status;
    if (payload.response !== undefined) f.response = optionalText(payload.response, 4000);
    audit(draft, actor, "Feedback updated", f.customer, old + " → " + f.status);
  },

  respondFeedback(draft, payload, actor) {
    const f = findFeedback(draft, payload?.id);
    const response = text(payload?.response, "Reply", 4000);
    f.response = response;
    f.status = "responded";
    audit(draft, actor, "Feedback answered", f.customer, response);
  },

  assignFeedback(draft, payload, actor) {
    const f = findFeedback(draft, payload?.id);
    f.assignedTo = optionalText(payload?.assignedTo, 120) || undefined;
    audit(draft, actor, "Feedback assigned", f.customer, f.assignedTo || "Unassigned");
  },

  addNotification(draft, payload, actor) {
    if (!NOTIFICATION_AUDIENCES.includes(payload?.audience)) fail(400, "Choose a valid audience.");
    if (!NOTIFICATION_CHANNELS.includes(payload?.channel)) fail(400, "Choose a valid channel.");
    const title = text(payload?.title, "Title", 160);
    const message = text(payload?.message, "Message", 4000);
    draft.notifications.unshift({
      id: uid("notif"),
      title,
      message,
      channel: payload.channel,
      audience: payload.audience,
      status: "queued",
      createdAt: nowIso(),
      read: false,
      readBy: [],
    });
    audit(draft, actor, "Notification queued", payload.audience, title + " (" + payload.channel + ")");
    return { id: draft.notifications[0].id };
  },

  setNotificationStatus(draft, payload, actor) {
    const n = findNotification(draft, payload?.id);
    if (!["pending", "queued", "sent", "failed"].includes(payload?.status)) fail(400, "Choose a valid status.");
    n.status = payload.status;
    audit(draft, actor, "Notification updated", n.title, n.status);
  },

  markNotificationRead(draft, payload) {
    const n = findNotification(draft, payload?.id);
    n.read = true;
  },

  resetAdminState(draft, _payload, actor) {
    if (draft.sale || draft.auctions.some(a => a.saleId || a.bids)) fail(409,"Auction records must be retained. Reset is unavailable.");
    const fresh = createAppSeed();
    for (const key of APP_COLLECTIONS) draft[key] = fresh[key];
    audit(draft, actor, "Admin data reset", "Site content", "Returned to the starting catalogue.");
  },
};

/* Notification audience matching for the customer dashboard. */
export function notificationForUser(notification, user, applications) {
  if (notification.channel !== "in-app") return false;
  if (notification.status === "failed") return false;
  const mine = applications.filter(
    (a) => a.userId === user.id
  );
  switch (notification.audience) {
    case "all":
      return true;
    case "auction-bidders":
      return mine.some((a) => a.kind === "auction" && a.status === "approved");
    case "sellers":
      return mine.some((a) => a.kind === "seller" && a.status === "approved");
    default:
      return false;
  }
}
