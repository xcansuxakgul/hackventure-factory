#!/usr/bin/env node
// Runs the check commands from factory.config.yaml and records the results for the
// quality gates, RELEASE.md and the dashboard (.factory/run/checks.json).
//   node .factory/scripts/run-checks.mjs [test lint build]   (default: test lint build)
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const names = process.argv.slice(2).length ? process.argv.slice(2) : ["test", "lint", "build"];
const cfg = existsSync("factory.config.yaml") ? readFileSync("factory.config.yaml", "utf8") : "";
const block = cfg.split(/^checks:\s*$/m)[1] ?? "";
// YAML scalar: "double quoted" (with \" escapes), 'single quoted', or plain.
const cmdFor = (name) => {
  const m = block.match(new RegExp(`^\\s+${name}:[ \\t]*(?:"((?:[^"\\\\]|\\\\.)*)"|'((?:[^']|'')*)'|([^#\\n]*))`, "m"));
  if (!m) return "";
  if (m[1] != null) return m[1].replace(/\\(["\\])/g, "$1").trim();
  if (m[2] != null) return m[2].replace(/''/g, "'").trim();
  return (m[3] ?? "").trim();
};

const results = [];
for (const name of names) {
  const cmd = cmdFor(name);
  if (!cmd) { results.push({ name, cmd: "", ok: null, ms: 0, tail: "not configured" }); continue; }
  const t0 = Date.now();
  const r = spawnSync(cmd, { shell: true, encoding: "utf8", timeout: 10 * 60_000, maxBuffer: 20 * 1024 * 1024 });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim().split("\n").slice(-15).join("\n");
  results.push({ name, cmd, ok: r.status === 0, ms: Date.now() - t0, tail: out });
  console.log(`${r.status === 0 ? "PASS" : "FAIL"}  ${name.padEnd(6)} ${cmd}  (${Date.now() - t0} ms)`);
  if (r.status !== 0) console.log(out.split("\n").map((l) => "      " + l).join("\n"));
}
mkdirSync(".factory/run", { recursive: true });
writeFileSync(".factory/run/checks.json", JSON.stringify({ at: new Date().toISOString(), results }, null, 2) + "\n");
process.exit(results.some((r) => r.ok === false) ? 1 : 0);
