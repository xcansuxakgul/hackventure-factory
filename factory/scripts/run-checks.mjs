#!/usr/bin/env node
// Runs the check commands from factory.config.yaml and records the results for the
// quality gates, RELEASE.md and the dashboard (.factory/run/checks.json).
//   node .factory/scripts/run-checks.mjs [test lint build] [--serial]   (default: test lint build)
// The checks run at the same time (faster); pass --serial if they fight over the same files.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const argv = process.argv.slice(2);
const serial = argv.includes("--serial");
const picked = argv.filter((a) => !a.startsWith("--"));
const names = picked.length ? picked : ["test", "lint", "build"];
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

function run(name) {
  const cmd = cmdFor(name);
  if (!cmd) return Promise.resolve({ name, cmd: "", ok: null, ms: 0, tail: "not configured" });
  const t0 = Date.now();
  return new Promise((done) => {
    let out = "";
    const child = spawn(cmd, { shell: true });
    const keep = (d) => { out = (out + d).slice(-200_000); };
    child.stdout.on("data", keep);
    child.stderr.on("data", keep);
    const timer = setTimeout(() => child.kill("SIGKILL"), 10 * 60_000);
    child.on("close", (code) => {
      clearTimeout(timer);
      done({ name, cmd, ok: code === 0, ms: Date.now() - t0, tail: out.trim().split("\n").slice(-15).join("\n") });
    });
  });
}

const results = [];
if (serial) for (const n of names) results.push(await run(n));
else results.push(...(await Promise.all(names.map(run))));
for (const r of results) {
  if (!r.cmd) continue;
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name.padEnd(6)} ${r.cmd}  (${r.ms} ms)`);
  if (!r.ok) console.log(r.tail.split("\n").map((l) => "      " + l).join("\n"));
}
mkdirSync(".factory/run", { recursive: true });
writeFileSync(".factory/run/checks.json", JSON.stringify({ at: new Date().toISOString(), results }, null, 2) + "\n");
process.exit(results.some((r) => r.ok === false) ? 1 : 0);
