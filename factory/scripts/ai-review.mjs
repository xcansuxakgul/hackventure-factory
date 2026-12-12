#!/usr/bin/env node
// AI pull-request review for CI (ci_level 3). Sends the PR diff + specs to the
// reviewer model through Eachlabs and posts the verdict as a PR comment.
//
// Env: EACHLABS_API_KEY, GH_TOKEN, PR_NUMBER, BASE_REF (e.g. main)
// Optional: REVIEW_MODEL (overrides the "reviewer" alias), AI_REVIEW_BLOCKING=true
import { execSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { eachlabsModels } from "./jsonc.mjs";
import { safetyId } from "./eachlabs.mjs";

const sh = (cmd) => execSync(cmd, { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 });
const { EACHLABS_API_KEY: key, PR_NUMBER: pr, BASE_REF: base = "main" } = process.env;
if (!key || !pr) { console.error("Missing EACHLABS_API_KEY or PR_NUMBER."); process.exit(1); }

const cfg = ["opencode.jsonc", ".factory/opencode.jsonc"].find(existsSync);
const { baseURL, models } = cfg ? eachlabsModels(cfg) : { baseURL: "https://api.eachlabs.ai/v1", models: {} };
const model = process.env.REVIEW_MODEL || models.reviewer;
if (!model) { console.error("No reviewer model: set REVIEW_MODEL or the 'reviewer' alias in opencode.jsonc."); process.exit(1); }

const diff = sh(`git diff origin/${base}...HEAD`).slice(0, 120_000);
if (!diff.trim()) { console.log("Empty diff, nothing to review."); process.exit(0); }

const specs = existsSync("specs")
  ? readdirSync("specs").filter((f) => f.endsWith(".md") && !f.startsWith("_"))
      .map((f) => `--- specs/${f} ---\n${readFileSync(`specs/${f}`, "utf8")}`).join("\n\n").slice(0, 40_000)
  : "(no specs found)";

const agentFile = [".opencode/agents/reviewer.md", ".factory/agents/reviewer.md", ".claude/agents/reviewer.md"].find(existsSync);
const system = agentFile
  ? readFileSync(agentFile, "utf8").replace(/^---[\s\S]*?---\s*/, "")
  : "You are a strict code reviewer. Check the diff against the specs. Answer with VERDICT: APPROVE or CHANGES REQUESTED, then a must-fix list.";

const res = await fetch(`${baseURL}/chat/completions`, {
  method: "POST",
  headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  body: JSON.stringify({
    model,
    messages: [
      { role: "system", content: system + "\n\nYou are running in CI: you cannot run tests. Judge from the diff and specs; say which criteria you could not verify." },
      { role: "user", content: `SPECS:\n${specs}\n\nDIFF (origin/${base}...HEAD):\n${diff}` },
    ],
    max_tokens: 2000,
    safety_identifier: safetyId(),
  }),
});
if (!res.ok) { console.error(`Eachlabs error ${res.status}: ${await res.text()}`); process.exit(1); }
const review = (await res.json()).choices?.[0]?.message?.content ?? "(empty review)";

writeFileSync("/tmp/ai-review.md", `### 🏭 Factory AI review (\`${model}\`)\n\n${review}\n\n<sub>Automated by HackVenture Factory. A human still decides.</sub>`);
sh(`gh pr comment ${pr} --body-file /tmp/ai-review.md`);
console.log(review);

if (process.env.AI_REVIEW_BLOCKING === "true" && /VERDICT:\s*CHANGES REQUESTED/i.test(review)) process.exit(1);
