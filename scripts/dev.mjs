import { spawn } from "node:child_process";

/*
 * Start the API and the Vite dev server together.
 * API:  http://localhost:8787
 * Web:  http://localhost:5173 (proxies /api to the API)
 */
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

const api = spawn(process.execPath, ["--watch", "server/index.mjs"], {
  stdio: "inherit",
  env: { ...process.env, NODE_ENV: process.env.NODE_ENV || "development" },
});

const web = spawn(npm, ["run", "dev:web"], {
  stdio: "inherit",
  env: process.env,
});

let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of [api, web]) {
    if (!child.killed) {
      try {
        child.kill();
      } catch {
        /* process already gone */
      }
    }
  }
  // Give children a moment to close, then exit.
  setTimeout(() => process.exit(code), 250);
}

api.on("exit", (code) => {
  if (!stopping) {
    console.error("[dev] API process stopped. Shutting down the web server.");
    stop(code ?? 1);
  }
});

web.on("exit", (code) => {
  if (!stopping) {
    console.error("[dev] Web server stopped. Shutting down the API.");
    stop(code ?? 1);
  }
});

process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));
