#!/usr/bin/env node
// Smoke test: is the app up and does the main screen show the expected text?
// Usage: node .factory/scripts/smoke.mjs <url> ["text that must appear"] [--wait 60]
// Retries until the server answers (useful right after starting a dev server or a cold host).
const [url, text = ""] = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const waitIdx = process.argv.indexOf("--wait");
const waitSec = waitIdx > -1 ? Number(process.argv[waitIdx + 1]) : 60;
if (!url) { console.error("Usage: smoke.mjs <url> [text] [--wait seconds]"); process.exit(1); }

const deadline = Date.now() + waitSec * 1000;
let last = "";
while (Date.now() < deadline) {
  try {
    const t0 = Date.now();
    const res = await fetch(url, { redirect: "follow" });
    const body = await res.text();
    if (res.ok && (!text || body.includes(text))) {
      console.log(`PASS  ${url}  HTTP ${res.status}  ${Date.now() - t0} ms${text ? `  found "${text}"` : ""}`);
      process.exit(0);
    }
    last = res.ok ? `HTTP ${res.status} but "${text}" not found in the page` : `HTTP ${res.status}`;
  } catch (e) {
    last = String(e.cause?.code ?? e.message ?? e);
  }
  await new Promise((r) => setTimeout(r, 2000));
}
console.error(`FAIL  ${url}  ${last} (waited ${waitSec}s)`);
console.error("Note: client-rendered text may not be in the HTML. Pick smoke_text from server-rendered content (e.g. the page title).");
process.exit(1);
