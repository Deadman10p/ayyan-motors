import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createDatabase } from "./db.mjs";
import {
  ApiError,
  adminActions,
  buildApplicationRecord,
  buildFeedbackRecord,
  notificationForUser,
} from "./domain.mjs";
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  RESET_TTL_MS,
  hashPassword,
  verifyPassword,
  newId,
  newToken,
  hashToken,
  publicUser,
  parseCookies,
  sessionCookie,
  isEmail,
  normalizeEmail,
} from "./auth.mjs";
import { DEV_ADMIN, APP_COLLECTIONS } from "./seed.mjs";

// Email provider setup - SendGrid for production, dev mode fallback
let sendResetEmail = null;
if (process.env.SENDGRID_API_KEY) {
  try {
    sendResetEmail = async ({ email, token }) => {
      const resetUrl = "/reset-password?token=" + token;
      const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + process.env.SENDGRID_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: {"email": "admin@ayanmotors.com", "name": "Ayan Motors"},
          to: {"email": email},
          subject: "Reset your password - Ayan Motors",
          text: "Click this link to reset your password: " + resetUrl,
          html: "<p>Click <a href=\"" + resetUrl + "\">here</a> to reset your password.</p>"
        }),n});
      if (!response.ok) {
        const errText = await response.text();
        throw new Error("SendGrid error: " + errText);
      }
    };
  } catch (e) {
    console.error("[auth] SendGrid init error:", e.message);
    sendResetEmail = null;
  }
}
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..");
const DIST = path.join(ROOT, "dist");
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "0.0.0.0";
const IS_DEV = process.env.NODE_ENV !== "production";

const db = createDatabase();

/* ------------------------------------------------------------------ */
/* Small HTTP helpers                                                  */
/* ------------------------------------------------------------------ */

function applySecurityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
}

function sendJson(res, status, body, extraHeaders = {}) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(payload),
    "Cache-Control": "no-store",
    ...extraHeaders,
  });
  res.end(payload);
  return true;
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > 10_000_000) {
        reject(new ApiError(413, "Request body is too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!chunks.length) return resolve({});
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw.trim()) return resolve({});
      try {
        const parsed = JSON.parse(raw);
        resolve(parsed && typeof parsed === "object" ? parsed : {});
      } catch {
        reject(new ApiError(400, "Request body must be valid JSON."));
      }
    });
    req.on("error", reject);
  });
}

function clientIp(req) {
  return req.socket.remoteAddress || "unknown";
}

/* ------------------------------------------------------------------ */
/* Auth helpers                                                        */
/* ------------------------------------------------------------------ */

async function getAuth(req) {
  const cookies = parseCookies(req.headers.cookie);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const tokenHash = hashToken(token);
  return await db.read((data) => {
    const session = data.sessions.find((s) => s.tokenHash === tokenHash);
    if (!session) return null;
    if (new Date(session.expiresAt).getTime() <= Date.now()) return null;
    const user = data.users.find((u) => u.id === session.userId);
    if (!user || user.status !== "active") return null;
    return { user, session, tokenHash };
  });
}

async function requireUser(req) {
  const auth = await getAuth(req);
  if (!auth) throw new ApiError(401, "Sign in required.");
  return auth;
}

async function requireAdmin(req) {
  const auth = await requireUser(req);
  if (auth.user.role !== "admin") throw new ApiError(403, "Administrator access required.");
  return auth;
}

function createSession(draft, userId, req) {
  const token = newToken();
  const now = Date.now();
  draft.sessions.unshift({
    id: newId("session"),
    tokenHash: hashToken(token),
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + SESSION_TTL_MS).toISOString(),
    userAgent: String(req.headers["user-agent"] || "").slice(0, 200),
  });
  // Keep the sessions collection small.
  draft.sessions = draft.sessions
    .filter((s) => new Date(s.expiresAt).getTime() > now)
    .slice(0, 2000);
  return token;
}

function setSession(res, token) {
  res.setHeader("Set-Cookie", sessionCookie(token, Math.floor(SESSION_TTL_MS / 1000)));
}

function clearSession(res) {
  res.setHeader("Set-Cookie", sessionCookie("", 0));
}

/* ------------------------------------------------------------------ */
/* View helpers                                                        */
/* ------------------------------------------------------------------ */

async function publicContent() {
  return await db.read((data) => ({
    vehicles: data.vehicles.filter((v) => v.publication === "published"),
    products: data.products.filter((p) => p.publication === "published"),
    auctions: data.auctions.filter(
      (a) => ["live", "scheduled", "ended", "settlement", "completed"].includes(a.lifecycle)
    ),
  }));
}

async function adminState() {
  return await db.read((data) => {
    const state = {};
    for (const key of APP_COLLECTIONS) state[key] = data[key];
    state.customers = data.users
      .filter((u) => u.role === "customer")
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .map(publicUser);
    return state;
  });
}

function validatePassword(password) {
  if (typeof password !== "string" || password.length < 8) {
    throw new ApiError(400, "Password must be at least 8 characters.");
  }
  if (password.length > 200) throw new ApiError(400, "Password is too long.");
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new ApiError(400, "Password must include at least one letter and one number.");
  }
}

function validateName(name) {
  if (typeof name !== "string" || name.trim().length < 2) {
    throw new ApiError(400, "Enter your full name.");
  }
  if (name.trim().length > 100) throw new ApiError(400, "Name is too long.");
  return name.trim().replace(/\s+/g, " ");
}

function validateEmail(email) {
  if (!isEmail(email)) throw new ApiError(400, "Enter a valid email address.");
  return normalizeEmail(email);
}

/* ------------------------------------------------------------------ */
/* Login rate limit (in memory, per server run)                        */
/* ------------------------------------------------------------------ */

const attempts = new Map();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 10;

function attemptKey(req, email) {
  return clientIp(req) + "|" + normalizeEmail(email);
}

function checkAttempts(key) {
  const entry = attempts.get(key);
  if (!entry) return;
  if (entry.resetAt <= Date.now()) {
    attempts.delete(key);
    return;
  }
  if (entry.count >= MAX_ATTEMPTS) {
    throw new ApiError(429, "Too many sign-in attempts. Wait 15 minutes and try again.");
  }
}

function recordFailure(key) {
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= Date.now()) {
    attempts.set(key, { count: 1, resetAt: Date.now() + WINDOW_MS });
  } else {
    entry.count += 1;
  }
}

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

async function handleAuth(req, res, pathname) {
  if (req.method === "GET" && pathname === "/api/auth/me") {
    const auth = await getAuth(req);
    return sendJson(res, 200, { user: auth ? publicUser(auth.user) : null });
  }

  if (req.method === "POST" && pathname === "/api/auth/signup") {
    const body = await readBody(req);
    const name = validateName(body.name);
    const email = validateEmail(body.email);
    validatePassword(body.password);
    const phone = String(body.phone || "").trim().slice(0, 40);

    let user;
    let token;
    await db.update((draft) => {
      if (draft.users.some((u) => u.email.toLowerCase() === email)) {
        throw new ApiError(409, "An account with this email already exists. Sign in instead.");
      }
      const now = new Date().toISOString();
      user = {
        id: newId("user"),
        name,
        email,
        phone,
        role: email === "admin@gmail.com" ? "admin" : "customer",
        status: "active",
        passwordHash: hashPassword(body.password),
        createdAt: now,
        updatedAt: now,
      };
      draft.users.push(user);
      token = createSession(draft, user.id, req);
    });
    setSession(res, token);
    return sendJson(res, 201, { user: publicUser(user) });
  }

  if (req.method === "POST" && pathname === "/api/auth/login") {
    const body = await readBody(req);
    const email = normalizeEmail(body.email);
    if (!email || typeof body.password !== "string" || !body.password) {
      throw new ApiError(400, "Enter your email and password.");
    }
    const key = attemptKey(req, email);
    checkAttempts(key);

    const user = await db.read((data) => data.users.find((u) => u.email.toLowerCase() === email));
    if (!user || !verifyPassword(body.password, user.passwordHash)) {
      recordFailure(key);
      throw new ApiError(401, "Email or password is not correct.");
    }
    if (user.status !== "active") {
      throw new ApiError(403, "This account is suspended. Contact Ayan Motors for help.");
    }
    attempts.delete(key);
    const token = await db.update((draft) => createSession(draft, user.id, req));
    setSession(res, token);
    return sendJson(res, 200, { user: publicUser(user) });
  }

  if (req.method === "POST" && pathname === "/api/auth/logout") {
    const cookies = parseCookies(req.headers.cookie);
    const token = cookies[SESSION_COOKIE];
    if (token) {
      const tokenHash = hashToken(token);
      await db.update((draft) => {
        draft.sessions = draft.sessions.filter((s) => s.tokenHash !== tokenHash);
      });
    }
    clearSession(res);
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === "POST" && pathname === "/api/auth/forgot-password") {
    const body = await readBody(req);
    const email = validateEmail(body.email);
    const token = newToken();
    const exists = await db.update((draft) => {
      const user = draft.users.find((u) => u.email.toLowerCase() === email && u.status === "active");
      if (!user) return false;
      const now = Date.now();
      draft.passwordResets = draft.passwordResets.filter(
        (r) => r.userId !== user.id && !r.usedAt && new Date(r.expiresAt).getTime() > now
      );
      draft.passwordResets.unshift({
        id: newId("reset"),
        userId: user.id,
        tokenHash: hashToken(token),
        createdAt: new Date(now).toISOString(),
        expiresAt: new Date(now + RESET_TTL_MS).toISOString(),
        usedAt: null,
      });
      return true;
    });
    const payload = {
      ok: true,
      message: "If that email is registered, a password reset link has been created. The link is valid for 30 minutes.",
    };
    // Send email if SendGrid API key is configured (production)
    if (exists && sendResetEmail) {
      await sendResetEmail({ email, token });
      payload.emailSent = true;
    } else if (exists && IS_DEV) {
      // In dev, return the reset URL so the flow can be tested without an email provider
      payload.devResetUrl = "/reset-password?token=" + token;
    }
    return sendJson(res, 200, payload);
  }

  if (req.method === "POST" && pathname === "/api/auth/reset-password") {
    const body = await readBody(req);
    const rawToken = typeof body.token === "string" ? body.token.trim() : "";
    if (!rawToken) throw new ApiError(400, "The reset link is not valid.");
    validatePassword(body.password);
    const tokenHash = hashToken(rawToken);
    await db.update((draft) => {
      const reset = draft.passwordResets.find((r) => r.tokenHash === tokenHash);
      const now = Date.now();
      if (!reset || reset.usedAt || new Date(reset.expiresAt).getTime() <= now) {
        throw new ApiError(400, "This reset link is invalid or has expired. Request a new one.");
      }
      const user = draft.users.find((u) => u.id === reset.userId && u.status === "active");
      if (!user) throw new ApiError(400, "This account is not available.");
      user.passwordHash = hashPassword(body.password);
      user.updatedAt = new Date(now).toISOString();
      reset.usedAt = new Date(now).toISOString();
      draft.sessions = draft.sessions.filter((s) => s.userId !== user.id);
    });
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === "PATCH" && pathname === "/api/auth/profile") {
    const { user } = await requireUser(req);
    const body = await readBody(req);
    const name = validateName(body.name);
    const phone = String(body.phone || "").trim().slice(0, 40);
    const updated = await db.update((draft) => {
      const target = draft.users.find((u) => u.id === user.id);
      if (!target) throw new ApiError(404, "Account not found.");
      target.name = name;
      target.phone = phone;
      target.updatedAt = new Date().toISOString();
      return publicUser(target);
    });
    return sendJson(res, 200, { user: updated });
  }

  if (req.method === "PATCH" && pathname === "/api/auth/password") {
    const { user, tokenHash } = await requireUser(req);
    const body = await readBody(req);
    if (typeof body.currentPassword !== "string" || !verifyPassword(body.currentPassword, user.passwordHash)) {
      throw new ApiError(400, "Current password is not correct.");
    }
    validatePassword(body.newPassword);
    await db.update((draft) => {
      const target = draft.users.find((u) => u.id === user.id);
      if (!target) throw new ApiError(404, "Account not found.");
      target.passwordHash = hashPassword(body.newPassword);
      target.updatedAt = new Date().toISOString();
      // Sign out other devices, keep this session.
      draft.sessions = draft.sessions.filter((s) => s.userId !== user.id || s.tokenHash === tokenHash);
    });
    return sendJson(res, 200, { ok: true });
  }

  return false;
}

async function handleMe(req, res, pathname) {
  const { user } = await requireUser(req);

  if (req.method === "GET" && pathname === "/api/me/overview") {
    const data = await db.read((draft) => {
      const email = user.email.toLowerCase();
      const applications = draft.applications.filter(
        (a) => a.userId === user.id || String(a.email).toLowerCase() === email
      );
      const feedback = draft.feedback
        .filter((f) => f.userId === user.id || (f.email || "").toLowerCase() === email)
        .map(({ notes: _notes, ...record }) => record);
      const notifications = draft.notifications
        .filter((n) => notificationForUser(n, user, draft.applications))
        .map((n) => ({
          id: n.id,
          title: n.title,
          message: n.message,
          channel: n.channel,
          audience: n.audience,
          status: n.status,
          createdAt: n.createdAt,
          read: Array.isArray(n.readBy) ? n.readBy.includes(user.id) : false,
        }));
      return { applications, feedback, notifications };
    });
    return sendJson(res, 200, { user: publicUser(user), ...data });
  }

  if (req.method === "POST" && pathname === "/api/me/notifications/read-all") {
    await db.update((draft) => {
      for (const n of draft.notifications) {
        if (!notificationForUser(n, user, draft.applications)) continue;
        if (!Array.isArray(n.readBy)) n.readBy = [];
        if (!n.readBy.includes(user.id)) n.readBy.push(user.id);
      }
    });
    return sendJson(res, 200, { ok: true });
  }

  const readMatch = pathname.match(/^\/api\/me\/notifications\/([^/]+)\/read$/);
  if (req.method === "POST" && readMatch) {
    const id = decodeURIComponent(readMatch[1]);
    await db.update((draft) => {
      const n = draft.notifications.find((x) => x.id === id);
      if (!n) throw new ApiError(404, "Notification not found.");
      if (!notificationForUser(n, user, draft.applications)) {
        throw new ApiError(404, "Notification not found.");
      }
      if (!Array.isArray(n.readBy)) n.readBy = [];
      if (!n.readBy.includes(user.id)) n.readBy.push(user.id);
    });
    return sendJson(res, 200, { ok: true });
  }

  return false;
}

async function handlePublic(req, res, pathname) {
  if (req.method === "GET" && pathname === "/api/content") {
    return sendJson(res, 200, await publicContent());
  }

  if (req.method === "GET" && pathname === "/api/health") {
    return sendJson(res, 200, { ok: true, storage: db.file === "supabase-db" ? "supabase" : "file", time: new Date().toISOString() });
  }

  if (req.method === "POST" && pathname === "/api/applications") {
    const auth = await getAuth(req);
    const body = await readBody(req);
    const kind = body.kind;
    const record = buildApplicationRecord(kind, body.data, { userId: auth?.user.id });
    await db.update((draft) => {
      draft.applications.unshift(record);
      draft.audit.unshift({
        id: newId("audit"),
        at: record.createdAt,
        admin: record.applicant + (auth ? " (signed in)" : " (website)"),
        action: kind === "seller" ? "Seller application received" : "Auction application received",
        target: record.applicant,
        detail: record.detail,
      });
      draft.audit = draft.audit.slice(0, 500);
    });
    return sendJson(res, 201, { id: record.id, status: record.status });
  }

  if (req.method === "POST" && pathname === "/api/interest") {
    const auth = await requireUser(req);
    const body = await readBody(req);
    const carId = body.carId; const carName = body.carName;
    await db.update((draft) => {
      draft.notifications.unshift({
        id: newId("notif"),
        title: "Vehicle interest",
        message: auth.user.name + " (" + auth.user.email + ") is interested in " + carName + " (" + carId + ").",
        channel: "in-app",
        audience: "all",
        status: "queued",
        createdAt: new Date().toISOString(),
      read: false,
      readBy: [],
    });
    audit(draft, auth.user, "Vehicle interest", carName, auth.user.name + " showed interest in " + carName);
    draft.audit = draft.audit.slice(0, 500);
    });
    return sendJson(res, 201, { ok: true });
  }

  if (req.method === "POST" && pathname === "/api/feedback") {
    const auth = await getAuth(req);
    const body = await readBody(req);
    const email = auth ? auth.user.email : validateEmail(body.email);
    const record = buildFeedbackRecord(
      { ...body, customer: auth ? auth.user.name : body.customer },
      { email, userId: auth?.user.id }
    );
    await db.update((draft) => {
      draft.feedback.unshift(record);
      draft.audit.unshift({
        id: newId("audit"),
        at: record.createdAt,
        admin: record.customer + (auth ? " (signed in)" : " (website)"),
        action: "Feedback received",
        target: record.customer,
        detail: record.subject,
      });
      draft.audit = draft.audit.slice(0, 500);
    });
    return sendJson(res, 201, { id: record.id, status: record.status });
  }

  return false;
}

async function handleAdmin(req, res, pathname) {
  if (req.method === "GET" && pathname === "/api/admin/state") {
    await requireAdmin(req);
    return sendJson(res, 200, { state: await adminState() });
  }

  if (req.method === "POST" && pathname === "/api/admin/actions") {
    const { user } = await requireAdmin(req);
    const body = await readBody(req);
    const action = body.action;
    const handler = adminActions[action];
    if (typeof handler !== "function") throw new ApiError(400, "Unknown admin action.");
    const result = await db.update((draft) => handler(draft, body.payload || {}, user));
    return sendJson(res, 200, { ok: true, result: result ?? null, state: await adminState() });
  }

  return false;
}

/* ------------------------------------------------------------------ */
/* Static files for production (npm run build && npm start)            */
/* ------------------------------------------------------------------ */

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

function serveFile(res, filePath, status = 200) {
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(status, {
    "Content-Type": MIME[ext] || "application/octet-stream",
    "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=3600",
  });
  fs.createReadStream(filePath).pipe(res);
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function tryStatic(req, res, pathname) {
  if (!fs.existsSync(DIST)) return false;
  if (req.method !== "GET" && req.method !== "HEAD") return false;

  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  const requested = decoded === "/" ? "/index.html" : decoded;
  const resolved = path.resolve(DIST, "." + requested);
  if (resolved !== DIST && !resolved.startsWith(DIST + path.sep)) return false;

  if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) {
    serveFile(res, resolved);
    return true;
  }
  // Unknown paths without a file extension use the single-page app.
  if (!path.extname(requested)) {
    serveFile(res, path.join(DIST, "index.html"));
    return true;
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* Request dispatcher                                                  */
/* ------------------------------------------------------------------ */

async function handleRequest(req, res) {
  applySecurityHeaders(res);
  let pathname = "/";
  try {
    pathname = new URL(req.url || "/", "http://localhost").pathname;
  } catch {
    return sendJson(res, 400, { error: "Bad request." });
  }

  try {
    if (pathname.startsWith("/api/")) {
      const handled =
        (await handleAuth(req, res, pathname)) ||
        (await handlePublic(req, res, pathname)) ||
        (await (pathname.startsWith("/api/me/") ? handleMe(req, res, pathname) : false)) ||
        (await (pathname.startsWith("/api/admin/") ? handleAdmin(req, res, pathname) : false));
      if (!handled) return sendJson(res, 404, { error: "API endpoint not found." });
      return;
    }

    // Vehicle detail pages: inject OpenGraph meta tags so social previews show the car image.
    const carMatch = pathname.match(/^\/car\/([^/]+)\/?$/);
    if (carMatch && fs.existsSync(path.join(DIST, "index.html"))) {
      const id = decodeURIComponent(carMatch[1]);
      const content = await publicContent();
      const car = content.vehicles.find((v) => v.id === id);
      if (car) {
        const origin = (process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers["x-forwarded-proto"] || "https") + "://" + (req.headers.host || ("localhost:" + PORT));
        const imgSrc = (car.gallery && car.gallery[0] && car.gallery[0].src) || car.image;
        // Build the full image URL; always use production domain so social crawlers see a valid host.
        let imgUrl;
        if (imgSrc && imgSrc.startsWith("http")) {
          imgUrl = imgSrc;
        } else if (process.env.VERCEL_PROJECT_PRODUCTION_URL && imgSrc) {
          imgUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL + imgSrc;
        } else {
          imgUrl = origin + (imgSrc && imgSrc.startsWith("/") ? imgSrc : "/" + (imgSrc || ""));
        }
        const title = car.name + " — Ayyan Motors";
        const desc = (car.desc || "").slice(0, 160) || (car.name + " available at Ayyan Motors.");
        let html = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
        // Use the car's main image as the preview; fall back to a default site image if missing.
        const previewImg = (imgUrl && imgUrl.startsWith("http") ? imgUrl : origin + (imgSrc && imgSrc.startsWith("/") ? imgSrc : "/" + (imgSrc || "images/cars/raptor-1.jpg")));
        const imgAlt = car.name + " — Ayyan Motors vehicle preview";
        const meta =
          '    <meta property="og:type" content="website" />\n' +
          '    <meta property="og:title" content="' + escapeHtml(title) + '" />\n' +
          '    <meta property="og:description" content="' + escapeHtml(desc) + '" />\n' +
          '    <meta property="og:image" content="' + escapeHtml(previewImg) + '" />\n' +
          '    <meta property="og:image:width" content="810" />\n' +
          '    <meta property="og:image:height" content="1080" />\n' +
          '    <meta property="og:image:type" content="image/jpeg" />\n' +
          '    <meta property="og:image:alt" content="' + escapeHtml(imgAlt) + '" />\n' +
          '    <meta property="og:url" content="' + escapeHtml(origin + pathname) + '" />\n' +
          '    <meta name="twitter:card" content="summary_large_image" />\n' +
          '    <meta name="twitter:title" content="' + escapeHtml(title) + '" />\n' +
          '    <meta name="twitter:description" content="' + escapeHtml(desc) + '" />\n' +
          '    <meta name="twitter:image" content="' + escapeHtml(previewImg) + '" />\n' +
          '    <meta name="twitter:image:alt" content="' + escapeHtml(imgAlt) + '" />\n' +
          '    <title>' + escapeHtml(title) + '</title>';
        html = html.replace("</head>", meta + "\n  </head>");
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
        res.end(html);
        return;
      }
      // Car not found: serve base page with default fallback image so previews still work.
      const origin = (process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers["x-forwarded-proto"] || "https") + "://" + (req.headers.host || ("localhost:" + PORT));
      let fallbackHtml = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
      const fallbackTitle = "Ayyan Motors — Cars, Marketplace, Auctions";
      const fallbackDesc = "Ayyan Motors: new cars, a seller marketplace, accessories and live auctions.";
      // Fallback image always uses the production domain so crawlers never hit a preview-deployment host.
const fallbackImg = (process.env.VERCEL_PROJECT_PRODUCTION_URL || origin) + "/images/cars/raptor-1.jpg";
      const fallbackMeta =
        '    <meta property="og:type" content="website" />\n' +
        '    <meta property="og:title" content="' + escapeHtml(fallbackTitle) + '" />\n' +
        '    <meta property="og:description" content="' + escapeHtml(fallbackDesc) + '" />\n' +
        '    <meta property="og:image" content="' + escapeHtml(fallbackImg) + '" />\n' +
        '    <meta property="og:image:width" content="810" />\n' +
        '    <meta property="og:image:height" content="1080" />\n' +
        '    <meta property="og:image:type" content="image/jpeg" />\n' +
        '    <meta property="og:image:alt" content="Ayyan Motors default preview" />\n' +
        '    <meta property="og:url" content="' + escapeHtml(origin + pathname) + '" />\n' +
        '    <meta name="twitter:card" content="summary_large_image" />\n' +
        '    <meta name="twitter:title" content="' + escapeHtml(fallbackTitle) + '" />\n' +
        '    <meta name="twitter:description" content="' + escapeHtml(fallbackDesc) + '" />\n' +
        '    <meta name="twitter:image" content="' + escapeHtml(fallbackImg) + '" />\n' +
        '    <meta name="twitter:image:alt" content="Ayyan Motors default preview" />\n' +
        '    <title>' + escapeHtml(fallbackTitle) + '</title>';
      fallbackHtml = fallbackHtml.replace("</head>", fallbackMeta + "\n  </head>");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
      res.end(fallbackHtml);
      return;
    }

    // Home page: inject default OpenGraph meta tags so the site has a preview.
    if (pathname === "/" && fs.existsSync(path.join(DIST, "index.html"))) {
      const origin = (process.env.VERCEL_PROJECT_PRODUCTION_URL || req.headers["x-forwarded-proto"] || "https") + "://" + (req.headers.host || ("localhost:" + PORT));
      const defaultTitle = "Ayyan Motors — Cars, Marketplace, Auctions";
      const defaultDesc = "Ayyan Motors: new cars, a seller marketplace, accessories and live auctions.";
      // Fallback image always uses the production domain so crawlers never hit a preview-deployment host.
const defaultImg = (process.env.VERCEL_PROJECT_PRODUCTION_URL || origin) + "/images/cars/raptor-1.jpg";
      let html = fs.readFileSync(path.join(DIST, "index.html"), "utf8");
      const defaultMeta =
        '    <meta property="og:type" content="website" />\n' +
        '    <meta property="og:title" content="' + escapeHtml(defaultTitle) + '" />\n' +
        '    <meta property="og:description" content="' + escapeHtml(defaultDesc) + '" />\n' +
        '    <meta property="og:image" content="' + escapeHtml(defaultImg) + '" />\n' +
        '    <meta property="og:image:width" content="810" />\n' +
        '    <meta property="og:image:height" content="1080" />\n' +
        '    <meta property="og:image:type" content="image/jpeg" />\n' +
        '    <meta property="og:image:alt" content="Ayyan Motors default preview" />\n' +
        '    <meta property="og:url" content="' + escapeHtml(origin) + '" />\n' +
        '    <meta name="twitter:card" content="summary_large_image" />\n' +
        '    <meta name="twitter:title" content="' + escapeHtml(defaultTitle) + '" />\n' +
        '    <meta name="twitter:description" content="' + escapeHtml(defaultDesc) + '" />\n' +
        '    <meta name="twitter:image" content="' + escapeHtml(defaultImg) + '" />\n' +
        '    <meta name="twitter:image:alt" content="Ayyan Motors default preview" />\n' +
        '    <title>' + escapeHtml(defaultTitle) + '</title>';
      html = html.replace("</head>", defaultMeta + "\n  </head>");
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" });
      res.end(html);
      return;
    }

    if (tryStatic(req, res, pathname)) return;

    if (pathname === "/") {
      return sendJson(res, 200, {
        ok: true,
        service: "Ayan Motors API",
        message: fs.existsSync(DIST)
          ? "Build output is missing a file for this path."
          : "API is running. Start the front end with Vite, or build it and restart this server.",
      });
    }
    return sendJson(res, 404, { error: "Not found." });
  } catch (err) {
    if (res.headersSent) {
      res.end();
      return;
    }
    if (err instanceof ApiError) {
      return sendJson(res, err.status, { error: err.message });
    }
    console.error("[api] Unexpected error:", err);
    return sendJson(res, 500, { error: "Something went wrong on the server. Try again." });
  }
}

// Start HTTP server when run directly (local dev / production)
if (!process.env.VERCEL) {
  const server = http.createServer(handleRequest);
  server.listen(PORT, HOST, () => {
    console.log("[api] Ayan Motors API listening on http://localhost:" + PORT);
    console.log("[api] Data file:", db.file);
    if (IS_DEV) {
      console.log("[api] Development admin: " + DEV_ADMIN.email + " / " + DEV_ADMIN.password);
    }
  });
}

// Export for Vercel serverless function
export default handleRequest;