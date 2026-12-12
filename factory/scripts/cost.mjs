#!/usr/bin/env node
// COST GUARD for autopilot runs.
//
// Eachlabs exposes the organization balance (GET /v1/billing/balance) but no per-request cost,
// so spend = balance at run start − balance now. Use ONE Eachlabs organization (key) per team:
// with a shared org, other teams' spend counts too (the guard then stops early, never late).
//
//   node .factory/scripts/cost.mjs start          begin a run: record the starting balance
//   node .factory/scripts/cost.mjs start iterate  begin an /iterate run (budget: iterate_budget_usd)
//   node .factory/scripts/cost.mjs check          exit 0 = ok, 1 = warning, 2 = budget reached
//   node .factory/scripts/cost.mjs status         print status, never fails
//   node .factory/scripts/cost.mjs raise <usd>    a human adds budget to the current run
//   node .factory/scripts/cost.mjs stop           end the run (after /ship)
//
// State: .factory/run/cost.json (local, not committed). Balance reads are cached for 30 s.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { getBalance } from "./eachlabs.mjs";

const STATE = ".factory/run/cost.json";
const CACHE_MS = 30_000;
const [cmd = "status", arg] = process.argv.slice(2);

function configNumber(key, def) {
  if (!existsSync("factory.config.yaml")) return def;
  const m = readFileSync("factory.config.yaml", "utf8").match(new RegExp(`^\\s*${key}:\\s*([\\d.]+)`, "m"));
  return m ? Number(m[1]) : def;
}
const load = () => (existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : null);
function save(s) { mkdirSync(".factory/run", { recursive: true }); writeFileSync(STATE, JSON.stringify(s, null, 2) + "\n"); }
const fmt = (n) => (n == null ? "?" : `$${n.toFixed(2)}`);

async function refresh(s, force = false) {
  if (!force && s.checked_at && Date.now() - Date.parse(s.checked_at) < CACHE_MS) return s;
  const bal = await getBalance();
  if (bal != null) {
    s.balance_usd = bal;
    s.spent_usd = Math.max(0, +(s.start_balance_usd - bal + (s.offset_usd ?? 0)).toFixed(4));
  }
  s.checked_at = new Date().toISOString();
  s.budget_usd = configNumber(s.budget_key ?? "budget_usd", s.budget_usd ?? 3) + (s.extra_budget_usd ?? 0);
  s.warn_at = configNumber("budget_warn_at", 0.8);
  s.status = !s.active ? "stopped" : s.spent_usd >= s.budget_usd ? "over" : s.spent_usd >= s.budget_usd * s.warn_at ? "warn" : "ok";
  save(s);
  return s;
}

const line = (s) => `[cost] ${s.status.toUpperCase()}: spent ${fmt(s.spent_usd)} of ${fmt(s.budget_usd)} budget (balance ${fmt(s.balance_usd)})`;

if (cmd === "start") {
  const bal = await getBalance();
  if (bal == null) { console.error("[cost] Could not read the Eachlabs balance (EACHLABS_API_KEY missing or API unavailable). Guard not started."); process.exit(1); }
  const s = await refresh({ active: true, started_at: new Date().toISOString(), start_balance_usd: bal, spent_usd: 0, extra_budget_usd: 0,
    kind: arg === "iterate" ? "iterate" : "autopilot", budget_key: arg === "iterate" ? "iterate_budget_usd" : "budget_usd" }, true);
  console.log(line(s));
} else if (cmd === "stop") {
  const s = load();
  if (!s) { console.log("[cost] No run."); process.exit(0); }
  s.active = false; s.stopped_at = new Date().toISOString();
  console.log(line(await refresh(s, true)));
} else if (cmd === "raise") {
  const s = load();
  const usd = Number(arg);
  if (!s || !(usd > 0)) { console.error("Usage: cost.mjs raise <usd>  (needs a started run)"); process.exit(1); }
  s.extra_budget_usd = (s.extra_budget_usd ?? 0) + usd;
  console.log(line(await refresh(s, true)));
} else if (cmd === "check" || cmd === "status") {
  const s0 = load();
  if (!s0 || !s0.active) { console.log("[cost] No active run (start one with: cost.mjs start)."); process.exit(0); }
  const s = await refresh(s0);
  console.log(line(s));
  if (cmd === "check") {
    if (s.status === "over") {
      console.error("[cost] Budget reached. Stop and escalate: a human can raise it with `node .factory/scripts/cost.mjs raise 2` or edit autonomy.budget_usd.");
      process.exit(2);
    }
    process.exit(s.status === "warn" ? 1 : 0);
  }
} else {
  console.error(`Unknown command: ${cmd}`); process.exit(1);
}
