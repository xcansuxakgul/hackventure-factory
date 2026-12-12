#!/usr/bin/env node
// Factory dashboard: a projector view of the autopilot.
//   node .factory/scripts/dashboard.mjs [--port 4321]   →  open http://localhost:4321
// Reads RUN.md, factory.config.yaml and .factory/run/*.json (cost, checks, activity) plus
// .factory/demo/report.json and the git log. No dependencies, works offline.
import { execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const portIdx = process.argv.indexOf("--port");
const PORT = Number(portIdx > -1 ? process.argv[portIdx + 1] : process.env.PORT ?? 4321);
const ROOT = process.cwd();
const HTML = join(dirname(fileURLToPath(import.meta.url)), "..", "dashboard", "index.html");

const read = (p) => (existsSync(join(ROOT, p)) ? readFileSync(join(ROOT, p), "utf8") : "");
const json = (p) => { try { return JSON.parse(read(p)); } catch { return null; } };
const field = (md, name) => (md.match(new RegExp(`\\*\\*${name}:\\*\\*\\s*(.*)`)) ?? [])[1]?.trim().replace(/^[–-]$/, "") ?? "";
const yaml = (src, key) => (src.match(new RegExp(`^\\s*${key}:\\s*"?([^"#\\n]*)"?`, "m")) ?? [])[1]?.trim() ?? "";
const section = (md, title) => {
  const part = md.split(new RegExp(`^## ${title}\\s*$`, "m"))[1] ?? "";
  return part.split(/^## /m)[0].split("\n").map((l) => l.replace(/^[-*]\s+/, "").trim()).filter((l) => l && !l.startsWith("_"));
};

export function state() {
  const run = read("RUN.md");
  const cfg = read("factory.config.yaml");
  const stages = [...run.matchAll(/^- \[( |x|X)\] (\d+)\. ([^\n→]+)/gm)].map((m) => ({ n: Number(m[2]), label: m[3].trim(), done: m[1] !== " " }));
  let commits = [];
  try { commits = execSync("git log --oneline -6", { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim().split("\n").filter(Boolean); } catch { /* no git */ }
  return {
    now: new Date().toISOString(),
    project: { name: yaml(cfg, "name"), oneLiner: yaml(cfg, "one_liner"), platform: yaml(cfg, "platform"), deploy: yaml(cfg, "deploy"), mode: yaml(cfg, "mode") },
    run: {
      exists: Boolean(run),
      idea: field(run, "Idea"), stage: field(run, "Stage"), waitingFor: field(run, "Waiting for"),
      branch: field(run, "Branch"), previewUrl: field(run, "App URL") || field(run, "Preview URL"),
      stages, log: section(run, "Log").slice(0, 8), escalations: section(run, "Escalations").slice(0, 3),
    },
    activity: json(".factory/run/activity.json"),
    cost: json(".factory/run/cost.json"),
    checks: json(".factory/run/checks.json"),
    demo: (() => { const d = json(".factory/demo/report.json"); return d && { at: d.at, passed: d.passed, failed: d.failed, pitch: d.pitch_numbers, screenshots: d.screenshots ?? [], issues: d.issues ?? [], mode: d.mode }; })(),
    commits,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createServer((req, res) => {
    if (req.url?.startsWith("/api/state")) {
      res.writeHead(200, { "Content-Type": "application/json", "Cache-Control": "no-store" });
      return res.end(JSON.stringify(state()));
    }
    if (req.url?.startsWith("/screenshots/")) {
      const name = decodeURIComponent(req.url.slice("/screenshots/".length).split("?")[0]).replace(/[\\/]|\.\./g, "");
      const f = join(ROOT, ".factory/demo/screenshots", name);
      if (existsSync(f)) { res.writeHead(200, { "Content-Type": "image/png" }); return res.end(readFileSync(f)); }
      res.writeHead(404); return res.end();
    }
    if (req.url?.startsWith("/assets/")) {
      const name = decodeURIComponent(req.url.slice("/assets/".length).split("?")[0]).replace(/[\\/]|\.\./g, "");
      const f = join(dirname(HTML), "assets", name);
      const type = { woff2: "font/woff2", svg: "image/svg+xml", png: "image/png" }[name.split(".").pop()];
      if (type && existsSync(f)) { res.writeHead(200, { "Content-Type": type, "Cache-Control": "max-age=86400" }); return res.end(readFileSync(f)); }
      res.writeHead(404); return res.end();
    }
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(readFileSync(HTML));
  }).listen(PORT, () => console.log(`Factory dashboard: http://localhost:${PORT}  (Ctrl+C to stop)`));
}
