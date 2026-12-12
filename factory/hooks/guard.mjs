#!/usr/bin/env node
// Factory guard for hook-based agents (Claude Code, Codex, Gemini CLI).
// Reads the hook event JSON from stdin. Exit code 2 = block, reason on stderr.
// Blocks: reading or editing .env files (except .env.example), force pushes, and, during an
// autopilot run whose budget is used up, everything except reading and writing RUN.md.
// Also writes .factory/run/activity.json for the dashboard.
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const COST_EVERY_MS = 60_000;
const block = (msg) => { console.error(msg); process.exit(2); };

let raw = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (c) => (raw += c));
process.stdin.on("end", () => {
  let e;
  try { e = JSON.parse(raw || "{}"); } catch { process.exit(0); } // never break the agent on odd input
  const tool = String(e.tool_name ?? e.toolName ?? "");
  const input = JSON.stringify(e.tool_input ?? e.toolInput ?? e.input ?? {});
  const root = e.cwd || process.env.CLAUDE_PROJECT_DIR || process.env.GEMINI_PROJECT_DIR || process.cwd();

  // Activity for the dashboard (best effort).
  try {
    mkdirSync(join(root, ".factory/run"), { recursive: true });
    writeFileSync(join(root, ".factory/run/activity.json"),
      JSON.stringify({ agent: e.agent_type ?? e.agent ?? "", tool, file: (input.match(/"(?:file_path|filePath|path|absolute_path)":"([^"]+)"/) ?? [])[1] ?? "", at: new Date().toISOString() }));
  } catch { /* ignore */ }

  // 1. Secrets
  const envFile = /(^|[\s"'=\/\\])\.env(\.[\w-]+)?(?=$|[\s"'\/\\;|&)])/g;
  if ([...input.matchAll(envFile)].some((m) => !(m[2] ?? "").startsWith(".example"))) {
    block("[factory] Blocked: agents may not read or edit .env files. Use .env.example for variable names.");
  }
  // 2. Force push
  if (/git\s+push\s+(.*\s)?(--force|-f)(\s|$|")/.test(input)) block("[factory] Blocked: no force pushes. Ask a human.");

  // 3. Cost guard (only during an active autopilot run)
  const costFile = join(root, ".factory/run/cost.json");
  let state = null;
  try { state = existsSync(costFile) ? JSON.parse(readFileSync(costFile, "utf8")) : null; } catch { /* ignore */ }
  if (state?.active === true) {
    const escalating = input.includes("RUN.md") || /read|grep|glob|search|list|view/i.test(tool);
    // Speed: this hook runs before EVERY tool call. Reuse the last balance check if it is under a
    // minute old; only then start cost.mjs (a node process plus an HTTP call).
    const fresh = state.checked_at && Date.now() - Date.parse(state.checked_at) < COST_EVERY_MS;
    const over = escalating ? false
      : fresh ? state.status === "over"
      : spawnSync(process.execPath, [join(root, ".factory/scripts/cost.mjs"), "check"], { cwd: root, encoding: "utf8", timeout: 20_000 }).status === 2;
    if (over) {
      block("[factory] COST GUARD: this run's Eachlabs budget is used up. Stop: write an escalation in RUN.md " +
        "(Waiting for: ESCALATION, budget reached) and tell the team. A human can run `node .factory/scripts/cost.mjs raise 2`.");
    }
  }
  process.exit(0);
});
