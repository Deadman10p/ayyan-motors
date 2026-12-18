import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

/*
 * API smoke test. Starts its own server on a temporary port and data file,
 * runs the main flows, then stops and removes the temporary file.
 * Run from the project root: node scripts/smoke.mjs
 */
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.SMOKE_PORT || 8799);
const BASE = "http://127.0.0.1:" + PORT;
const DB_FILE = path.join(os.tmpdir(), "ayan-smoke-" + process.pid + ".json");
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const server = spawn(process.execPath, [path.join(ROOT, "server", "index.mjs")], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(PORT), HOST: "127.0.0.1", AYAN_DB_FILE: DB_FILE, NODE_ENV: "development" },
  stdio: ["ignore", "pipe", "pipe"],
});
let serverLog = "";
server.stdout.on("data", (d) => { serverLog += String(d); });
server.stderr.on("data", (d) => { serverLog += String(d); });

function makeClient() {
  let cookie = "";
  return {
    get cookie() { return cookie; },
    async req(pathname, { method = "GET", body } = {}) {
      const headers = {};
      if (cookie) headers.cookie = cookie;
      if (body !== undefined) headers["content-type"] = "application/json";
      const res = await fetch(BASE + pathname, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie) {
        const first = setCookie.split(";")[0];
        cookie = first.endsWith("=") ? "" : first;
      }
      const text = await res.text();
      let data = null;
      if (text) {
        try { data = JSON.parse(text); } catch { data = text; }
      }
      return { status: res.status, data };
    },
  };
}

let passed = 0;
function ok(condition, label) {
  if (!condition) throw new Error("FAILED: " + label);
  passed += 1;
  console.log("  ok - " + label);
}

async function waitForServer() {
  for (let i = 0; i < 100; i += 1) {
    if (server.exitCode !== null) throw new Error("Server stopped early:\n" + serverLog);
    try {
      const res = await fetch(BASE + "/api/health");
      if (res.ok) return;
    } catch {
      /* not ready yet */
    }
    await sleep(100);
  }
  throw new Error("Server did not start:\n" + serverLog);
}

async function run() {
  await waitForServer();

  const anon = makeClient();
  const admin = makeClient();
  const customer = makeClient();
  const email = "smoke-" + Date.now() + "@example.com";
  const supplierEmail = "supplier-" + Date.now() + "@example.com";

  console.log("Public content and access control");
  ok((await anon.req("/api/health")).status === 200, "health endpoint responds");
  const content = await anon.req("/api/content");
  ok(content.status === 200 && content.data.vehicles.length === 5, "public content has the 5 seed vehicles");
  ok(content.data.vehicles.every((v) => v.publication === "published"), "public vehicles are published only");
  ok((await anon.req("/api/admin/state")).status === 401, "admin state needs a session");
  ok((await anon.req("/api/admin/actions", { method: "POST", body: { action: "resetAdminState" } })).status === 401, "admin actions need a session");
  ok((await anon.req("/api/auth/login", { method: "POST", body: { email: "admin@ayanmotors.com", password: "wrong-password" } })).status === 401, "wrong password is rejected");

  console.log("Admin sign in");
  const adminLogin = await admin.req("/api/auth/login", { method: "POST", body: { email: "admin@ayanmotors.com", password: "Admin@1234" } });
  ok(adminLogin.status === 200 && adminLogin.data.user.role === "admin", "seeded admin can sign in");
  const stateRes = await admin.req("/api/admin/state");
  ok(stateRes.status === 200 && stateRes.data.state.vehicles.length === 5, "admin state loads");
  ok(Array.isArray(stateRes.data.state.customers), "admin state includes customers");

  console.log("Customer account");
  const signup = await customer.req("/api/auth/signup", {
    method: "POST",
    body: { name: "Smoke Tester", email, password: "SmokePass123", phone: "+256700000000" },
  });
  ok(signup.status === 201 && signup.data.user.role === "customer", "customer can create an account");
  ok((await customer.req("/api/auth/me")).data.user.email === email, "session returns the signed-in user");
  ok((await anon.req("/api/auth/signup", { method: "POST", body: { name: "Copy", email, password: "SmokePass123" } })).status === 409, "duplicate email is rejected");
  ok((await customer.req("/api/admin/state")).status === 403, "customer cannot open admin state");
  let overview = await customer.req("/api/me/overview");
  ok(overview.status === 200 && overview.data.applications.length === 0, "new customer dashboard is empty");

  console.log("Seller application flows to admin and dashboard");
  const appRes = await customer.req("/api/applications", {
    method: "POST",
    body: { kind: "seller", data: { applicant: "Smoke Tester", email, phone: "+256700000000", detail: "Car: Test Car 2020" } },
  });
  ok(appRes.status === 201 && appRes.data.id, "signed-in seller application is saved");
  let adminState = (await admin.req("/api/admin/state")).data.state;
  const app = adminState.applications.find((a) => a.id === appRes.data.id);
  ok(Boolean(app) && app.email === email && app.status === "submitted", "application appears in admin state");
  const approve = await admin.req("/api/admin/actions", {
    method: "POST",
    body: { action: "setApplicationStatus", payload: { id: app.id, status: "approved", note: "Approved in smoke test" } },
  });
  ok(approve.status === 200 && approve.data.state.applications.find((a) => a.id === app.id).status === "approved", "admin can approve the application");
  overview = await customer.req("/api/me/overview");
  ok(overview.data.applications.length === 1 && overview.data.applications[0].status === "approved", "customer dashboard shows the approved status");
  ok(overview.data.applications[0].notes.some((n) => n.text === "Approved in smoke test"), "customer dashboard shows the admin note");

  const anonApp = await anon.req("/api/applications", {
    method: "POST",
    body: { kind: "auction", data: { applicant: "Walk In", email: supplierEmail, phone: "+256711111111", detail: "Interested in: Any auction" } },
  });
  ok(anonApp.status === 201, "anonymous auction application is saved");
  overview = await customer.req("/api/me/overview");
  ok(overview.data.applications.length === 1, "other people's applications do not appear on the dashboard");

  console.log("Feedback and reply");
  const fbRes = await customer.req("/api/feedback", {
    method: "POST",
    body: { customer: "Ignored Name", email: "ignored@example.com", category: "service", subject: "Smoke feedback", message: "This is a smoke test feedback message." },
  });
  ok(fbRes.status === 201 && fbRes.data.id, "signed-in feedback is saved");
  adminState = (await admin.req("/api/admin/state")).data.state;
  const fb = adminState.feedback.find((f) => f.id === fbRes.data.id);
  ok(Boolean(fb) && fb.email === email && fb.status === "new", "feedback appears in admin state with account email");
  const reply = await admin.req("/api/admin/actions", {
    method: "POST",
    body: { action: "respondFeedback", payload: { id: fb.id, response: "Thanks from the smoke test." } },
  });
  ok(reply.status === 200 && reply.data.state.feedback.find((f) => f.id === fb.id).status === "responded", "admin reply is saved");
  overview = await customer.req("/api/me/overview");
  ok(overview.data.feedback.length === 1 && overview.data.feedback[0].response === "Thanks from the smoke test.", "customer sees the feedback reply");
  ok((await anon.req("/api/feedback", { method: "POST", body: { customer: "Anon", email: "not-an-email", category: "website", subject: "Bad", message: "Message long enough." } })).status === 400, "anonymous feedback needs a valid email");

  console.log("In-app notice");
  const notice = await admin.req("/api/admin/actions", {
    method: "POST",
    body: { action: "addNotification", payload: { title: "Smoke notice", message: "Hello from the smoke test.", channel: "in-app", audience: "all" } },
  });
  ok(notice.status === 200, "admin can queue an in-app notice");
  const noticeId = notice.data.result.id;
  overview = await customer.req("/api/me/overview");
  ok(overview.data.notifications.some((n) => n.id === noticeId && !n.read), "customer sees the unread in-app notice");
  ok((await customer.req("/api/me/notifications/" + noticeId + "/read", { method: "POST" })).status === 200, "customer can mark the notice as read");
  overview = await customer.req("/api/me/overview");
  ok(overview.data.notifications.find((n) => n.id === noticeId).read === true, "notice is read on the next load");

  console.log("Profile, forgot password and reset");
  const profile = await customer.req("/api/auth/profile", { method: "PATCH", body: { name: "Smoke Tester Two", phone: "+256711111111" } });
  ok(profile.status === 200 && profile.data.user.name === "Smoke Tester Two", "customer can update profile");
  const forgot = await anon.req("/api/auth/forgot-password", { method: "POST", body: { email } });
  ok(forgot.status === 200 && typeof forgot.data.devResetUrl === "string", "forgot password returns a development reset link");
  const token = new URLSearchParams(forgot.data.devResetUrl.split("?")[1]).get("token");
  ok(Boolean(token), "reset link contains a token");
  ok((await anon.req("/api/auth/reset-password", { method: "POST", body: { token, password: "NewSmokePass456" } })).status === 200, "password can be reset with the token");
  ok((await anon.req("/api/auth/reset-password", { method: "POST", body: { token, password: "AnotherPass789" } })).status === 400, "reset token cannot be used twice");
  ok((await makeClient().req("/api/auth/login", { method: "POST", body: { email, password: "SmokePass123" } })).status === 401, "old password no longer works");
  ok((await makeClient().req("/api/auth/login", { method: "POST", body: { email, password: "NewSmokePass456" } })).status === 200, "new password works");
  ok((await customer.req("/api/auth/me")).data.user === null, "reset signs out existing sessions");

  console.log("Vehicle and product changes reach public content");
  const vehicle = await admin.req("/api/admin/actions", {
    method: "POST",
    body: {
      action: "addVehicle",
      payload: {
        input: {
          make: "Smoke", model: "Test EV", year: 2026, type: "SUV", fuel: "Electric", gear: "Automatic",
          color: "White", price: 32000, km: 10, photos: [], desc: "Smoke test vehicle.", availability: "available",
          publication: "published", featured: false,
        },
      },
    },
  });
  ok(vehicle.status === 200 && vehicle.data.result.id, "admin can add a vehicle");
  const newId = vehicle.data.result.id;
  ok((await anon.req("/api/content")).data.vehicles.some((v) => v.id === newId), "published vehicle appears on the public site");
  const draft = await admin.req("/api/admin/actions", { method: "POST", body: { action: "setVehiclePublication", payload: { id: newId, publication: "draft" } } });
  ok(draft.status === 200 && !(await anon.req("/api/content")).data.vehicles.some((v) => v.id === newId), "draft vehicle is removed from public content");

  const product = await admin.req("/api/admin/actions", {
    method: "POST",
    body: {
      action: "addProduct",
      payload: {
        input: { name: "Smoke Mat", sku: "SMK-1", category: "Interior", brand: "Smoke", description: "Smoke test product.", images: [], price: 25, stock: 5, lowStockThreshold: 2, publication: "published" },
      },
    },
  });
  ok(product.status === 200 && product.data.result.id, "admin can add a product");
  const productId = product.data.result.id;
  const adjust = await admin.req("/api/admin/actions", { method: "POST", body: { action: "adjustStock", payload: { id: productId, qty: -2, reason: "Smoke count" } } });
  ok(adjust.status === 200, "admin can adjust stock");
  const adjusted = adjust.data.state.products.find((p) => p.id === productId);
  ok(adjusted.stock === 3 && adjust.data.state.stockMoves[0].qty === -2, "stock and ledger record the change");
  ok((await anon.req("/api/content")).data.products.some((p) => p.id === productId), "published product appears on the public site");

  console.log("Audit, sign out and reset");
  adminState = (await admin.req("/api/admin/state")).data.state;
  ok(adminState.audit.length >= 5 && adminState.audit.some((e) => e.action === "Product added" && e.admin === "Ayan Admin"), "admin actions write the audit log with the actor");
  ok((await admin.req("/api/auth/logout", { method: "POST" })).status === 200, "admin can sign out");
  ok((await admin.req("/api/admin/state")).status === 401, "admin state is blocked after sign out");
  await admin.req("/api/auth/login", { method: "POST", body: { email: "admin@ayanmotors.com", password: "Admin@1234" } });
  const reset = await admin.req("/api/admin/actions", { method: "POST", body: { action: "resetAdminState" } });
  ok(reset.status === 200 && reset.data.state.vehicles.length === 5 && reset.data.state.products.length === 0, "reset restores the starting catalogue");
  ok(reset.data.state.customers.length === 1, "reset keeps customer accounts");
}

try {
  await run();
  console.log("\nSmoke test passed: " + passed + " checks.");
  process.exitCode = 0;
} catch (err) {
  console.error("\n" + (err instanceof Error ? err.message : String(err)));
  console.error("\nServer log:\n" + serverLog);
  process.exitCode = 1;
} finally {
  if (server.exitCode === null) {
    server.kill("SIGTERM");
    await Promise.race([new Promise((resolve) => server.once("exit", resolve)), sleep(1000)]);
    if (server.exitCode === null) server.kill("SIGKILL");
  }
  for (const file of [DB_FILE, DB_FILE + ".tmp"]) {
    try { fs.unlinkSync(file); } catch { /* not there */ }
  }
}
