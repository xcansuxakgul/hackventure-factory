#!/usr/bin/env node
// Try the Eachlabs Decisions API from the terminal.
//   node .factory/scripts/decide.mjs --models            list decision models
//   node .factory/scripts/decide.mjs <request.json>      run a request (model, state, questions, images)
//   node .factory/scripts/decide.mjs <request.json> --model cloudflare/clef
// Reads EACHLABS_API_KEY from the environment; adds safety_identifier for you.
import { readFileSync } from "node:fs";
import { EACHLABS_API, safetyId } from "./eachlabs.mjs";

const key = process.env.EACHLABS_API_KEY;
if (!key) { console.error("[decide] EACHLABS_API_KEY is not set (put it in your shell or .env, never in code)."); process.exit(1); }
const args = process.argv.slice(2);
const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json" };

async function call(path, init) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${EACHLABS_API}${path}`, { ...init, headers, signal: AbortSignal.timeout(60_000) });
    if (res.status === 429 || res.status >= 500) { await new Promise((r) => setTimeout(r, 1000 * (attempt + 1))); continue; }
    const text = await res.text();
    if (!res.ok) { console.error(`[decide] ${res.status}: ${text}`); process.exit(1); }
    return JSON.parse(text);
  }
  console.error("[decide] Eachlabs is busy or unavailable; try again or use your fallback."); process.exit(1);
}

if (args[0] === "--models") {
  const j = await call("/v1/decisions/models", { method: "GET" });
  for (const m of j.models ?? []) console.log(m.id);
  process.exit(0);
}
if (!args[0]) { console.error("usage: decide.mjs --models | <request.json> [--model <id>]"); process.exit(1); }

const req = JSON.parse(readFileSync(args[0], "utf8"));
const mi = args.indexOf("--model");
if (mi > -1) req.model = args[mi + 1];
const body = { model: req.model, state: req.state, questions: req.questions, safety_identifier: safetyId() };
if (req.images) body.images = req.images;

const out = await call("/v1/decisions", { method: "POST", body: JSON.stringify(body) });
for (const [name, a] of Object.entries(out.answers ?? {})) {
  if (a.type === "noul") console.log(`${name.padEnd(14)} yes ${(a.noul * 100).toFixed(0)}%`);
  else if (a.type === "choice") console.log(`${name.padEnd(14)} ${a.choice}${a.confidence != null ? ` (${(a.confidence * 100).toFixed(0)}%)` : ""}`);
  else if (a.type === "score") console.log(`${name.padEnd(14)} level ${a.score}${a.legend ? ` = ${a.legend[Math.round(a.score)]}` : ""}`);
  else console.log(name, JSON.stringify(a));
}
console.log(`\nmodel ${out.model} · ${out.usage?.input_tokens ?? "?"} in / ${out.usage?.output_tokens ?? "?"} out tokens · cost $${out.usage?.cost ?? "?"}`);
