#!/usr/bin/env node
// Demo runner: clicks through the demo path, checks the numbers on screen, and captures
// screenshots (and optionally a video) for the human review at gate 2 and as a jury backup.
//
//   node .factory/scripts/demo.mjs [--url <base url>] [--steps .factory/demo/steps.json]
//                                  [--video] [--viewport 1280x720] [--no-browser]
//
// With Playwright installed (npm i -D playwright && npx playwright install chromium) it drives a
// real browser. Without it, it falls back to a smoke check: it fetches each `goto` page and checks
// the expected text in the HTML (clicks are skipped and reported).
//
// steps.json:
// {
//   "baseUrl": "http://localhost:3000",
//   "steps": [
//     { "goto": "/" },
//     { "expectText": "My App" },
//     { "click": "Upload CSV" },                                  // visible text, or "css=<selector>"
//     { "upload": { "selector": "input[type=file]", "file": "data/seed/sample.csv" } },
//     { "fill": { "selector": "#search", "value": "example" } },
//     { "expectNumber": { "label": "Time saved", "value": "6 h", "pitch": true } },  // must match the pitch
//     { "screenshot": "dashboard" },
//     { "wait": 500 }
//   ]
// }
// Output: .factory/demo/report.json, report.md, screenshots/NN-name.png, video/*.webm
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(`--${name}`); return i > -1 && args[i + 1] ? args[i + 1] : def; };
const flag = (name) => args.includes(`--${name}`);

const stepsFile = opt("steps", ".factory/demo/steps.json");
if (!existsSync(stepsFile)) { console.error(`No steps file at ${stepsFile}. The /demo-check command writes it from RELEASE.md.`); process.exit(1); }
const spec = JSON.parse(readFileSync(stepsFile, "utf8"));
const baseUrl = (opt("url", spec.baseUrl) ?? "").replace(/\/$/, "");
if (!baseUrl) { console.error("No base URL: pass --url or set baseUrl in steps.json."); process.exit(1); }
const [vw, vh] = opt("viewport", spec.viewport ?? "1280x720").split("x").map(Number);
const OUT = ".factory/demo";
const SHOTS = join(OUT, "screenshots");
const SLOW_MS = spec.slowMs ?? 3000;
mkdirSync(SHOTS, { recursive: true });

const results = [];
const issues = [];
const record = (i, step, status, detail = "", ms = 0) => results.push({ n: i + 1, step: Object.keys(step)[0], arg: step[Object.keys(step)[0]], status, detail, ms });
const abs = (p) => (/^https?:\/\//.test(p) ? p : baseUrl + (p.startsWith("/") ? p : "/" + p));

let playwright = null;
if (!flag("no-browser")) {
  try { playwright = await import("playwright"); } catch { /* fallback below */ }
}

if (playwright) {
  // Fresh captures for a browser run (the HTTP fallback keeps earlier captures as the jury backup).
  rmSync(SHOTS, { recursive: true, force: true });
  rmSync(join(OUT, "video"), { recursive: true, force: true });
  mkdirSync(SHOTS, { recursive: true });
  const browser = await playwright.chromium.launch();
  const context = await browser.newContext({
    viewport: { width: vw, height: vh },
    ...(flag("video") ? { recordVideo: { dir: join(OUT, "video"), size: { width: vw, height: vh } } } : {}),
  });
  const page = await context.newPage();
  page.on("console", (m) => { if (m.type() === "error") issues.push(`Console error: ${m.text().slice(0, 200)}`); });
  page.on("pageerror", (e) => issues.push(`Page error: ${String(e.message).slice(0, 200)}`));
  page.on("response", (r) => { if (r.status() >= 400) issues.push(`HTTP ${r.status()} for ${r.url().slice(0, 150)}`); });
  page.on("request", (r) => { if (/localhost|127\.0\.0\.1/.test(r.url()) && !/localhost|127\.0\.0\.1/.test(baseUrl)) issues.push(`Request to localhost from a deployed page: ${r.url()}`); });

  let shot = 0;
  for (const [i, step] of spec.steps.entries()) {
    const t0 = Date.now();
    try {
      if (step.goto) await page.goto(abs(step.goto), { waitUntil: "networkidle", timeout: 60_000 });
      else if (step.click) {
        const loc = String(step.click).startsWith("css=") ? page.locator(step.click.slice(4)) : page.getByText(step.click, { exact: false });
        await loc.first().click({ timeout: 10_000 });
        await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
      } else if (step.fill) await page.locator(step.fill.selector).first().fill(String(step.fill.value), { timeout: 10_000 });
      else if (step.upload) await page.locator(step.upload.selector).first().setInputFiles(resolve(step.upload.file), { timeout: 10_000 });
      else if (step.expectText) await page.getByText(step.expectText, { exact: false }).first().waitFor({ timeout: 10_000 });
      else if (step.expectNumber) {
        const { label, value } = step.expectNumber;
        await page.getByText(String(value), { exact: false }).first().waitFor({ timeout: 10_000 });
        if (label && !(await page.getByText(label, { exact: false }).count())) throw new Error(`value ${value} found but label "${label}" not on screen`);
      } else if (step.screenshot) {
        shot++;
        await page.screenshot({ path: join(SHOTS, `${String(shot).padStart(2, "0")}-${step.screenshot}.png`), fullPage: false });
      } else if (step.wait) await page.waitForTimeout(Number(step.wait));
      const ms = Date.now() - t0;
      record(i, step, "pass", ms > SLOW_MS && !step.wait ? `slow (${ms} ms)` : "", ms);
      if (ms > SLOW_MS && !step.wait) issues.push(`Slow step ${i + 1} (${Object.keys(step)[0]}): ${ms} ms`);
    } catch (e) {
      const ms = Date.now() - t0;
      record(i, step, "fail", String(e.message ?? e).split("\n")[0].slice(0, 200), ms);
      shot++;
      await page.screenshot({ path: join(SHOTS, `${String(shot).padStart(2, "0")}-FAILED-step${i + 1}.png`) }).catch(() => {});
    }
  }
  const video = page.video();
  await context.close();
  await browser.close();
  if (video) {
    const p = await video.path();
    const dest = join(OUT, "video", "demo.webm");
    try { renameSync(p, dest); } catch { /* keep original name */ }
  }
} else {
  // Fallback: HTTP-only smoke check.
  let html = "";
  for (const [i, step] of spec.steps.entries()) {
    const t0 = Date.now();
    try {
      if (step.goto) {
        const res = await fetch(abs(step.goto), { redirect: "follow" });
        html = await res.text();
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        record(i, step, "pass", "", Date.now() - t0);
      } else if (step.expectText || step.expectNumber) {
        const want = String(step.expectText ?? step.expectNumber.value);
        if (!html.includes(want)) throw new Error(`"${want}" not in the server HTML (may be client-rendered; install Playwright to check)`);
        record(i, step, "pass", "", Date.now() - t0);
      } else record(i, step, "skipped", "needs a browser (install Playwright)");
    } catch (e) {
      record(i, step, "fail", String(e.message ?? e), Date.now() - t0);
    }
  }
  issues.push("Ran without a browser: clicks, screenshots and video were skipped. Install Playwright for a full check.");
}

// Report
const failed = results.filter((r) => r.status === "fail");
const pitchSteps = spec.steps.filter((s) => s.expectNumber?.pitch);
const pitchFailed = results.filter((r) => r.step === "expectNumber" && r.arg?.pitch && r.status === "fail");
const shots = existsSync(SHOTS) ? readdirSync(SHOTS).filter((f) => f.endsWith(".png")).sort() : [];
const report = {
  at: new Date().toISOString(), baseUrl, viewport: `${vw}x${vh}`, mode: playwright ? "browser" : "http-fallback",
  passed: results.filter((r) => r.status === "pass").length, failed: failed.length,
  skipped: results.filter((r) => r.status === "skipped").length,
  pitch_numbers: { checked: pitchSteps.length, mismatched: pitchFailed.length },
  results, issues: [...new Set(issues)], screenshots: shots,
  video: existsSync(join(OUT, "video", "demo.webm")) ? "video/demo.webm" : null,
};
writeFileSync(join(OUT, "report.json"), JSON.stringify(report, null, 2) + "\n");
const md = [
  `# Demo run: ${failed.length ? "❌ FAILED" : "✅ PASSED"}`,
  "",
  `${report.at} · ${baseUrl} · ${report.viewport} · mode: ${report.mode}`,
  `Passed ${report.passed} · Failed ${report.failed} · Skipped ${report.skipped} · Pitch numbers: ${pitchSteps.length - pitchFailed.length}/${pitchSteps.length} match`,
  "",
  "| # | Step | Value | Result | ms |",
  "|---|---|---|---|---|",
  ...results.map((r) => `| ${r.n} | ${r.step} | ${JSON.stringify(r.arg).slice(0, 60).replace(/\|/g, "/")} | ${r.status === "pass" ? "✅" : r.status === "fail" ? "❌" : "⏭️"} ${r.detail.replace(/\|/g, "/")} | ${r.ms} |`),
  "",
  "## Issues",
  ...(report.issues.length ? report.issues.map((x) => `- ${x}`) : ["- none"]),
  "",
  "## Screenshots",
  ...(shots.length ? shots.map((s) => `![${s}](screenshots/${s})`) : ["- none"]),
  ...(report.video ? ["", `Video: [demo.webm](${report.video})`] : []),
].join("\n");
writeFileSync(join(OUT, "report.md"), md + "\n");
console.log(md);
process.exit(failed.length ? 1 : 0);
