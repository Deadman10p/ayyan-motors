import { useSyncExternalStore } from "react";
import type { Accessory, Auction, Car } from "./data";
import { api, messageOf } from "./api";

/* ------------------------------------------------------------------ */
/* Types (shared shape between the API and the admin UI)               */
/* ------------------------------------------------------------------ */

export type Availability = "available" | "reserved" | "sold" | "unavailable";
export type Publication = "draft" | "published" | "archived";
export type ProductPublication = "draft" | "published" | "archived";

export type Vehicle = Car & {
  sellerApplicationId?: string;
  withdrawnAt?: string;
  availability: Availability;
  publication: Publication;
  featured: boolean;
  createdAt: string;
  trim?: string;
  vin?: string;
  engine?: string;
  drive?: string;
  priceHistory: { date: string; price: number }[];
};

export type Product = Accessory & {
  sku: string;
  brand: string;
  stock: number;
  lowStockThreshold: number;
  publication: ProductPublication;
  variants?: string;
  compatibility?: string;
  dimensions?: string;
  weight?: string;
  createdAt: string;
};

export type StockMove = {
  id: string;
  productId: number;
  productName: string;
  qty: number;
  reason: string;
  admin: string;
  at: string;
};

export type AuctionLifecycle =
  | "draft"
  | "scheduled"
  | "live"
  | "ended"
  | "settlement"
  | "completed"
  | "cancelled"
  | "suspended";

export type AuctionRecord = Auction & {
  lifecycle: AuctionLifecycle;
  startingPrice: number;
  reservePrice?: number;
  increment: number;
  opensAt?: string;
  closesAt?: string;
  createdAt: string;
  description?: string;
  winner?: string;
  reference?: string;
  saleId?: string;
  closedAt?: string;
};

export type ApplicationKind = "seller" | "auction";
export type ApplicationStatus =
  | "submitted"
  | "under-review"
  | "more-info"
  | "approved"
  | "rejected"
  | "suspended"
  | "withdrawn";

export type Application = {
  id: string;
  kind: ApplicationKind;
  applicant: string;
  email: string;
  phone: string;
  detail: string;
  applicantType?: "individual" | "business";
  status: ApplicationStatus;
  paymentStatus?: "pending" | "confirmed";
  assignedTo?: string;
  userId?: string;
  createdAt: string;
  notes: { at: string; by: string; text: string }[];
};

export type FeedbackStatus =
  | "new"
  | "under-review"
  | "responded"
  | "resolved"
  | "escalated"
  | "archived";

export type Feedback = {
  id: string;
  customer: string;
  email?: string;
  userId?: string;
  category: "website" | "vehicle" | "service";
  subject: string;
  message: string;
  rating?: number;
  status: FeedbackStatus;
  createdAt: string;
  assignedTo?: string;
  response?: string;
  notes: { at: string; by: string; text: string }[];
};

export type Notification = {
  id: string;
  title: string;
  message: string;
  channel: "in-app" | "email" | "sms";
  audience: string;
  status: "pending" | "queued" | "sent" | "failed";
  createdAt: string;
  read: boolean;
  readBy?: string[];
};

export type AuditEntry = {
  id: string;
  at: string;
  admin: string;
  action: string;
  target: string;
  detail: string;
};

export type AdminCustomer = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  createdAt: string;
};

export type State = {
  sale?: {id:string;mode:"preview"|"live"} | null;
  auctionReady?: boolean;
  vehicles: Vehicle[];
  products: Product[];
  stockMoves: StockMove[];
  auctions: AuctionRecord[];
  applications: Application[];
  feedback: Feedback[];
  notifications: Notification[];
  audit: AuditEntry[];
  customers: AdminCustomer[];
};

export type VehicleInput = {
  make: string;
  model: string;
  year: number;
  trim?: string;
  vin?: string;
  type: string;
  fuel: string;
  gear: string;
  engine?: string;
  km: number;
  drive?: string;
  color: string;
  price: number;
  oldPrice?: number;
  priceNegotiable?: boolean;
  photos: string[];
  desc: string;
  availability: Availability;
  publication: Publication;
  featured: boolean;
};

export type ProductInput = {
  name: string;
  sku: string;
  category: string;
  brand: string;
  description: string;
  images: string[];
  price: number;
  discountedPrice?: number;
  stock: number;
  lowStockThreshold: number;
  variants?: string;
  compatibility?: string;
  weight?: string;
  dimensions?: string;
  publication: ProductPublication;
};

export type AuctionInput = {
  car: string;
  image?: string;
  startingPrice: number;
  reservePrice?: number;
  increment: number;
  opensAt?: string;
  closesAt?: string;
  lifecycle: AuctionLifecycle;
  description?: string;
};

/* ------------------------------------------------------------------ */
/* Store backed by the API (no browser persistence for business data)  */
/* ------------------------------------------------------------------ */

const EMPTY_STATE: State = {
  vehicles: [],
  products: [],
  stockMoves: [],
  auctions: [],
  applications: [],
  feedback: [],
  notifications: [],
  audit: [],
  customers: [],
};

let state: State = EMPTY_STATE;
let adminLoaded = false;
let catalogueStatus: "loading" | "ready" | "error" = "loading";
export function useCatalogueStatus() {
  return useSyncExternalStore(subscribe, () => catalogueStatus);
}
const listeners = new Set<() => void>();

function setState(next: State) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getAdminState(): State {
  return state;
}

export function useAdminState(): State {
  return useSyncExternalStore(subscribe, getAdminState, getAdminState);
}

/* Load the public catalogue: published vehicles, published products and public auctions. */
export async function refreshContent(): Promise<void> {
  if (adminLoaded) return;
  let data: Pick<State,"vehicles"|"products"|"auctions">;
  try {
    data = await api<typeof data>("/api/content");
  } catch (error) {
    if (!adminLoaded && catalogueStatus !== "ready") {
      catalogueStatus = "error";
      listeners.forEach(listener=>listener());
    }
    throw error;
  }
  if (adminLoaded) return;
  catalogueStatus = "ready";
  setState({
    ...state,
    vehicles: data.vehicles ?? [],
    products: data.products ?? [],
    auctions: data.auctions ?? [],
  });
}

/* Load the full admin state. Only an administrator session can do this. */
export async function loadAdminState(): Promise<void> {
  const data = await api<{ state: State }>("/api/admin/state");
  adminLoaded = true;
  catalogueStatus = "ready";
  setState({ ...EMPTY_STATE, ...data.state });
}

/* Drop admin-only data from memory when the session ends, then reload public content. */
export function clearAdminState(): void {
  if (!adminLoaded) return;
  adminLoaded = false;
  catalogueStatus = "loading";
  setState({ ...EMPTY_STATE });
  void refreshContent().catch(() => undefined);
}

export function isAdminStateLoaded(): boolean {
  return adminLoaded;
}

/* Public site selectors */
function visibleVehicle(v: Vehicle, s: State) {
  if (v.publication !== "published") return false;
  if (v.source !== "marketplace") return v.sellerType === "Official dealer";
  // The public API strips application IDs. Staff also browse using full admin state.
  return v.stock && (!adminLoaded || s.applications.some(a =>
    a.id === v.sellerApplicationId && a.kind === "seller" && a.userId && a.status === "approved"));
}

export function usePublishedVehicles(): Vehicle[] {
  const s = useAdminState();
  return s.vehicles.filter(v => visibleVehicle(v, s));
}

export function usePublishedProducts(): Product[] {
  const s = useAdminState();
  return s.products.filter((p) => p.publication === "published");
}

export function useLiveAuctions(): AuctionRecord[] {
  const s = useAdminState();
  return s.auctions;
}

export function findPublishedVehicle(id: string): Vehicle | undefined {
  return state.vehicles.find((v) => v.id === id && visibleVehicle(v, state));
}

/* ------------------------------------------------------------------ */
/* Admin actions: each call runs on the server and returns its state   */
/* ------------------------------------------------------------------ */

type ActionResult = { ok: boolean; result?: unknown; error?: string };

async function runAdminAction(action: string, payload: Record<string, unknown> = {}): Promise<ActionResult> {
  try {
    const data = await api<{ ok: boolean; result: unknown; state: State }>("/api/admin/actions", {
      method: "POST",
      body: { action, payload },
    });
    adminLoaded = true;
  catalogueStatus = "ready";
    setState({ ...EMPTY_STATE, ...data.state });
    return { ok: true, result: data.result };
  } catch (error) {
    const message = messageOf(error, "The action failed.");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("ayan:api-error", { detail: message }));
    }
    return { ok: false, error: message };
  }
}

export function productStockStatus(p: Product): "in-stock" | "low-stock" | "out-of-stock" | "archived" {
  if (p.publication === "archived") return "archived";
  if (p.stock <= 0) return "out-of-stock";
  if (p.stock <= p.lowStockThreshold) return "low-stock";
  return "in-stock";
}

/* Vehicles */
export function addVehicle(input: VehicleInput) {
  return runAdminAction("addVehicle", { input });
}
export function updateVehicle(id: string, input: VehicleInput) {
  return runAdminAction("updateVehicle", { id, input });
}
export function updateVehiclePrice(id: string, price: number) {
  return runAdminAction("updateVehiclePrice", { id, price });
}
export function setVehicleAvailability(id: string, availability: Availability) {
  return runAdminAction("setVehicleAvailability", { id, availability });
}
export function setVehiclePublication(id: string, publication: Publication) {
  return runAdminAction("setVehiclePublication", { id, publication });
}
export function setVehicleFeatured(id: string, featured: boolean) {
  return runAdminAction("setVehicleFeatured", { id, featured });
}
export function archiveVehicle(id: string) {
  return runAdminAction("archiveVehicle", { id });
}

/* Products and stock */
export function addProduct(input: ProductInput) {
  return runAdminAction("addProduct", { input });
}
export function updateProduct(id: number, input: ProductInput) {
  return runAdminAction("updateProduct", { id, input });
}
export function adjustStock(id: number, qty: number, reason: string) {
  return runAdminAction("adjustStock", { id, qty, reason });
}
export function setProductStock(id: number, stock: number, reason: string) {
  return runAdminAction("setProductStock", { id, stock, reason });
}
export function setProductPublication(id: number, publication: ProductPublication) {
  return runAdminAction("setProductPublication", { id, publication });
}

/* Auctions */
export function addAuction(input: AuctionInput) {
  return runAdminAction("addAuction", { input });
}
export function setAuctionLifecycle(id: string, lifecycle: AuctionLifecycle) {
  return runAdminAction("setAuctionLifecycle", { id, lifecycle });
}
export function updateAuction(id: string, input: AuctionInput) {
  return runAdminAction("updateAuction", { id, input });
}

/* Public forms */
export async function addApplication(
  kind: ApplicationKind,
  data: {
    applicant: string;
    email: string;
    phone: string;
    detail: string;
    applicantType?: "individual" | "business";
    paymentStatus?: "pending" | "confirmed";
  }
): Promise<{ id: string }> {
  const res = await api<{ id: string }>("/api/applications", {
    method: "POST",
    body: { kind, data },
  });
  if (adminLoaded) await loadAdminState().catch(() => undefined);
  return res;
}

export async function submitFeedback(data: {
  customer: string;
  email: string;
  category: Feedback["category"];
  subject: string;
  message: string;
  rating?: number;
}): Promise<{ id: string }> {
  const res = await api<{ id: string }>("/api/feedback", { method: "POST", body: data });
  if (adminLoaded) await loadAdminState().catch(() => undefined);
  return res;
}

/* Admin: applications */
export function setApplicationStatus(id: string, status: ApplicationStatus, note?: string) {
  return runAdminAction("setApplicationStatus", { id, status, note });
}
export function setApplicationPayment(id: string, paymentStatus: "pending" | "confirmed") {
  return runAdminAction("setApplicationPayment", { id, paymentStatus });
}
export function assignApplication(id: string, assignedTo: string) {
  return runAdminAction("assignApplication", { id, assignedTo });
}

/* Admin: feedback */
export function addFeedback(data: {
  customer: string;
  category: Feedback["category"];
  subject: string;
  message: string;
  rating?: number;
}) {
  return runAdminAction("addFeedback", data);
}
export function setFeedbackStatus(id: string, status: FeedbackStatus, response?: string) {
  return runAdminAction("setFeedbackStatus", { id, status, response });
}
export function respondFeedback(id: string, response: string) {
  return runAdminAction("respondFeedback", { id, response });
}
export function assignFeedback(id: string, assignedTo: string) {
  return runAdminAction("assignFeedback", { id, assignedTo });
}

/* Admin: notifications */
export function addNotification(data: {
  title: string;
  message: string;
  channel: Notification["channel"];
  audience: string;
}) {
  return runAdminAction("addNotification", data);
}
export function setNotificationStatus(id: string, status: Notification["status"]) {
  return runAdminAction("setNotificationStatus", { id, status });
}
export function markNotificationRead(id: string) {
  return runAdminAction("markNotificationRead", { id });
}

/* Admin: reset site content to the starting catalogue */
export function resetAdminState() {
  return runAdminAction("resetAdminState");
}
