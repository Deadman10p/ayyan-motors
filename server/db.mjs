import { createClient } from "@supabase/supabase-js";
import { transact } from "./auction.mjs";
import { ApiError } from "./domain.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createAppSeed, createDatabaseSeed } from "./seed.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_FILE = path.join(HERE, "data", "db.json");

// Try to load .env.local for Supabase env vars
const envPath = path.join(HERE, "..", ".env.local");
try {
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, "utf8");
    for (const line of envContent.split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIndex = trimmed.indexOf("=");
      if (eqIndex === -1) continue;
      const key = trimmed.slice(0, eqIndex).trim();
      const value = trimmed.slice(eqIndex + 1).trim();
      if (!process.env[key]) process.env[key] = value;
    }
  }
} catch {
  /* ignore */
}

// Use Supabase when AYAN_DB_FILE is NOT set and Supabase env vars are present
const secret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
const USE_SUPABASE =
  !process.env.AYAN_DB_FILE &&
  process.env.VITE_SUPABASE_URL &&
  (secret || process.env.VITE_SUPABASE_ANON_KEY);

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://qwadgwkkwpthzlhrsxpw.supabase.co";
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_V7qDyBEyJiROkBPa_dK-Kg__NYSFvlJ";

let supa = null;
if (USE_SUPABASE) {
  supa = createClient(SUPABASE_URL, secret || SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

// File-backed database adapter (unchanged from original)
function createFileDatabase(file = DEFAULT_FILE) {
  let data;

  function defaults() {
    return createDatabaseSeed();
  }

  function ensureShape(value) {
    const base = defaults();
    const merged = { ...base, ...(value || {}) };
    for (const key of Object.keys(base)) {
      if (merged[key] === undefined || merged[key] === null) merged[key] = base[key];
    }
    if (!merged.users.some((u) => u.role === "admin")) {
      merged.users.push(base.users[0]);
    }
    return merged;
  }

  function load() {
    try {
      if (fs.existsSync(file)) {
        const raw = fs.readFileSync(file, "utf8");
        return ensureShape(JSON.parse(raw));
      }
    } catch (err) {
      throw new Error("Cannot load database. Restore the file before starting.", { cause:err });
    }
    return defaults();
  }

  function save(value = data) {
    const dir = path.dirname(file);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = file + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(value, null, 2), "utf8");
    fs.renameSync(tmp, file);
  }

  data = load();
  if (!fs.existsSync(file)) save();

  return {
    file,
    auctionReady: () => !process.env.VERCEL_ENV && process.env.NODE_ENV !== "production",
    auction(token, command, body) {
      for (;;) {
        const draft = structuredClone(data);
        const tx = transact(draft, token, command, body, Date.now());
        if (tx.events.length) {
          (draft.auctionEvents ??= []).push(...tx.events);
          save(draft);
          data = draft;
        }
        if (!tx.retry) return tx.result;
      }
    },
    read(selector = (value) => value) {
      return structuredClone(selector(data));
    },
    update(mutator) {
      const draft = structuredClone(data);
      const result = mutator(draft);
      save(draft);
      data = draft;
      return result;
    },
    /* Used only by tests or a seed command. */
    replace(next) {
      data = ensureShape(next);
      save();
    },
  };
}

// Supabase-backed database adapter using JSONB app_state table
function createSupabaseDatabase() {
  async function current() {
    const {data, error} = await supa.from("app_state").select("*").eq("id","current").maybeSingle();
    if (error) throw new Error(error.message);
    if (data) return data;
    const seeded = await supa.from("app_state").insert({id:"current", data:createDatabaseSeed()}).select().single();
    if (seeded.error?.code === "23505") return current();
    if (seeded.error) throw new Error(seeded.error.message);
    return seeded.data;
  }

  async function read(selector = value => value) {
    return selector((await current()).data);
  }

  // All existing site writes share the same row. Never overwrite a concurrent
  // auction transaction with a stale login, inventory edit or approval.
  async function update(mutator) {
    for (let attempt=0; attempt<8; attempt++) {
      const {data, updated_at} = await current();
      const result = mutator(data);
      const saved = await supa.from("app_state").update({data}).eq("id","current")
        .eq("updated_at",updated_at).select("updated_at").maybeSingle();
      if (saved.error) throw new Error(saved.error.message);
      if (saved.data) return result;
    }
    throw new ApiError(409,"Site data changed. Please retry.");
  }

  // A server key can be provisioned before the migration. Leave registration
  // available and the room off until the private RPC is accessible.
  let readyUntil = 0;
  async function auctionReady() {
    if (!secret) return false;
    if (Date.now() < readyUntil) return true;
    const {error} = await supa.rpc("auction_snapshot",{token:null,request_key_in:null});
    if (error) return false;
    readyUntil = Date.now() + 60000;
    return true;
  }

  async function auction(token, command, body) {
    for (let attempt=0; attempt<8; attempt++) {
      const {data, error} = await supa.rpc("auction_snapshot", {
        token, request_key_in: command === "bid" && typeof body.key === "string" ? body.key : null,
      });
      if (error) throw new ApiError(503,"Auction storage is unavailable. Check the database migration.");
      if (!data) throw new ApiError(401,"Sign in required.");
      const {state, version, time} = data;
      const count = state.auctionBids.length;
      const tx = transact(state, token, command, body, time, true);
      if (!tx.events.length) return tx.result;
      const saved = await supa.rpc("auction_commit", {
        expected:version, sampled:time, lots:state.auctions, room:state.sale ?? null,
        events:tx.events, bid:state.auctionBids[count] ?? null,
      });
      if (saved.error) throw new ApiError(503,"Auction update unavailable. Refresh before retrying.");
      if (saved.data && !tx.retry) return tx.result;
    }
    throw new ApiError(409,"The auction changed. Review the latest price.");
  }

  /* Used only by tests or a seed command. */
  async function replace(next) {
    const initial = createDatabaseSeed();
    const merged = { ...initial, ...(next || {}) };
    for (const key of Object.keys(initial)) {
      if (merged[key] === undefined || merged[key] === null) merged[key] = initial[key];
    }
    if (!merged.users.some((u) => u.role === "admin")) {
      merged.users.push(initial.users[0]);
    }

    const { error } = await supa.from("app_state").upsert({
      id: "current",
      data: merged,
      updated_at: new Date().toISOString(),
    });

    if (error) throw new Error(`Supabase replace error: ${error.message}`);
  }

  return {
    file: "supabase-db",
    auctionReady, auction,
    read,
    update,
    replace,
  };
}

// Create the database adapter: Supabase when available, file as fallback
export function createDatabase(file) {
  // If AYAN_DB_FILE is explicitly set, always use file database
  if (process.env.AYAN_DB_FILE) {
    return createFileDatabase(process.env.AYAN_DB_FILE);
  }

  // If Supabase is configured, use it
  if (USE_SUPABASE) {
    // Ensure the app_state table exists
    if (!supa) {
      throw new Error("Supabase client not initialized. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.");
    }
    return createSupabaseDatabase();
  }

  // Preview deployments without a database have a read-only filesystem.
  // Use public fixtures only. Never seed accounts or pretend writes persisted.
  if (process.env.VERCEL_ENV === "preview") {
    const data = { ...createAppSeed(), users: [], sessions: [] };
    const deny = () => { throw new Error("Unconfigured preview is read-only."); };
    return { read: (select = value => value) => select(structuredClone(data)), update: deny, replace: deny };
  }

  // Default: file database
  return createFileDatabase(file);
}

/* Seed a fresh file when this module is run directly: node server/db.mjs --reset */
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes("--reset")) {
    const db = createDatabase();
    db.replace(createDatabaseSeed());
    console.log("[db] Reset data to:", db.file);
  } else {
    console.log("[db] Data file:", DEFAULT_FILE);
  }
}