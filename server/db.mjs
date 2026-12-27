import { createClient } from "@supabase/supabase-js";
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
const USE_SUPABASE =
  !process.env.AYAN_DB_FILE &&
  process.env.VITE_SUPABASE_URL &&
  process.env.VITE_SUPABASE_ANON_KEY;

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || "https://qwadgwkkwpthzlhrsxpw.supabase.co";
const SUPABASE_ANON_KEY = process.env.VITE_SUPABASE_ANON_KEY || "sb_publishable_V7qDyBEyJiROkBPa_dK-Kg__NYSFvlJ";

let supa = null;
if (USE_SUPABASE) {
  supa = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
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
      console.error("[db] Could not read data file. Starting with a fresh seed.", err.message);
    }
    return defaults();
  }

  function save() {
    const dir = path.dirname(file);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = file + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(tmp, file);
  }

  data = load();
  if (!fs.existsSync(file)) save();

  return {
    file,
    read(selector = (value) => value) {
      return structuredClone(selector(data));
    },
    update(mutator) {
      const draft = structuredClone(data);
      const result = mutator(draft);
      data = draft;
      save();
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
  let tableCache = new Map();

  async function _ensureAppState() {
    // Ensure the app_state table has a row with the current data
    const { data, error } = await supa.from("app_state").select("*").single();

    if (error || !data) {
      // Insert initial state seeded from the file-based seed
      const initial = createDatabaseSeed();
      const { error: insertError } = await supa.from("app_state").insert({
        id: "current",
        data: initial,
        updated_at: new Date().toISOString(),
      }).single();

      if (insertError) throw new Error(`Supabase seed error: ${insertError.message}`);
      return initial;
    }

    return data.data;
  }

  async function read(selector = (value) => value) {
    const data = await _ensureAppState();
    return selector(data);
  }

  async function update(mutator) {
    // 1. Read current state from Supabase
    const current = await _ensureAppState();

    // 2. Create a mutable clone
    const draft = JSON.parse(JSON.stringify(current));

    // 3. Run the mutator on the clone
    const result = mutator(draft);

    // 4. Upsert the entire updated state back to Supabase
    const { error } = await supa.from("app_state").upsert({
      id: "current",
      data: draft,
      updated_at: new Date().toISOString(),
    });

    if (error) throw new Error(`Supabase update error: ${error.message}`);

    // 5. Return the mutator result (same contract as file-based DB)
    return result;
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