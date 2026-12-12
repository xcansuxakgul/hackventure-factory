#!/usr/bin/env node
// Rehearsal check: does every model alias in opencode.jsonc work through Eachlabs,
// including tool calling (non-streaming and streaming)? OpenCode needs both.
//
// Usage: EACHLABS_API_KEY=... node .factory/scripts/check-models.mjs [opencode.jsonc] [--all] [--model <key>] [--responses]
//   (default)    test the 6 role aliases the agents use (foreman, strong, coder, coder-fallback, reviewer, fast)
//   --all        also test every model in the menu (about 50 small requests, a few cents)
//   --model k    test one alias or model ID, e.g. --model kimi or --model amazon/ergo-1.0
//   --responses  also test the OpenAI Responses API (needed for Codex with a custom provider)
import { existsSync } from "node:fs";
import { eachlabsModels } from "./jsonc.mjs";
import { safetyId } from "./eachlabs.mjs";

const key = process.env.EACHLABS_API_KEY;
if (!key) { console.error("Set EACHLABS_API_KEY first."); process.exit(1); }
const args = process.argv.slice(2);
const flagValue = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const only = flagValue("--model");
const cfgPath = args.find((a, i) => !a.startsWith("--") && args[i - 1] !== "--model") ?? (existsSync("opencode.jsonc") ? "opencode.jsonc" : ".factory/opencode.jsonc");
const loaded = existsSync(cfgPath)
  ? eachlabsModels(cfgPath)
  : { baseURL: "https://api.eachlabs.ai/v1", models: { foreman: "deepseek/deepseek-v4.1-flash-1017", strong: "deepseek/deepseek-v4-pro", coder: "deepseek/deepseek-v4.1-flash-1017", "coder-fallback": "qwen/qwen3-coder-next", reviewer: "deepseek/deepseek-v4-pro", fast: "anthropic/claude-haiku-5.5" } };
const { baseURL } = loaded;
const ROLES = ["foreman", "strong", "coder", "coder-fallback", "reviewer", "fast"];
const models = only
  ? { [only]: loaded.models[only] ?? only }
  : args.includes("--all") ? loaded.models
  : Object.fromEntries(Object.entries(loaded.models).filter(([k]) => ROLES.includes(k)));

const tools = [{
  type: "function",
  function: {
    name: "add",
    description: "Add two integers",
    parameters: { type: "object", properties: { a: { type: "integer" }, b: { type: "integer" } }, required: ["a", "b"] },
  },
}];
const messages = [{ role: "user", content: "Use the add tool to add 17 and 25. Do not answer in text." }];

async function call(model, stream) {
  const t0 = Date.now();
  const res = await fetch(`${baseURL}/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages, tools, tool_choice: "auto", stream, max_tokens: 200, safety_identifier: safetyId() }),
  });
  if (!res.ok) return { ok: false, ms: Date.now() - t0, note: `HTTP ${res.status}: ${(await res.text()).slice(0, 120)}` };

  let name = "", args = "";
  if (!stream) {
    const j = await res.json();
    const tc = j.choices?.[0]?.message?.tool_calls?.[0];
    name = tc?.function?.name ?? ""; args = tc?.function?.arguments ?? "";
  } else {
    const text = await res.text();
    for (const line of text.split("\n")) {
      if (!line.startsWith("data:") || line.includes("[DONE]")) continue;
      try {
        const d = JSON.parse(line.slice(5)).choices?.[0]?.delta?.tool_calls?.[0];
        if (d?.function?.name) name += d.function.name;
        if (d?.function?.arguments) args += d.function.arguments;
      } catch { /* ignore keep-alive lines */ }
    }
  }
  let parsed = null;
  try { parsed = JSON.parse(args); } catch { /* invalid */ }
  const ok = name === "add" && parsed?.a === 17 && parsed?.b === 25;
  return { ok, ms: Date.now() - t0, note: ok ? "" : `tool=${name || "none"} args=${args.slice(0, 80) || "none"}` };
}

console.log(`Endpoint: ${baseURL}\n`);
let failures = 0;
for (const [alias, id] of Object.entries(models)) {
  for (const stream of [false, true]) {
    let r;
    try { r = await call(id, stream); } catch (e) { r = { ok: false, ms: 0, note: String(e) }; }
    if (!r.ok) failures++;
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${alias.padEnd(15)} ${id.padEnd(34)} ${stream ? "stream " : "nostream"} ${String(r.ms).padStart(6)} ms  ${r.note}`);
  }
}
if (args.includes("--responses")) {
  const model = models.reviewer ?? Object.values(models)[0];
  let line;
  try {
    const res = await fetch(`${baseURL}/responses`, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model, input: "Reply with the word ok.", safety_identifier: safetyId() }),
    });
    line = res.ok ? `PASS  Responses API (${model}): Codex can use Eachlabs` : `FAIL  Responses API: HTTP ${res.status}. Use Codex with OpenAI sign-in instead.`;
    if (!res.ok) failures++;
  } catch (e) { line = `FAIL  Responses API: ${e}`; failures++; }
  console.log(`\n${line}`);
}
console.log(failures ? `\n${failures} check(s) failed. Fix the modelID or pick another model before the event.` : "\nAll models passed.");
process.exit(failures ? 1 : 0);
