import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  BarChart3,
  Car,
  Check,
  ChevronRight,
  ExternalLink,
  Gavel,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  Package,
  Pencil,
  Plus,
  Settings,
  Store,
  Users,
  X,
} from "lucide-react";
import {
  addAuction,
  addFeedback,
  addNotification,
  addProduct,
  addVehicle,
  adjustStock,
  archiveVehicle,
  getAdminState,
  isAdminStateLoaded,
  loadAdminState,
  productStockStatus,
  resetAdminState,
  respondFeedback,
  setApplicationPayment,
  setApplicationStatus,
  setAuctionLifecycle,
  setFeedbackStatus,
  setNotificationStatus,
  setProductPublication,
  setVehicleAvailability,
  setVehicleFeatured,
  setVehiclePublication,
  updateProduct,
  updateVehicle,
  useAdminState,
  type Application,
  type AuctionInput,
  type AuctionLifecycle,
  type Availability,
  type Feedback,
  type FeedbackStatus,
  type Product,
  type ProductInput,
  type ProductPublication,
  type Publication,
  type Vehicle,
  type VehicleInput,
} from "../adminStore";
import { marketCars } from "../data";
import { useApp } from "../context/AppContext";
import { messageOf } from "../api";

/* ------------------------------------------------------------------ */
/* Shared UI                                                           */
/* ------------------------------------------------------------------ */

const NAV_SECTIONS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "vehicles", label: "Vehicle Inventory", icon: Car },
  { key: "marketplace", label: "Marketplace", icon: Store },
  { key: "auctions", label: "Auctions", icon: Gavel },
  { key: "accessories", label: "Accessories", icon: Package },
  { key: "customers", label: "Customers & CRM", icon: Users },
  { key: "feedback", label: "Feedback & Reviews", icon: MessageSquare },
  { key: "notifications", label: "Notifications", icon: Megaphone },
  { key: "reports", label: "Reports & Analytics", icon: BarChart3 },
  { key: "admin", label: "Administration & Settings", icon: Settings },
] as const;

type SectionKey = (typeof NAV_SECTIONS)[number]["key"];

function Modal({
  title,
  onClose,
  children,
  width = 720,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  width?: number;
}) {
  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0,0,0,.45)",
        zIndex: 200,
        display: "grid",
        placeItems: "center",
        padding: 16,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="panel"
        style={{
          width: "min(" + width + "px, 100%)",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: 24,
          background: "var(--surface)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
            gap: 12,
          }}
        >
          <h2 style={{ fontSize: 22, margin: 0 }}>{title}</h2>
          <button type="button" className="icon-btn" aria-label="Close" onClick={onClose}>
            <X size={18} aria-hidden />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const TONE: Record<string, { bg: string; color: string }> = {
  green: { bg: "rgba(28,128,72,.14)", color: "#1c8048" },
  red: { bg: "rgba(179,18,46,.14)", color: "var(--accent)" },
  amber: { bg: "rgba(170,110,10,.16)", color: "#8a5a06" },
  blue: { bg: "rgba(30,90,170,.14)", color: "#1e5aaa" },
  grey: { bg: "var(--paper)", color: "var(--ink2)" },
};

function Badge({ label, tone = "grey" }: { label: string; tone?: keyof typeof TONE }) {
  const c = TONE[tone];
  return (
    <span
      style={{
        display: "inline-block",
        padding: "2px 9px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 700,
        background: c.bg,
        color: c.color,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
  );
}

function Th({ children }: { children: ReactNode }) {
  return <th scope="col" style={{ whiteSpace: "nowrap" }}>{children}</th>;
}

function Empty({ colSpan, text }: { colSpan: number; text: string }) {
  return (
    <tr>
      <td colSpan={colSpan} className="muted" style={{ textAlign: "center", padding: 28 }}>
        {text}
      </td>
    </tr>
  );
}

/* ------------------------------------------------------------------ */
/* Forms                                                               */
/* ------------------------------------------------------------------ */

type VehicleFormState = {
  make: string;
  model: string;
  year: string;
  trim: string;
  vin: string;
  type: string;
  fuel: string;
  gear: string;
  engine: string;
  km: string;
  drive: string;
  color: string;
  price: string;
  oldPrice: string;
  mainPhoto: string;
  photos: string;
  desc: string;
  availability: Availability;
  publication: Publication;
  featured: boolean;
};

const emptyVehicleForm: VehicleFormState = {
  make: "",
  model: "",
  year: String(new Date().getFullYear()),
  trim: "",
  vin: "",
  type: "SUV",
  fuel: "Petrol",
  gear: "Automatic",
  engine: "",
  km: "0",
  drive: "",
  color: "",
  price: "",
  oldPrice: "",
  mainPhoto: "",
  photos: "",
  desc: "",
  availability: "available",
  publication: "draft",
  featured: false,
};

function vehicleToForm(v: Vehicle): VehicleFormState {
  return {
    make: v.make,
    model: v.model,
    year: String(v.year),
    trim: v.trim ?? "",
    vin: v.vin ?? "",
    type: v.type,
    fuel: v.fuel,
    gear: v.gear,
    engine: v.engine ?? "",
    km: String(v.km),
    drive: v.drive ?? "",
    color: v.color,
    price: String(v.price),
    oldPrice: v.oldPrice ? String(v.oldPrice) : "",
    mainPhoto: v.gallery[0]?.src || v.image || "",
    photos: v.gallery.slice(1).map((g) => g.src).join("\n"),
    desc: v.desc,
    availability: v.availability,
    publication: v.publication,
    featured: v.featured,
  };
}

function formToVehicleInput(f: VehicleFormState): VehicleInput {
  return {
    make: f.make.trim(),
    model: f.model.trim(),
    year: Number(f.year),
    trim: f.trim.trim() || undefined,
    vin: f.vin.trim() || undefined,
    type: f.type.trim(),
    fuel: f.fuel.trim(),
    gear: f.gear.trim(),
    engine: f.engine.trim() || undefined,
    km: Number(f.km) || 0,
    drive: f.drive.trim() || undefined,
    color: f.color.trim(),
    price: Number(f.price) || 0,
    oldPrice: f.oldPrice ? Number(f.oldPrice) : undefined,
    photos: [f.mainPhoto.trim(), ...f.photos.split("\n").map((s) => s.trim()).filter(Boolean)].filter(Boolean),
    desc: f.desc.trim(),
    availability: f.availability,
    publication: f.publication,
    featured: f.featured,
  };
}

type ProductFormState = {
  name: string;
  sku: string;
  category: string;
  brand: string;
  description: string;
  mainImage: string;
  images: string;
  price: string;
  stock: string;
  lowStockThreshold: string;
  variants: string;
  compatibility: string;
  weight: string;
  dimensions: string;
  publication: ProductPublication;
};

const emptyProductForm: ProductFormState = {
  name: "",
  sku: "",
  category: "",
  brand: "",
  description: "",
  mainImage: "",
  images: "",
  price: "",
  stock: "0",
  lowStockThreshold: "5",
  variants: "",
  compatibility: "",
  weight: "",
  dimensions: "",
  publication: "draft",
};

function productToForm(p: Product): ProductFormState {
  return {
    name: p.name,
    sku: p.sku,
    category: p.category,
    brand: p.brand,
    description: p.note,
    mainImage: p.img,
    images: "",
    price: String(p.price),
    stock: String(p.stock),
    lowStockThreshold: String(p.lowStockThreshold),
    variants: p.variants ?? "",
    compatibility: p.compatibility ?? "",
    weight: p.weight ?? "",
    dimensions: p.dimensions ?? "",
    publication: p.publication,
  };
}

function formToProductInput(f: ProductFormState): ProductInput {
  return {
    name: f.name.trim(),
    sku: f.sku.trim(),
    category: f.category.trim(),
    brand: f.brand.trim(),
    description: f.description.trim(),
    images: [f.mainImage.trim(), ...f.images.split("\n").map((s) => s.trim()).filter(Boolean)].filter(Boolean),
    price: Number(f.price) || 0,
    stock: Number(f.stock) || 0,
    lowStockThreshold: Number(f.lowStockThreshold) || 0,
    variants: f.variants.trim() || undefined,
    compatibility: f.compatibility.trim() || undefined,
    weight: f.weight.trim() || undefined,
    dimensions: f.dimensions.trim() || undefined,
    publication: f.publication,
  };
}

type AuctionFormState = {
  car: string;
  image: string;
  startingPrice: string;
  reservePrice: string;
  increment: string;
  opensAt: string;
  closesAt: string;
  lifecycle: AuctionLifecycle;
  description: string;
};

const emptyAuctionForm: AuctionFormState = {
  car: "",
  image: "",
  startingPrice: "",
  reservePrice: "",
  increment: "500",
  opensAt: "",
  closesAt: "",
  lifecycle: "draft",
  description: "",
};

function formToAuctionInput(f: AuctionFormState): AuctionInput {
  return {
    car: f.car.trim(),
    image: f.image.trim() || undefined,
    startingPrice: Number(f.startingPrice) || 0,
    reservePrice: f.reservePrice ? Number(f.reservePrice) : undefined,
    increment: Number(f.increment) || 0,
    opensAt: f.opensAt || undefined,
    closesAt: f.closesAt || undefined,
    lifecycle: f.lifecycle,
    description: f.description.trim() || undefined,
  };
}

const inputStyle: React.CSSProperties = { marginBottom: 12 };

function Field({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div style={inputStyle}>
      <label className="flabel">{label}</label>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function AdminPage() {
  const { showToast, fmtPrice, signOut, user } = useApp();
  const state = useAdminState();
  const [section, setSection] = useState<SectionKey>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  /* Load admin data from the server. Refresh on focus and every 30 seconds so new public applications appear. */
  useEffect(() => {
    let active = true;
    const fetchState = async (initial: boolean) => {
      try {
        await loadAdminState();
        if (!active) return;
        setLoadError("");
        setLoading(false);
      } catch (err) {
        if (!active) return;
        if (initial || !isAdminStateLoaded()) {
          setLoadError(messageOf(err, "Could not load admin data."));
          setLoading(false);
        }
      }
    };
    void fetchState(true);
    const timer = window.setInterval(() => { void fetchState(false); }, 30000);
    const onFocus = () => { void fetchState(false); };
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  /* Run a server action. Errors are shown by the app context; success messages are shown here. */
  const run = async (action: Promise<{ ok: boolean }>, success?: string): Promise<boolean> => {
    const result = await action;
    if (result.ok && success) showToast(success);
    return result.ok;
  };

  // Vehicle form modal
  const [vehicleModal, setVehicleModal] = useState<
    null | { mode: "add" } | { mode: "edit"; id: string }
  >(null);
  const [vehicleStep, setVehicleStep] = useState(1);
  const [vehicleForm, setVehicleForm] = useState<VehicleFormState>(emptyVehicleForm);
  const [vehicleError, setVehicleError] = useState("");
  const [vehicleQuery, setVehicleQuery] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState("all");

  // Product form modal
  const [productModal, setProductModal] = useState<
    null | { mode: "add" } | { mode: "edit"; id: number }
  >(null);
  const [productForm, setProductForm] = useState<ProductFormState>(emptyProductForm);
  const [productError, setProductError] = useState("");
  const [stockModal, setStockModal] = useState<{ id: number; name: string } | null>(null);
  const [stockQty, setStockQty] = useState("");
  const [stockReason, setStockReason] = useState("");

  // Auction modal
  const [auctionModal, setAuctionModal] = useState(false);
  const [auctionForm, setAuctionForm] = useState<AuctionFormState>(emptyAuctionForm);
  const [auctionError, setAuctionError] = useState("");

  // Feedback reply modal
  const [feedbackReply, setFeedbackReply] = useState<Feedback | null>(null);
  const [replyText, setReplyText] = useState("");

  // Notification composer
  const [notifForm, setNotifForm] = useState({
    title: "",
    message: "",
    channel: "in-app" as "in-app" | "email" | "sms",
    audience: "all",
  });
  const [notifError, setNotifError] = useState("");

  // Marketplace application detail
  const [appDetail, setAppDetail] = useState<Application | null>(null);

  /* ---------------- Derived metrics ---------------- */
  const vehicles = state.vehicles;
  const products = state.products;
  const auctionList = state.auctions;
  const applications = state.applications;
  const feedback = state.feedback;
  const notifications = state.notifications;
  const audit = state.audit;

  const pendingSeller = applications.filter(
    (a) => a.kind === "seller" && ["submitted", "under-review", "more-info"].includes(a.status)
  );
  const pendingBidder = applications.filter(
    (a) => a.kind === "auction" && ["submitted", "under-review", "more-info"].includes(a.status)
  );
  const activeAuctions = auctionList.filter((a) => a.lifecycle === "live");
  const lowStockProducts = products.filter((p) => {
    const s = productStockStatus(p);
    return s === "low-stock" || s === "out-of-stock";
  });
  const openFeedback = feedback.filter((f) =>
    ["new", "under-review", "escalated"].includes(f.status)
  );
  const queuedNotifications = notifications.filter((n) => n.status === "queued");

  const openVehicleModal = (target: null | { mode: "add" } | { mode: "edit"; id: string }) => {
    setVehicleModal(target);
    setVehicleError("");
    setVehicleStep(1);
    if (target?.mode === "edit") {
      const v = vehicles.find((x) => x.id === target.id);
      setVehicleForm(v ? vehicleToForm(v) : emptyVehicleForm);
    } else {
      setVehicleForm(emptyVehicleForm);
    }
  };

  const submitVehicle = async () => {
    const f = vehicleForm;
    if (
      !f.make.trim() ||
      !f.model.trim() ||
      !f.year ||
      !f.type.trim() ||
      !f.fuel.trim() ||
      !f.gear.trim() ||
      !f.color.trim() ||
      !f.price
    ) {
      setVehicleError("Fill in make, model, year, body type, fuel, gearbox, colour and price.");
      setVehicleStep(1);
      return;
    }
    if (Number(f.price) <= 0) {
      setVehicleError("Price must be greater than zero.");
      setVehicleStep(3);
      return;
    }
    const input = formToVehicleInput(f);
    const res = vehicleModal?.mode === "edit"
      ? await updateVehicle(vehicleModal.id, input)
      : await addVehicle(input);
    if (!res.ok) return;
    showToast(vehicleModal?.mode === "edit" ? "Vehicle updated." : "Vehicle added.");
    setVehicleModal(null);
  };

  const openProductModal = (target: null | { mode: "add" } | { mode: "edit"; id: number }) => {
    setProductModal(target);
    setProductError("");
    if (target?.mode === "edit") {
      const p = products.find((x) => x.id === target.id);
      setProductForm(p ? productToForm(p) : emptyProductForm);
    } else {
      setProductForm(emptyProductForm);
    }
  };

  const submitProduct = async () => {
    const f = productForm;
    if (!f.name.trim() || !f.sku.trim() || !f.category.trim() || !f.price) {
      setProductError("Fill in product name, SKU, category and price.");
      return;
    }
    if (Number(f.stock) < 0) {
      setProductError("Stock cannot be negative.");
      return;
    }
    const input = formToProductInput(f);
    const res = productModal?.mode === "edit"
      ? await updateProduct(productModal.id, input)
      : await addProduct(input);
    if (!res.ok) return;
    showToast(productModal?.mode === "edit" ? "Product updated." : "Product added.");
    setProductModal(null);
  };

  const openStockModal = (p: Product) => {
    setStockModal({ id: p.id, name: p.name });
    setStockQty(String(p.stock));
    setStockReason("");
  };

  const submitStock = async () => {
    if (!stockModal) return;
    const p = products.find((x) => x.id === stockModal.id);
    if (!p) return;
    const next = Number(stockQty);
    if (Number.isNaN(next) || next < 0) {
      showToast("Enter a valid stock quantity.");
      return;
    }
    if (!stockReason.trim()) {
      showToast("Enter a reason for the stock change.");
      return;
    }
    const qty = next - p.stock;
    if (qty === 0) {
      showToast("Stock is unchanged.");
      return;
    }
    const ok = await run(adjustStock(p.id, qty, stockReason.trim()), "Stock adjusted.");
    if (ok) setStockModal(null);
  };

  const submitAuction = async () => {
    const f = auctionForm;
    if (!f.car.trim() || !f.startingPrice) {
      setAuctionError("Fill in the vehicle name and starting price.");
      return;
    }
    if (Number(f.startingPrice) <= 0) {
      setAuctionError("Starting price must be greater than zero.");
      return;
    }
    const ok = await run(addAuction(formToAuctionInput(f)), "Auction created.");
    if (!ok) return;
    setAuctionModal(false);
    setAuctionForm(emptyAuctionForm);
  };

  const submitNotification = async () => {
    if (!notifForm.title.trim() || !notifForm.message.trim()) {
      setNotifError("Enter a title and a message.");
      return;
    }
    setNotifError("");
    const ok = await run(
      addNotification({
        title: notifForm.title.trim(),
        message: notifForm.message.trim(),
        channel: notifForm.channel,
        audience: notifForm.audience,
      }),
      "Notification queued."
    );
    if (!ok) return;
    setNotifForm({ title: "", message: "", channel: "in-app", audience: "all" });
  };

  /* ---------------- Overview ---------------- */
  const renderOverview = () => {
    const metrics: { label: string; value: string | number; note: string }[] = [
      {
        label: "Published vehicles",
        value: vehicles.filter((v) => v.publication === "published").length,
        note: vehicles.filter((v) => v.availability === "available").length + " available",
      },
      {
        label: "Reserved vehicles",
        value: vehicles.filter((v) => v.availability === "reserved").length,
        note: vehicles.filter((v) => v.availability === "sold").length + " sold",
      },
      {
        label: "Accessories",
        value: products.length,
        note: lowStockProducts.length + " need stock attention",
      },
      {
        label: "Active auctions",
        value: activeAuctions.length,
        note: auctionList.length + " total auctions",
      },
      {
        label: "Pending applications",
        value: pendingSeller.length + pendingBidder.length,
        note: pendingSeller.length + " sellers · " + pendingBidder.length + " bidders",
      },
      {
        label: "Open feedback",
        value: openFeedback.length,
        note: feedback.length + " total records",
      },
      {
        label: "Notification queue",
        value: queuedNotifications.length,
        note: notifications.length + " total sent or queued",
      },
      {
        label: "Auction results",
        value: fmtPrice(
          auctionList
            .filter((a) => a.lifecycle === "completed")
            .reduce((s, a) => s + a.currentBid, 0)
        ),
        note: auctionList.filter((a) => a.lifecycle === "completed").length + " completed",
      },
    ];

    const attention: { text: string; count: number; go: SectionKey }[] = [];
    if (pendingSeller.length)
      attention.push({ text: "Seller applications awaiting review", count: pendingSeller.length, go: "marketplace" });
    if (pendingBidder.length)
      attention.push({ text: "Auction applications awaiting review", count: pendingBidder.length, go: "marketplace" });
    if (lowStockProducts.length)
      attention.push({ text: "Products low or out of stock", count: lowStockProducts.length, go: "accessories" });
    if (openFeedback.length)
      attention.push({ text: "Feedback awaiting a response", count: openFeedback.length, go: "feedback" });
    if (queuedNotifications.length)
      attention.push({ text: "Notifications queued for delivery", count: queuedNotifications.length, go: "notifications" });

    return (
      <div>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
            gap: 14,
            marginBottom: 24,
          }}
        >
          {metrics.map((m) => (
            <div key={m.label} className="panel" style={{ padding: 18 }}>
              <p className="muted" style={{ margin: "0 0 6px", fontSize: 13 }}>
                {m.label}
              </p>
              <p className="num" style={{ fontSize: 30, fontWeight: 800, margin: 0, lineHeight: 1.1 }}>
                {m.value}
              </p>
              <p className="muted" style={{ fontSize: 12, margin: "4px 0 0" }}>
                {m.note}
              </p>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <div className="panel" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 18, margin: "0 0 6px" }}>Attention queue</h3>
            <p className="muted" style={{ fontSize: 14, margin: "0 0 12px" }}>
              Items that need an administrator.
            </p>
            {attention.length === 0 ? (
              <p className="muted" style={{ fontSize: 14, margin: 0 }}>
                Nothing needs attention right now.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {attention.map((a) => (
                  <button
                    key={a.text}
                    type="button"
                    onClick={() => setSection(a.go)}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      gap: 10,
                      padding: 12,
                      background: "var(--paper)",
                      border: "1px solid var(--line)",
                      borderRadius: 10,
                      cursor: "pointer",
                      textAlign: "left",
                      width: "100%",
                    }}
                  >
                    <span style={{ fontSize: 14 }}>{a.text}</span>
                    <Badge label={String(a.count)} tone="red" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="panel" style={{ padding: 20 }}>
            <h3 style={{ fontSize: 18, margin: "0 0 6px" }}>Recent activity</h3>
            <p className="muted" style={{ fontSize: 14, margin: "0 0 12px" }}>
              Latest recorded actions.
            </p>
            {audit.length === 0 ? (
              <p className="muted" style={{ fontSize: 14, margin: 0 }}>
                No actions recorded yet. Add a vehicle, approve an application or adjust stock.
              </p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {audit.slice(0, 8).map((e) => (
                  <div key={e.id} style={{ padding: 12, background: "var(--paper)", borderRadius: 10 }}>
                    <p style={{ fontSize: 14, margin: 0, fontWeight: 600 }}>
                      {e.action} · {e.target}
                    </p>
                    <p className="muted" style={{ fontSize: 12, margin: "2px 0 0" }}>
                      {e.detail}
                    </p>
                    <p className="muted" style={{ fontSize: 11, margin: "4px 0 0" }}>
                      {new Date(e.at).toLocaleString()} · {e.admin}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  /* ---------------- Vehicles ---------------- */
  const filteredVehicles = vehicles.filter((v) => {
    const q = vehicleQuery.trim().toLowerCase();
    if (q && !(v.name + " " + v.id + " " + v.seller).toLowerCase().includes(q)) return false;
    if (vehicleFilter === "all") return true;
    if (vehicleFilter === "published") return v.publication === "published";
    if (vehicleFilter === "draft") return v.publication === "draft";
    if (vehicleFilter === "archived") return v.publication === "archived";
    return v.availability === vehicleFilter;
  });

  const renderVehicles = () => (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Vehicle Inventory</h2>
          <p className="muted" style={{ fontSize: 14, margin: 0 }}>
            Official Ayyan Motors vehicle listings.
          </p>
        </div>
        <button type="button" className="btn btn-accent" onClick={() => openVehicleModal({ mode: "add" })}>
          <Plus size={17} aria-hidden /> Add vehicle
        </button>
      </div>

      <div className="toolbar" style={{ marginBottom: 14 }}>
        <input
          className="field"
          style={{ flex: "1 1 220px" }}
          type="search"
          placeholder="Search make, model or stock ID"
          value={vehicleQuery}
          onChange={(e) => setVehicleQuery(e.target.value)}
        />
        <select
          className="field"
          style={{ width: "auto" }}
          value={vehicleFilter}
          onChange={(e) => setVehicleFilter(e.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="available">Available</option>
          <option value="reserved">Reserved</option>
          <option value="sold">Sold</option>
          <option value="unavailable">Unavailable</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <Th>Vehicle</Th>
              <Th>Stock ID</Th>
              <Th>Year</Th>
              <Th>Mileage</Th>
              <Th>Fuel</Th>
              <Th>Gearbox</Th>
              <Th>Price</Th>
              <Th>Availability</Th>
              <Th>Publication</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {filteredVehicles.length === 0 ? (
              <Empty colSpan={10} text="No vehicles match. Add a vehicle to get started." />
            ) : (
              filteredVehicles.map((v) => (
                <tr key={v.id}>
                  <td>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <img
                        src={v.image}
                        alt=""
                        width={56}
                        height={42}
                        style={{ objectFit: "cover", borderRadius: 6, flexShrink: 0 }}
                      />
                      <div>
                        <div style={{ fontWeight: 600 }}>{v.name}</div>
                        {v.featured ? <Badge label="Featured" tone="blue" /> : null}
                      </div>
                    </div>
                  </td>
                  <td className="muted" style={{ fontSize: 13 }}>{v.id}</td>
                  <td className="num">{v.year}</td>
                  <td className="num">{v.km.toLocaleString()}</td>
                  <td>{v.fuel}</td>
                  <td>{v.gear}</td>
                  <td className="num">{fmtPrice(v.price)}</td>
                  <td>
                    <select
                      aria-label={"Availability for " + v.name}
                      className="field"
                      style={{ minHeight: 34, padding: "4px 8px", fontSize: 13 }}
                      value={v.availability}
                      onChange={(e) => {
                        void run(setVehicleAvailability(v.id, e.target.value as Availability), "Availability updated.");
                      }}
                    >
                      <option value="available">Available</option>
                      <option value="reserved">Reserved</option>
                      <option value="sold">Sold</option>
                      <option value="unavailable">Unavailable</option>
                    </select>
                  </td>
                  <td>
                    <select
                      aria-label={"Publication for " + v.name}
                      className="field"
                      style={{ minHeight: 34, padding: "4px 8px", fontSize: 13 }}
                      value={v.publication}
                      onChange={(e) => {
                        void run(setVehiclePublication(v.id, e.target.value as Publication), "Publication updated.");
                      }}
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="archived">Archived</option>
                    </select>
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: "6px 10px", fontSize: 13, minHeight: 34 }}
                        onClick={() => openVehicleModal({ mode: "edit", id: v.id })}
                      >
                        <Pencil size={14} aria-hidden /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: "6px 10px", fontSize: 13, minHeight: 34 }}
                        onClick={() => {
                          void run(setVehicleFeatured(v.id, !v.featured), v.featured ? "Unfeatured." : "Featured.");
                        }}
                      >
                        {v.featured ? "Unfeature" : "Feature"}
                      </button>
                      {v.publication !== "archived" ? (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "6px 10px", fontSize: 13, minHeight: 34 }}
                          onClick={() => {
                            if (!window.confirm("Archive " + v.name + "? It will be removed from the public site.")) return;
                            void run(archiveVehicle(v.id), "Vehicle archived.");
                          }}
                        >
                          <Archive size={14} aria-hidden /> Archive
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  /* ---------------- Marketplace ---------------- */
  const renderApplicationTable = (items: Application[], kind: "seller" | "auction") => (
    <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
      <table>
        <thead>
          <tr>
            <Th>Applicant</Th>
            <Th>Contact</Th>
            <Th>Detail</Th>
            {kind === "auction" ? <Th>Payment</Th> : null}
            <Th>Status</Th>
            <Th>Submitted</Th>
            <Th>Actions</Th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <Empty
              colSpan={kind === "auction" ? 7 : 6}
              text={
                kind === "seller"
                  ? "No seller applications yet. They appear when someone submits the form on the Marketplace page."
                  : "No auction applications yet. They appear when someone submits the form on the Auctions page."
              }
            />
          ) : (
            items.map((a) => (
              <tr key={a.id}>
                <td>
                  <button
                    type="button"
                    className="text-link"
                    style={{ fontWeight: 600 }}
                    onClick={() => setAppDetail(a)}
                  >
                    {a.applicant}
                  </button>
                </td>
                <td className="muted" style={{ fontSize: 13 }}>
                  {a.email}
                  <br />
                  {a.phone}
                </td>
                <td className="muted" style={{ fontSize: 13 }}>{a.detail}</td>
                {kind === "auction" ? (
                  <td>
                    <Badge
                      label={a.paymentStatus === "confirmed" ? "Confirmed" : "Pending"}
                      tone={a.paymentStatus === "confirmed" ? "green" : "amber"}
                    />
                  </td>
                ) : null}
                <td>
                  <Badge
                    label={a.status}
                    tone={
                      a.status === "approved"
                        ? "green"
                        : a.status === "rejected"
                        ? "red"
                        : a.status === "more-info"
                        ? "amber"
                        : a.status === "suspended"
                        ? "red"
                        : "blue"
                    }
                  />
                </td>
                <td className="muted" style={{ fontSize: 12 }}>
                  {new Date(a.createdAt).toLocaleDateString()}
                </td>
                <td>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {["submitted", "under-review", "more-info"].includes(a.status) ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-accent"
                          style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                          onClick={() => {
                            void run(setApplicationStatus(a.id, "approved"), "Application approved.");
                          }}
                        >
                          <Check size={13} aria-hidden /> Approve
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                          onClick={() => {
                            const reason = window.prompt("Reason for rejection (required):");
                            if (reason === null) return;
                            if (!reason.trim()) {
                              showToast("A reason is required to reject.");
                              return;
                            }
                            void run(setApplicationStatus(a.id, "rejected", reason.trim()), "Application rejected.");
                          }}
                        >
                          Reject
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                          onClick={() => {
                            void run(setApplicationStatus(a.id, "more-info", "More information requested."), "Marked as more information required.");
                          }}
                        >
                          Request info
                        </button>
                      </>
                    ) : null}
                    {a.status === "approved" ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                        onClick={() => {
                          void run(setApplicationStatus(a.id, "suspended", "Account suspended."), "Application suspended.");
                        }}
                      >
                        Suspend
                      </button>
                    ) : null}
                    {a.status === "suspended" ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                        onClick={() => {
                          void run(setApplicationStatus(a.id, "approved", "Reopened."), "Application reopened.");
                        }}
                      >
                        Reactivate
                      </button>
                    ) : null}
                    {kind === "auction" && a.status === "approved" ? (
                      <button
                        type="button"
                        className="btn btn-ghost"
                        style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                        onClick={() => {
                          const nextPayment = a.paymentStatus === "confirmed" ? "pending" : "confirmed";
                          void run(setApplicationPayment(a.id, nextPayment), nextPayment === "confirmed" ? "Payment confirmed." : "Payment set to pending.");
                        }}
                      >
                        {a.paymentStatus === "confirmed" ? "Set unpaid" : "Confirm payment"}
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  const renderMarketplace = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div>
        <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Seller applications</h2>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 12px" }}>
          Approve a seller to let them list. Approval does not publish their listings.
        </p>
        {renderApplicationTable(
          applications.filter((a) => a.kind === "seller"),
          "seller"
        )}
      </div>

      <div>
        <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Auction applications</h2>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 12px" }}>
          Approval allows bidding. Payment confirmation is a separate step.
        </p>
        {renderApplicationTable(
          applications.filter((a) => a.kind === "auction"),
          "auction"
        )}
      </div>

      <div>
        <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Seller directory</h2>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 12px" }}>
          Approved seller accounts.
        </p>
        <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <Th>Seller</Th>
                <Th>Email</Th>
                <Th>Phone</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {applications.filter((a) => a.kind === "seller" && a.status === "approved").length === 0 ? (
                <Empty colSpan={4} text="No approved sellers yet." />
              ) : (
                applications
                  .filter((a) => a.kind === "seller" && a.status === "approved")
                  .map((a) => (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 600 }}>{a.applicant}</td>
                      <td>{a.email}</td>
                      <td>{a.phone}</td>
                      <td><Badge label="Approved" tone="green" /></td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Marketplace listings</h2>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 12px" }}>
          Third-party listings. Every listing is separate from official stock.
        </p>
        <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <Th>Car</Th>
                <Th>Seller</Th>
                <Th>Availability</Th>
              </tr>
            </thead>
            <tbody>
              {marketCars.length === 0 ? (
                <Empty colSpan={3} text="No marketplace listings have been submitted yet." />
              ) : (
                marketCars.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td>{c.seller} · {c.sellerType}</td>
                    <td>{c.stock ? "Available" : "Unavailable"}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  /* ---------------- Auctions ---------------- */
  const renderAuctions = () => (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Auction operations</h2>
          <p className="muted" style={{ fontSize: 14, margin: 0 }}>
            Create auctions, schedule them and move them through their lifecycle.
          </p>
        </div>
        <button type="button" className="btn btn-accent" onClick={() => setAuctionModal(true)}>
          <Plus size={17} aria-hidden /> New auction
        </button>
      </div>

      <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <Th>Vehicle</Th>
              <Th>Lifecycle</Th>
              <Th>Starting price</Th>
              <Th>Reserve</Th>
              <Th>Increment</Th>
              <Th>Opens</Th>
              <Th>Closes</Th>
              <Th>Bids</Th>
              <Th>Current bid</Th>
            </tr>
          </thead>
          <tbody>
            {auctionList.length === 0 ? (
              <Empty colSpan={9} text="No auctions yet. Use New auction to create one." />
            ) : (
              auctionList.map((a) => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 600 }}>{a.car}</td>
                  <td>
                    <select
                      aria-label={"Lifecycle for " + a.car}
                      className="field"
                      style={{ minHeight: 34, padding: "4px 8px", fontSize: 13 }}
                      value={a.lifecycle}
                      onChange={(e) => {
                        void run(setAuctionLifecycle(a.id, e.target.value as AuctionLifecycle), "Auction status updated.");
                      }}
                    >
                      <option value="draft">Draft</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="live">Live</option>
                      <option value="ended">Ended</option>
                      <option value="settlement">Settlement</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </td>
                  <td className="num">{fmtPrice(a.startingPrice)}</td>
                  <td className="num">{a.reservePrice ? fmtPrice(a.reservePrice) : "—"}</td>
                  <td className="num">{fmtPrice(a.increment)}</td>
                  <td className="muted">{a.opensAt ? new Date(a.opensAt).toLocaleDateString() : "—"}</td>
                  <td className="muted">{a.closesAt ? new Date(a.closesAt).toLocaleDateString() : "—"}</td>
                  <td className="num">{a.bids}</td>
                  <td className="num">{fmtPrice(a.currentBid)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
        Auctions are stored on the server. Online bid placement, bid history and payment capture are
        not connected in this build; bids and payments are handled by the team through approved applications.
      </p>
    </div>
  );

  /* ---------------- Accessories ---------------- */
  const renderAccessories = () => (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Accessories</h2>
          <p className="muted" style={{ fontSize: 14, margin: 0 }}>
            Products, stock levels and the stock movement ledger.
          </p>
        </div>
        <button type="button" className="btn btn-accent" onClick={() => openProductModal({ mode: "add" })}>
          <Plus size={17} aria-hidden /> Add product
        </button>
      </div>

      <div className="panel" style={{ padding: 8, overflowX: "auto", marginBottom: 24 }}>
        <table>
          <thead>
            <tr>
              <Th>Product</Th>
              <Th>SKU</Th>
              <Th>Category</Th>
              <Th>Price</Th>
              <Th>Stock</Th>
              <Th>Status</Th>
              <Th>Publication</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {products.length === 0 ? (
              <Empty colSpan={8} text="No products yet. Add a product to show it on the Accessories page." />
            ) : (
              products.map((p) => {
                const st = productStockStatus(p);
                return (
                  <tr key={p.id}>
                    <td style={{ fontWeight: 600 }}>{p.name}</td>
                    <td className="muted" style={{ fontSize: 13 }}>{p.sku}</td>
                    <td>{p.category}</td>
                    <td className="num">{fmtPrice(p.price)}</td>
                    <td className="num">{p.stock}</td>
                    <td>
                      <Badge
                        label={
                          st === "in-stock"
                            ? "In stock"
                            : st === "low-stock"
                            ? "Low stock"
                            : st === "out-of-stock"
                            ? "Out of stock"
                            : "Archived"
                        }
                        tone={
                          st === "in-stock"
                            ? "green"
                            : st === "low-stock"
                            ? "amber"
                            : st === "out-of-stock"
                            ? "red"
                            : "grey"
                        }
                      />
                    </td>
                    <td>
                      <select
                        aria-label={"Publication for " + p.name}
                        className="field"
                        style={{ minHeight: 34, padding: "4px 8px", fontSize: 13 }}
                        value={p.publication}
                        onChange={(e) => {
                          void run(setProductPublication(p.id, e.target.value as ProductPublication), "Product publication updated.");
                        }}
                      >
                        <option value="draft">Draft</option>
                        <option value="published">Published</option>
                        <option value="archived">Archived</option>
                      </select>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "6px 10px", fontSize: 13, minHeight: 34 }}
                          onClick={() => openStockModal(p)}
                        >
                          Adjust stock
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "6px 10px", fontSize: 13, minHeight: 34 }}
                          onClick={() => openProductModal({ mode: "edit", id: p.id })}
                        >
                          <Pencil size={14} aria-hidden /> Edit
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <h3 style={{ fontSize: 18, margin: "0 0 10px" }}>Stock movement ledger</h3>
      <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <Th>Date</Th>
              <Th>Product</Th>
              <Th>Change</Th>
              <Th>Reason</Th>
              <Th>Admin</Th>
            </tr>
          </thead>
          <tbody>
            {state.stockMoves.length === 0 ? (
              <Empty colSpan={5} text="No stock movements yet." />
            ) : (
              state.stockMoves.map((m) => (
                <tr key={m.id}>
                  <td className="muted" style={{ fontSize: 13 }}>{new Date(m.at).toLocaleString()}</td>
                  <td style={{ fontWeight: 600 }}>{m.productName}</td>
                  <td className="num" style={{ color: m.qty < 0 ? "var(--accent)" : undefined, fontWeight: 700 }}>
                    {m.qty > 0 ? "+" : ""}{m.qty}
                  </td>
                  <td>{m.reason}</td>
                  <td className="muted">{m.admin}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  /* ---------------- Customers ---------------- */
  const renderCustomers = () => {
    const accounts = state.customers;
    const knownEmails = new Set(accounts.map((c) => c.email.toLowerCase()));
    const leadEmails = Array.from(
      new Set(
        [
          ...applications.map((a) => a.email.toLowerCase()),
          ...feedback.map((f) => (f.email || "").toLowerCase()),
        ].filter((email) => email && !knownEmails.has(email))
      )
    );
    const rows = [
      ...accounts.map((c) => ({
        key: c.id,
        name: c.name,
        email: c.email,
        phone: c.phone || "—",
        status: c.status,
        hasAccount: true,
        joined: c.createdAt,
      })),
      ...leadEmails.map((email) => {
        const app = applications.find((a) => a.email.toLowerCase() === email);
        const fb = feedback.find((f) => (f.email || "").toLowerCase() === email);
        return {
          key: "lead-" + email,
          name: app?.applicant || fb?.customer || "Website visitor",
          email,
          phone: app?.phone || "—",
          status: "no account",
          hasAccount: false,
          joined: app?.createdAt || fb?.createdAt || "",
        };
      }),
    ];
    return (
      <div>
        <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Customers & CRM</h2>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 16px" }}>
          Registered customer accounts and people who sent an application or feedback without an account.
        </p>
        <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <Th>Customer</Th>
                <Th>Account</Th>
                <Th>Email</Th>
                <Th>Phone</Th>
                <Th>Applications</Th>
                <Th>Feedback</Th>
                <Th>Joined / first seen</Th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <Empty colSpan={7} text="No customers yet. Accounts and website submissions appear here." />
              ) : (
                rows.map((row) => {
                  const email = row.email.toLowerCase();
                  return (
                    <tr key={row.key}>
                      <td style={{ fontWeight: 600 }}>{row.name}</td>
                      <td>
                        <Badge
                          label={row.hasAccount ? (row.status === "active" ? "Active" : row.status) : "No account"}
                          tone={row.hasAccount && row.status === "active" ? "green" : "grey"}
                        />
                      </td>
                      <td className="muted" style={{ fontSize: 13 }}>{row.email}</td>
                      <td className="muted" style={{ fontSize: 13 }}>{row.phone}</td>
                      <td className="num">{applications.filter((a) => a.email.toLowerCase() === email).length}</td>
                      <td className="num">{feedback.filter((f) => (f.email || "").toLowerCase() === email).length}</td>
                      <td className="muted" style={{ fontSize: 13 }}>
                        {row.joined ? new Date(row.joined).toLocaleDateString() : "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 12 }}>
          Customer accounts and passwords are stored on the server. Saved vehicles stay in each visitor's browser.
        </p>
      </div>
    );
  };

  /* ---------------- Feedback ---------------- */
  const renderFeedback = () => (
    <div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Feedback & Reviews</h2>
          <p className="muted" style={{ fontSize: 14, margin: 0 }}>
            Respond to customer messages and update their status.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            void run(
              addFeedback({
                customer: "Walk-in customer",
                category: "website",
                subject: "Test feedback",
                message: "Added from the admin page. Use this to check the workflow.",
              }),
              "Feedback record added."
            );
          }}
        >
          <Plus size={16} aria-hidden /> Add record
        </button>
      </div>

      <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              <Th>Customer</Th>
              <Th>Category</Th>
              <Th>Message</Th>
              <Th>Status</Th>
              <Th>Date</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {feedback.length === 0 ? (
              <Empty colSpan={6} text="No feedback yet." />
            ) : (
              feedback.map((f) => (
                <tr key={f.id}>
                  <td style={{ fontWeight: 600 }}>{f.customer}</td>
                  <td><Badge label={f.category} tone="blue" /></td>
                  <td style={{ maxWidth: 320 }}>
                    <div style={{ fontWeight: 600 }}>{f.subject}</div>
                    <div className="muted" style={{ fontSize: 13 }}>{f.message}</div>
                    {f.response ? (
                      <div style={{ fontSize: 13, marginTop: 4 }}>
                        <strong>Reply:</strong> {f.response}
                      </div>
                    ) : null}
                  </td>
                  <td>
                    <select
                      aria-label={"Status for " + f.customer}
                      className="field"
                      style={{ minHeight: 34, padding: "4px 8px", fontSize: 13 }}
                      value={f.status}
                      onChange={(e) => {
                        void run(setFeedbackStatus(f.id, e.target.value as FeedbackStatus), "Feedback status updated.");
                      }}
                    >
                      <option value="new">New</option>
                      <option value="under-review">Under review</option>
                      <option value="responded">Responded</option>
                      <option value="resolved">Resolved</option>
                      <option value="escalated">Escalated</option>
                      <option value="archived">Archived</option>
                    </select>
                  </td>
                  <td className="muted" style={{ fontSize: 12 }}>
                    {new Date(f.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="btn btn-accent"
                        style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                        onClick={() => {
                          setFeedbackReply(f);
                          setReplyText(f.response ?? "");
                        }}
                      >
                        Reply
                      </button>
                      {f.status !== "escalated" && f.status !== "resolved" ? (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                          onClick={() => {
                            void run(setFeedbackStatus(f.id, "escalated"), "Feedback escalated.");
                          }}
                        >
                          Escalate
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  /* ---------------- Notifications ---------------- */
  const renderNotifications = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div>
        <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Notifications</h2>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 12px" }}>
          Write a message and choose who sees it and where it is sent.
        </p>
        <div className="panel" style={{ padding: 20 }}>
          {notifError ? (
            <p role="alert" style={{ color: "var(--accent)", fontSize: 14, fontWeight: 600 }}>
              {notifError}
            </p>
          ) : null}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
            <Field label="Title">
              <input
                className="field"
                value={notifForm.title}
                onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                placeholder="New vehicle available"
              />
            </Field>
            <Field label="Audience">
              <select
                className="field"
                value={notifForm.audience}
                onChange={(e) => setNotifForm({ ...notifForm, audience: e.target.value })}
              >
                <option value="all">All customers</option>
                <option value="auction-bidders">Approved auction bidders</option>
                <option value="sellers">Approved sellers</option>
              </select>
            </Field>
            <Field label="Channel">
              <select
                className="field"
                value={notifForm.channel}
                onChange={(e) =>
                  setNotifForm({ ...notifForm, channel: e.target.value as "in-app" | "email" | "sms" })
                }
              >
                <option value="in-app">In-app</option>
                <option value="email">Email</option>
                <option value="sms">SMS</option>
              </select>
            </Field>
          </div>
          <Field label="Message">
            <textarea
              className="field"
              rows={3}
              value={notifForm.message}
              onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
              placeholder="Write the message shown to customers."
            />
          </Field>
          <button type="button" className="btn btn-accent" onClick={submitNotification}>
            <Megaphone size={16} aria-hidden /> Queue notification
          </button>
        </div>
      </div>

      <div>
        <h3 style={{ fontSize: 18, margin: "0 0 10px" }}>Notification log</h3>
        <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <Th>Title</Th>
                <Th>Audience</Th>
                <Th>Channel</Th>
                <Th>Status</Th>
                <Th>Created</Th>
                <Th>Actions</Th>
              </tr>
            </thead>
            <tbody>
              {notifications.length === 0 ? (
                <Empty colSpan={6} text="No notifications yet." />
              ) : (
                notifications.map((n) => (
                  <tr key={n.id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{n.title}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{n.message}</div>
                    </td>
                    <td>{n.audience}</td>
                    <td>{n.channel}</td>
                    <td>
                      <Badge
                        label={n.status}
                        tone={
                          n.status === "sent"
                            ? "green"
                            : n.status === "failed"
                            ? "red"
                            : n.status === "queued"
                            ? "amber"
                            : "grey"
                        }
                      />
                    </td>
                    <td className="muted" style={{ fontSize: 12 }}>
                      {new Date(n.createdAt).toLocaleString()}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                        {n.status !== "sent" ? (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                            onClick={() => {
                              void run(setNotificationStatus(n.id, "sent"), "Marked as sent.");
                            }}
                          >
                            Mark sent
                          </button>
                        ) : null}
                        {n.status !== "failed" ? (
                          <button
                            type="button"
                            className="btn btn-ghost"
                            style={{ padding: "5px 10px", fontSize: 12, minHeight: 32 }}
                            onClick={() => {
                              void run(setNotificationStatus(n.id, "failed"), "Marked as failed.");
                            }}
                          >
                            Mark failed
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>
          In-app notices appear in signed-in customer dashboards while queued or sent. Email and SMS
          need a delivery provider. Until one is connected, marking a message sent only records that
          choice; it does not prove the message was delivered.
        </p>
      </div>
    </div>
  );

  /* ---------------- Reports ---------------- */
  const renderReports = () => {
    const bars: { label: string; value: number; tone: string }[] = [
      { label: "Available", value: vehicles.filter((v) => v.availability === "available").length, tone: "var(--accent)" },
      { label: "Reserved", value: vehicles.filter((v) => v.availability === "reserved").length, tone: "#8a5a06" },
      { label: "Sold", value: vehicles.filter((v) => v.availability === "sold").length, tone: "#1c8048" },
      { label: "Unavailable", value: vehicles.filter((v) => v.availability === "unavailable").length, tone: "var(--ink2)" },
    ];
    const max = Math.max(1, ...bars.map((b) => b.value));

    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div>
          <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Reports & Analytics</h2>
          <p className="muted" style={{ fontSize: 14, margin: 0 }}>
            Numbers calculated from the live server records. No simulated metrics.
          </p>
        </div>

        <div className="panel" style={{ padding: 20 }}>
          <h3 style={{ fontSize: 18, margin: "0 0 14px" }}>Vehicle availability</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {bars.map((b) => (
              <div key={b.label} style={{ display: "grid", gridTemplateColumns: "110px 1fr 40px", gap: 10, alignItems: "center" }}>
                <span style={{ fontSize: 14 }}>{b.label}</span>
                <div style={{ height: 12, background: "var(--paper)", borderRadius: 999, overflow: "hidden" }}>
                  <div
                    style={{
                      width: (b.value / max) * 100 + "%",
                      height: "100%",
                      background: b.tone,
                      borderRadius: 999,
                      transition: "width 300ms var(--ease-out)",
                    }}
                  />
                </div>
                <span className="num" style={{ fontWeight: 700, textAlign: "right" }}>{b.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 16 }}>
          {[
            {
              title: "Applications",
              rows: [
                ["Seller applications", applications.filter((a) => a.kind === "seller").length],
                ["Auction applications", applications.filter((a) => a.kind === "auction").length],
                ["Approved sellers", applications.filter((a) => a.kind === "seller" && a.status === "approved").length],
                ["Approved bidders", applications.filter((a) => a.kind === "auction" && a.status === "approved").length],
              ] as [string, number][],
            },
            {
              title: "Accessories",
              rows: [
                ["Products", products.length],
                ["In stock", products.filter((p) => productStockStatus(p) === "in-stock").length],
                ["Low stock", products.filter((p) => productStockStatus(p) === "low-stock").length],
                ["Out of stock", products.filter((p) => productStockStatus(p) === "out-of-stock").length],
              ] as [string, number][],
            },
            {
              title: "Auctions & feedback",
              rows: [
                ["Total auctions", auctionList.length],
                ["Live auctions", activeAuctions.length],
                ["Completed auctions", auctionList.filter((a) => a.lifecycle === "completed").length],
                ["Feedback records", feedback.length],
              ] as [string, number][],
            },
          ].map((group) => (
            <div key={group.title} className="panel" style={{ padding: 20 }}>
              <h3 style={{ fontSize: 18, margin: "0 0 12px" }}>{group.title}</h3>
              {group.rows.map(([label, value]) => (
                <div
                  key={label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    padding: "8px 0",
                    borderBottom: "1px solid var(--line)",
                    fontSize: 14,
                  }}
                >
                  <span className="muted">{label}</span>
                  <span className="num" style={{ fontWeight: 700 }}>{value}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    );
  };

  /* ---------------- Admin & settings ---------------- */
  const renderAdmin = () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div>
        <h2 style={{ fontSize: 24, margin: "0 0 4px" }}>Administration & Settings</h2>
        <p className="muted" style={{ fontSize: 14, margin: 0 }}>
          Roles, permissions and the audit trail.
        </p>
      </div>

      <div className="panel" style={{ padding: 20 }}>
        <h3 style={{ fontSize: 18, margin: "0 0 10px" }}>Roles</h3>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 8 }}>
          {[
            ["Super Administrator", "Full access to every section"],
            ["Inventory Manager", "Vehicles and pricing"],
            ["Marketplace Manager", "Seller applications and listings"],
            ["Auction Manager", "Auctions and applications"],
            ["Accessories Manager", "Products and stock"],
            ["Customer Support", "Feedback and enquiries"],
            ["Marketing Manager", "Notifications and campaigns"],
            ["Read-only Analyst", "Reports only"],
          ].map(([role, desc]) => (
            <div key={role} style={{ padding: 12, background: "var(--paper)", borderRadius: 10 }}>
              <p style={{ margin: 0, fontWeight: 600, fontSize: 14 }}>{role}</p>
              <p className="muted" style={{ margin: "2px 0 0", fontSize: 12 }}>{desc}</p>
            </div>
          ))}
        </div>
        <p className="muted" style={{ fontSize: 13, marginTop: 14 }}>
          The server enforces two roles in this build: administrator (full admin access) and customer (dashboard only). The other role names above are planning labels, not active permissions.
        </p>
      </div>

      <div>
        <h3 style={{ fontSize: 18, margin: "0 0 10px" }}>Audit log</h3>
        <div className="panel" style={{ padding: 8, overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Admin</Th>
                <Th>Action</Th>
                <Th>Target</Th>
                <Th>Detail</Th>
              </tr>
            </thead>
            <tbody>
              {audit.length === 0 ? (
                <Empty colSpan={5} text="No actions recorded yet." />
              ) : (
                audit.map((e) => (
                  <tr key={e.id}>
                    <td className="muted" style={{ fontSize: 12 }}>{new Date(e.at).toLocaleString()}</td>
                    <td>{e.admin}</td>
                    <td style={{ fontWeight: 600 }}>{e.action}</td>
                    <td>{e.target}</td>
                    <td className="muted" style={{ fontSize: 13 }}>{e.detail}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel" style={{ padding: 20 }}>
        <h3 style={{ fontSize: 18, margin: "0 0 8px" }}>Site content</h3>
        <p className="muted" style={{ fontSize: 14, margin: "0 0 12px" }}>
          Inventory, products, auctions, applications, feedback, notifications and the audit log are stored on the server. Resetting returns this site content to the starting catalogue. Customer accounts are kept.
        </p>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            if (!window.confirm("Reset all site content to the starting catalogue? Customer accounts are kept.")) return;
            void run(resetAdminState(), "Site data reset to the starting catalogue.");
          }}
        >
          Reset site data
        </button>
      </div>
    </div>
  );

  /* ---------------- Content switch ---------------- */
  const renderContent = () => {
    switch (section) {
      case "overview": return renderOverview();
      case "vehicles": return renderVehicles();
      case "marketplace": return renderMarketplace();
      case "auctions": return renderAuctions();
      case "accessories": return renderAccessories();
      case "customers": return renderCustomers();
      case "feedback": return renderFeedback();
      case "notifications": return renderNotifications();
      case "reports": return renderReports();
      case "admin": return renderAdmin();
      default: return null;
    }
  };

  const editingVehicle = vehicleModal?.mode === "edit" ? vehicles.find((v) => v.id === vehicleModal.id) : undefined;

  if (loading) {
    return (
      <main className="wrap page">
        <div className="account-loading">Loading admin centre...</div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="wrap page">
        <section className="error-page" aria-labelledby="admin-load-error">
          <p className="error-code" aria-hidden>!</p>
          <h1 id="admin-load-error">Could not load the admin centre</h1>
          <p>{loadError}</p>
          <div className="error-actions">
            <button type="button" className="btn btn-accent" onClick={() => window.location.reload()}>Try again</button>
            <Link to="/" className="btn btn-ghost">Go to public site</Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <div style={{ minHeight: "100vh", position: "relative" }}>
      <style>{`
        .admin-menu-btn { display: grid; }
        .admin-sidebar { transform: translateX(-100%); }
        .admin-main { margin-left: 0; }
        @media (min-width: 1024px) {
          .admin-menu-btn { display: none !important; }
          .admin-sidebar { transform: translateX(0) !important; }
          .admin-main { margin-left: 260px !important; }
        }
      `}</style>

      {/* Sidebar collapse toggle */}
      <button
        type="button"
        onClick={() => setSidebarCollapsed((c) => !c)}
        aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        className="admin-collapse-btn"
        style={{
          position: "fixed",
          top: 16,
          left: 16,
          zIndex: 60,
          width: 36,
          height: 36,
          placeItems: "center",
          background: "var(--nav)",
          border: "1px solid var(--line)",
          borderRadius: 12,
          cursor: "pointer",
          backdropFilter: "blur(14px) saturate(1.4)",
          WebkitBackdropFilter: "blur(14px) saturate(1.4)",
        }}
      >
        <span style={{ display: "flex", flexDirection: "column", gap: 3 }}>
          <span style={{ display: "block", width: 18, height: 2, background: "var(--ink)", borderRadius: 1 }} />
          <span style={{ display: "block", width: 14, height: 2, background: "var(--ink)", borderRadius: 1 }} />
          <span style={{ display: "block", width: 18, height: 2, background: "var(--ink)", borderRadius: 1 }} />
        </span>
      </button>

      {sidebarOpen ? (
        <div
          onClick={() => setSidebarOpen(false)}
          style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.35)", zIndex: 90 }}
        />
      ) : null}

      {/* Sidebar */}
      <aside
        className="admin-sidebar liquid-glass"
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          bottom: 0,
          width: sidebarCollapsed ? 72 : 260,
          transition: "width 240ms var(--ease-out), transform 320ms var(--ease-out)",
          backdropFilter: "blur(1px) saturate(1.8)",
          WebkitBackdropFilter: "blur(1px) saturate(1.8)",
          background: "rgba(255,255,255,.2)",
          borderRight: "1px solid rgba(255,255,255,.35)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,.4), 0 8px 32px rgba(0,0,0,.1)",
          zIndex: 100,
          padding: sidebarCollapsed ? 12 : 20,
          display: "flex",
          flexDirection: "column",
          gap: 16,
          overflowY: "auto",
        }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {!sidebarCollapsed ? <span style={{ fontWeight: 800, fontSize: 15, letterSpacing: ".02em" }}>AYYAN ADMIN</span> : null}
          <button
            type="button"
            onClick={() => {
              setSidebarCollapsed((c) => !c);
              setSidebarOpen(false);
            }}
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            style={{ background: "transparent", border: "none", cursor: "pointer", padding: 4 }}
          >
            <X size={20} aria-hidden />
          </button>
        </div>

        <nav style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {NAV_SECTIONS.map((s) => {
            const Icon = s.icon;
            const active = section === s.key;
            return (
              <button
                key={s.key}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => {
                  setSection(s.key);
                  setSidebarOpen(false);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "10px 12px",
                  fontWeight: active ? 700 : 500,
                  fontSize: 14,
                  borderRadius: 8,
                  border: "none",
                  background: active ? "var(--paper2)" : "transparent",
                  color: active ? "var(--accent)" : "var(--ink)",
                  cursor: "pointer",
                  textAlign: "left",
                  transition: "background 140ms var(--ease-out)",
                  width: "100%",
                }}
              >
                <Icon size={18} aria-hidden />
                {!sidebarCollapsed ? s.label : null}
                {active && !sidebarCollapsed ? <ChevronRight size={14} style={{ marginLeft: "auto" }} /> : null}
              </button>
            );
          })}
        </nav>

        <div style={{ marginTop: "auto", paddingTop: 16, borderTop: "1px solid var(--line)" }}>
          {user ? <p className="muted" style={{ fontSize: 12, margin: "0 0 10px" }}>Signed in as {user.name}</p> : null}
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Link
              to="/"
              onClick={() => setSidebarOpen(false)}
              className="btn btn-ghost"
              style={{
                padding: sidebarCollapsed ? "8px 0" : "8px 12px",
                fontSize: 13,
                minHeight: 38,
                justifyContent: sidebarCollapsed ? "center" : "flex-start",
                textDecoration: "none",
              }}
              title="View public site"
            >
              <ExternalLink size={15} aria-hidden /> {!sidebarCollapsed ? "View public site" : null}
            </Link>
            <button
              type="button"
              className="btn btn-ghost"
              style={{
                padding: sidebarCollapsed ? "8px 0" : "8px 12px",
                fontSize: 13,
                minHeight: 38,
                justifyContent: sidebarCollapsed ? "center" : "flex-start",
              }}
              onClick={() => { void signOut(); }}
              title="Sign out"
            >
              <LogOut size={15} aria-hidden /> {!sidebarCollapsed ? "Sign out" : null}
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="admin-main" style={{ padding: "96px 20px 120px", maxWidth: "100%", marginLeft: sidebarCollapsed ? 80 : 260, transition: "margin-left 240ms var(--ease-out)" }}>
        <div style={{ maxWidth: 1240, margin: "0 auto" }}>
          <div style={{ marginBottom: 24 }}>
            <h1 style={{ fontSize: "clamp(30px,4vw,44px)", margin: "0 0 6px" }}>Admin Centre</h1>
            <p className="muted" style={{ maxWidth: 660, margin: 0 }}>
              Manage inventory, sellers, auctions, accessories, customers, feedback and notifications.
              Changes are saved on the server and show on the public site.
            </p>
          </div>
          {renderContent()}
        </div>
      </main>

      {/* Vehicle modal */}
      {vehicleModal ? (
        <Modal
          title={vehicleModal.mode === "edit" ? "Edit vehicle" : "Add vehicle"}
          onClose={() => setVehicleModal(null)}
          width={760}
        >
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 16 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setVehicleStep(n)}
                className={vehicleStep === n ? "chip chip-accent" : "chip"}
                style={{ cursor: "pointer", font: "inherit" }}
              >
                {["1 Identity", "2 Specs", "3 Pricing", "4 Media", "5 Publish"][n - 1]}
              </button>
            ))}
          </div>

          {vehicleError ? (
            <p role="alert" style={{ color: "var(--accent)", fontSize: 14, fontWeight: 600 }}>
              {vehicleError}
            </p>
          ) : null}

          {vehicleStep === 1 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
              <Field label="Make">
                <input className="field" value={vehicleForm.make} onChange={(e) => setVehicleForm({ ...vehicleForm, make: e.target.value })} />
              </Field>
              <Field label="Model">
                <input className="field" value={vehicleForm.model} onChange={(e) => setVehicleForm({ ...vehicleForm, model: e.target.value })} />
              </Field>
              <Field label="Year">
                <input className="field num" type="number" value={vehicleForm.year} onChange={(e) => setVehicleForm({ ...vehicleForm, year: e.target.value })} />
              </Field>
              <Field label="Trim">
                <input className="field" value={vehicleForm.trim} onChange={(e) => setVehicleForm({ ...vehicleForm, trim: e.target.value })} />
              </Field>
              <Field label="VIN / chassis reference">
                <input className="field" value={vehicleForm.vin} onChange={(e) => setVehicleForm({ ...vehicleForm, vin: e.target.value })} />
              </Field>
            </div>
          ) : null}

          {vehicleStep === 2 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
              <Field label="Body type">
                <input className="field" value={vehicleForm.type} onChange={(e) => setVehicleForm({ ...vehicleForm, type: e.target.value })} />
              </Field>
              <Field label="Fuel">
                <input className="field" value={vehicleForm.fuel} onChange={(e) => setVehicleForm({ ...vehicleForm, fuel: e.target.value })} />
              </Field>
              <Field label="Transmission">
                <input className="field" value={vehicleForm.gear} onChange={(e) => setVehicleForm({ ...vehicleForm, gear: e.target.value })} />
              </Field>
              <Field label="Engine capacity">
                <input className="field" value={vehicleForm.engine} onChange={(e) => setVehicleForm({ ...vehicleForm, engine: e.target.value })} />
              </Field>
              <Field label="Mileage (km)">
                <input className="field num" type="number" value={vehicleForm.km} onChange={(e) => setVehicleForm({ ...vehicleForm, km: e.target.value })} />
              </Field>
              <Field label="Drivetrain">
                <input className="field" value={vehicleForm.drive} onChange={(e) => setVehicleForm({ ...vehicleForm, drive: e.target.value })} />
              </Field>
              <Field label="Colour">
                <input className="field" value={vehicleForm.color} onChange={(e) => setVehicleForm({ ...vehicleForm, color: e.target.value })} />
              </Field>
            </div>
          ) : null}

          {vehicleStep === 3 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
              <Field label="Selling price (USD)">
                <input className="field num" type="number" value={vehicleForm.price} onChange={(e) => setVehicleForm({ ...vehicleForm, price: e.target.value })} />
              </Field>
              <Field label="Old price (optional)">
                <input className="field num" type="number" value={vehicleForm.oldPrice} onChange={(e) => setVehicleForm({ ...vehicleForm, oldPrice: e.target.value })} />
              </Field>
            </div>
          ) : null}

          {vehicleStep === 4 ? (
            <>
              <Field label="Main photo">
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const f = (e.target.files || [])[0];
                      if (!f || !f.type.startsWith("image/")) return;
                      const reader = new FileReader();
                      reader.onload = (ev) => setVehicleForm((prev) => ({ ...prev, mainPhoto: String(ev.target?.result || "") }));
                      reader.readAsDataURL(f);
                    }}
                    style={{ flex: 1, marginRight: 8 }}
                  />
                </div>
                <input
                  className="field"
                  value={vehicleForm.mainPhoto}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, mainPhoto: e.target.value })}
                  placeholder="/images/cars/raptor-1.jpg (main/cover)"
                />
              </Field>
              <Field label="Sub-pictures">
                <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      const newPhotos = files
                        .filter((f) => f.type.startsWith("image/"))
                        .map((f) => {
                          return new Promise((resolve) => {
                            const reader = new FileReader();
                            reader.onload = (e) => resolve(e.target?.result || "");
                            reader.readAsDataURL(f);
                          });
                        });
                      Promise.all(newPhotos).then((urls) => {
                        const current = vehicleForm.photos || "";
                        const allPhotos = [...new Set([...current.split("\n").filter(Boolean), ...urls.filter(Boolean)])];
                        setVehicleForm({ ...vehicleForm, photos: allPhotos.join("\n") });
                      });
                    }}
                    style={{ flex: 1, marginRight: 8 }}
                  />
                </div>
                <textarea
                  className="field"
                  rows={4}
                  value={vehicleForm.photos}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, photos: e.target.value })}
                  placeholder="/images/cars/raptor-2.jpg (one per line)"
                />
              </Field>
              <Field label="Description">
                <textarea
                  className="field"
                  rows={4}
                  value={vehicleForm.desc}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, desc: e.target.value })}
                />
              </Field>
            </>
          ) : null}

          {vehicleStep === 5 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
              <Field label="Availability">
                <select
                  className="field"
                  value={vehicleForm.availability}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, availability: e.target.value as Availability })}
                >
                  <option value="available">Available</option>
                  <option value="reserved">Reserved</option>
                  <option value="sold">Sold</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </Field>
              <Field label="Publication">
                <select
                  className="field"
                  value={vehicleForm.publication}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, publication: e.target.value as Publication })}
                >
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                  <option value="archived">Archived</option>
                </select>
              </Field>
              <Field label="Featured">
                <label className="check">
                  <input
                    type="checkbox"
                    checked={vehicleForm.featured}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, featured: e.target.checked })}
                  />
                  Feature this vehicle
                </label>
              </Field>
              {editingVehicle ? (
                <div>
                  <p className="flabel">Price history</p>
                  <p className="muted" style={{ fontSize: 13, margin: 0 }}>
                    {editingVehicle.priceHistory
                      .slice(-3)
                      .map((h) => fmtPrice(h.price) + " (" + new Date(h.date).toLocaleDateString() + ")")
                      .join(" · ")}
                  </p>
                </div>
              ) : null}
            </div>
          ) : null}

          <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 18, flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-ghost"
              disabled={vehicleStep === 1}
              onClick={() => setVehicleStep((s) => Math.max(1, s - 1))}
            >
              Back
            </button>
            <div style={{ display: "flex", gap: 8 }}>
              {vehicleStep < 5 ? (
                <button
                  type="button"
                  className="btn btn-accent"
                  onClick={() => setVehicleStep((s) => Math.min(5, s + 1))}
                >
                  Next
                </button>
              ) : (
                <button type="button" className="btn btn-accent" onClick={submitVehicle}>
                  {vehicleForm.publication === "published" ? "Save and publish" : "Save"}
                </button>
              )}
            </div>
          </div>
        </Modal>
      ) : null}

      {/* Product modal */}
      {productModal ? (
        <Modal
          title={productModal.mode === "edit" ? "Edit product" : "Add product"}
          onClose={() => setProductModal(null)}
          width={760}
        >
          {productError ? (
            <p role="alert" style={{ color: "var(--accent)", fontSize: 14, fontWeight: 600 }}>
              {productError}
            </p>
          ) : null}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
            <Field label="Product name">
              <input className="field" value={productForm.name} onChange={(e) => setProductForm({ ...productForm, name: e.target.value })} />
            </Field>
            <Field label="SKU">
              <input className="field" value={productForm.sku} onChange={(e) => setProductForm({ ...productForm, sku: e.target.value })} />
            </Field>
            <Field label="Category">
              <input className="field" value={productForm.category} onChange={(e) => setProductForm({ ...productForm, category: e.target.value })} />
            </Field>
            <Field label="Brand">
              <input className="field" value={productForm.brand} onChange={(e) => setProductForm({ ...productForm, brand: e.target.value })} />
            </Field>
            <Field label="Price (USD)">
              <input className="field num" type="number" value={productForm.price} onChange={(e) => setProductForm({ ...productForm, price: e.target.value })} />
            </Field>
            <Field label="Stock quantity">
              <input className="field num" type="number" value={productForm.stock} onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })} />
            </Field>
            <Field label="Low-stock threshold">
              <input className="field num" type="number" value={productForm.lowStockThreshold} onChange={(e) => setProductForm({ ...productForm, lowStockThreshold: e.target.value })} />
            </Field>
            <Field label="Publication">
              <select
                className="field"
                value={productForm.publication}
                onChange={(e) => setProductForm({ ...productForm, publication: e.target.value as ProductPublication })}
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </Field>
            <Field label="Variants">
              <input className="field" value={productForm.variants} onChange={(e) => setProductForm({ ...productForm, variants: e.target.value })} />
            </Field>
            <Field label="Vehicle compatibility">
              <input className="field" value={productForm.compatibility} onChange={(e) => setProductForm({ ...productForm, compatibility: e.target.value })} />
            </Field>
            <Field label="Weight">
              <input className="field" value={productForm.weight} onChange={(e) => setProductForm({ ...productForm, weight: e.target.value })} />
            </Field>
            <Field label="Dimensions">
              <input className="field" value={productForm.dimensions} onChange={(e) => setProductForm({ ...productForm, dimensions: e.target.value })} />
            </Field>
          </div>
          <Field label="Main picture">
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = (e.target.files || [])[0];
                  if (!f || !f.type.startsWith("image/")) return;
                  const reader = new FileReader();
                  reader.onload = (ev) => setProductForm((prev) => ({ ...prev, mainImage: String(ev.target?.result || "") }));
                  reader.readAsDataURL(f);
                }}
                style={{ flex: 1, marginRight: 8 }}
              />
            </div>
            <input className="field" value={productForm.mainImage} onChange={(e) => setProductForm({ ...productForm, mainImage: e.target.value })} placeholder="/images/cars/raptor-1.jpg (main/cover)" />
          </Field>
          <Field label="Sub-pictures">
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  const newImages = files
                    .filter((f) => f.type.startsWith("image/"))
                    .map((f) => new Promise<string>((resolve) => {
                      const reader = new FileReader();
                      reader.onload = (e) => resolve(String(e.target?.result || ""));
                      reader.readAsDataURL(f);
                    }));
                  Promise.all(newImages).then((urls) => {
                    const current = productForm.images || "";
                    const allImages = [...new Set([...current.split("\n").filter(Boolean), ...urls.filter(Boolean)])];
                    setProductForm({ ...productForm, images: allImages.join("\n") });
                  });
                }}
                style={{ flex: 1, marginRight: 8 }}
              />
            </div>
            <textarea className="field" rows={3} value={productForm.images} onChange={(e) => setProductForm({ ...productForm, images: e.target.value })} placeholder="/images/cars/raptor-2.jpg (one per line)" />
          </Field>
          <Field label="Description">
            <textarea className="field" rows={3} value={productForm.description} onChange={(e) => setProductForm({ ...productForm, description: e.target.value })} />
          </Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setProductModal(null)}>Cancel</button>
            <button type="button" className="btn btn-accent" onClick={submitProduct}>
              {productForm.publication === "published" ? "Save and publish" : "Save"}
            </button>
          </div>
        </Modal>
      ) : null}

      {/* Stock modal */}
      {stockModal ? (
        <Modal title={"Adjust stock · " + stockModal.name} onClose={() => setStockModal(null)} width={460}>
          <Field label="New stock quantity">
            <input className="field num" type="number" value={stockQty} onChange={(e) => setStockQty(e.target.value)} />
          </Field>
          <Field label="Reason (required)">
            <input
              className="field"
              value={stockReason}
              onChange={(e) => setStockReason(e.target.value)}
              placeholder="Stock received, damaged goods, stock count..."
            />
          </Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setStockModal(null)}>Cancel</button>
            <button type="button" className="btn btn-accent" onClick={submitStock}>Save adjustment</button>
          </div>
        </Modal>
      ) : null}

      {/* Auction modal */}
      {auctionModal ? (
        <Modal title="New auction" onClose={() => setAuctionModal(false)} width={720}>
          {auctionError ? (
            <p role="alert" style={{ color: "var(--accent)", fontSize: 14, fontWeight: 600 }}>
              {auctionError}
            </p>
          ) : null}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
            <Field label="Vehicle">
              <input className="field" value={auctionForm.car} onChange={(e) => setAuctionForm({ ...auctionForm, car: e.target.value })} />
            </Field>
            <Field label="Main picture">
            <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 8 }}>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = (e.target.files || [])[0];
                  if (!f || !f.type.startsWith("image/")) return;
                  const reader = new FileReader();
                  reader.onload = (ev) => setAuctionForm((prev) => ({ ...prev, image: String(ev.target?.result || "") }));
                  reader.readAsDataURL(f);
                }}
                style={{ flex: 1, marginRight: 8 }}
              />
            </div>
            <input className="field" value={auctionForm.image} onChange={(e) => setAuctionForm({ ...auctionForm, image: e.target.value })} placeholder="/images/cars/raptor-1.jpg (main/cover)" />
          </Field>
            <Field label="Starting price (USD)">
              <input className="field num" type="number" value={auctionForm.startingPrice} onChange={(e) => setAuctionForm({ ...auctionForm, startingPrice: e.target.value })} />
            </Field>
            <Field label="Reserve price (optional)">
              <input className="field num" type="number" value={auctionForm.reservePrice} onChange={(e) => setAuctionForm({ ...auctionForm, reservePrice: e.target.value })} />
            </Field>
            <Field label="Bid increment (USD)">
              <input className="field num" type="number" value={auctionForm.increment} onChange={(e) => setAuctionForm({ ...auctionForm, increment: e.target.value })} />
            </Field>
            <Field label="Opening time">
              <input className="field" type="datetime-local" value={auctionForm.opensAt} onChange={(e) => setAuctionForm({ ...auctionForm, opensAt: e.target.value })} />
            </Field>
            <Field label="Closing time">
              <input className="field" type="datetime-local" value={auctionForm.closesAt} onChange={(e) => setAuctionForm({ ...auctionForm, closesAt: e.target.value })} />
            </Field>
            <Field label="Initial status">
              <select
                className="field"
                value={auctionForm.lifecycle}
                onChange={(e) => setAuctionForm({ ...auctionForm, lifecycle: e.target.value as AuctionLifecycle })}
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="live">Live</option>
              </select>
            </Field>
          </div>
          <Field label="Description">
            <textarea className="field" rows={3} value={auctionForm.description} onChange={(e) => setAuctionForm({ ...auctionForm, description: e.target.value })} />
          </Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setAuctionModal(false)}>Cancel</button>
            <button type="button" className="btn btn-accent" onClick={submitAuction}>Create auction</button>
          </div>
        </Modal>
      ) : null}

      {/* Feedback reply modal */}
      {feedbackReply ? (
        <Modal title={"Reply to " + feedbackReply.customer} onClose={() => setFeedbackReply(null)} width={520}>
          <p className="muted" style={{ fontSize: 14, marginTop: 0 }}>
            <strong>{feedbackReply.subject}</strong>
            <br />
            {feedbackReply.message}
          </p>
          <Field label="Your reply">
            <textarea className="field" rows={4} value={replyText} onChange={(e) => setReplyText(e.target.value)} />
          </Field>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={() => setFeedbackReply(null)}>Cancel</button>
            <button
              type="button"
              className="btn btn-accent"
              onClick={async () => {
                if (!replyText.trim()) {
                  showToast("Write a reply first.");
                  return;
                }
                const ok = await run(respondFeedback(feedbackReply.id, replyText.trim()), "Reply saved.");
                if (ok) setFeedbackReply(null);
              }}
            >
              Send reply
            </button>
          </div>
        </Modal>
      ) : null}

      {/* Application detail modal */}
      {appDetail ? (
        <Modal title={appDetail.applicant} onClose={() => setAppDetail(null)} width={520}>
          <p className="muted" style={{ fontSize: 14, marginTop: 0 }}>
            {appDetail.kind === "seller" ? "Seller application" : "Auction application"}
          </p>
          <div className="panel" style={{ padding: 14, background: "var(--paper)" }}>
            <p style={{ margin: "0 0 6px", fontSize: 14 }}><strong>Email:</strong> {appDetail.email}</p>
            <p style={{ margin: "0 0 6px", fontSize: 14 }}><strong>Phone:</strong> {appDetail.phone}</p>
            <p style={{ margin: "0 0 6px", fontSize: 14 }}><strong>Detail:</strong> {appDetail.detail}</p>
            <p style={{ margin: "0 0 6px", fontSize: 14 }}><strong>Status:</strong> {appDetail.status}</p>
            <p style={{ margin: "0 0 6px", fontSize: 14 }}><strong>Submitted:</strong> {new Date(appDetail.createdAt).toLocaleString()}</p>
            {appDetail.kind === "auction" ? (
              <p style={{ margin: 0, fontSize: 14 }}><strong>Payment:</strong> {appDetail.paymentStatus ?? "pending"}</p>
            ) : null}
          </div>
          {appDetail.notes.length ? (
            <div style={{ marginTop: 14 }}>
              <p className="flabel">Review notes</p>
              {appDetail.notes.map((n, i) => (
                <p key={i} className="muted" style={{ fontSize: 13, margin: "0 0 4px" }}>
                  {new Date(n.at).toLocaleString()} · {n.by}: {n.text}
                </p>
              ))}
            </div>
          ) : null}
        </Modal>
      ) : null}
    </div>
  );
}

/* Exposed for quick debugging in development only. */
export function adminSnapshot() {
  return getAdminState();
}
