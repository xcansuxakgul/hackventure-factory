#!/usr/bin/env node
// HackVenture Software Factory installer.
//
//   npx github:<org>/hackventure-factory init [dir] [--tool opencode,claude,codex,gemini,pi | all] [--force] [--dry-run]
//
// Existing files are never overwritten unless --force is given.
import { appendFileSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const KIT = resolve(dirname(fileURLToPath(import.meta.url)), "..", "factory");
const TOOLS = ["opencode", "claude", "codex", "gemini", "pi"];

// ---------- args ----------
const argv = process.argv.slice(2);
if (argv[0] !== "init") {
  console.log(`HackVenture Software Factory

Usage:
  hackventure-factory init [dir] [--tool <list>] [--force] [--dry-run]

  dir        target project folder (default: current folder)
  --tool     comma-separated: ${TOOLS.join(", ")}, or "all" (default: opencode)
  --force    overwrite existing files
  --dry-run  show what would be written, write nothing

Examples:
  hackventure-factory init --tool opencode
  hackventure-factory init --tool opencode,codex,pi
  hackventure-factory init --tool all`);
  process.exit(argv[0] ? 1 : 0);
}
const flag = (name) => argv.includes(`--${name}`);
const toolIdx = argv.indexOf("--tool");
const toolArg = toolIdx > -1 ? argv[toolIdx + 1] ?? "" : "opencode";
const positional = argv.slice(1).filter((a, i, all) => !a.startsWith("--") && all[i - 1] !== "--tool");
const target = resolve(positional[0] ?? ".");
const force = flag("force");
const dry = flag("dry-run");

let tools = toolArg === "all" ? [...TOOLS] : toolArg.split(",").map((t) => t.trim()).filter(Boolean);
tools = tools.flatMap((t) => (t === "both" ? ["opencode", "claude"] : [t]));
const unknown = tools.filter((t) => !TOOLS.includes(t));
if (unknown.length || !tools.length) { console.error(`Unknown --tool value: ${unknown.join(", ") || "(empty)"}. Use ${TOOLS.join(", ")} or all.`); process.exit(1); }
const has = (t) => tools.includes(t);

// ---------- file helpers ----------
const report = { written: [], skipped: [] };
function write(rel, content) {
  const dest = join(target, rel);
  if (existsSync(dest) && !force) { report.skipped.push(rel); return; }
  report.written.push(rel);
  if (dry) return;
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, content);
}
function copy(srcAbs, rel) {
  const dest = join(target, rel);
  if (existsSync(dest) && !force) { report.skipped.push(rel); return; }
  report.written.push(rel);
  if (dry) return;
  mkdirSync(dirname(dest), { recursive: true });
  copyFileSync(srcAbs, dest);
}
const walk = (dirAbs) => readdirSync(dirAbs).flatMap((n) => {
  const p = join(dirAbs, n);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
function copyTree(srcDir, destRel) {
  for (const f of walk(join(KIT, srcDir))) copy(f, join(destRel, relative(join(KIT, srcDir), f)));
}
const kitFile = (rel) => readFileSync(join(KIT, rel), "utf8");

// ---------- source parsing ----------
function splitFrontmatter(text) {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { fm: {}, body: text };
  const fm = {};
  for (const line of m[1].split("\n")) {
    const kv = line.match(/^([a-zA-Z_-]+):\s*(.*)$/);
    if (kv) fm[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
  }
  return { fm, body: m[2] };
}
const agents = walk(join(KIT, "agents")).map((f) => ({ name: basename(f, ".md"), ...splitFrontmatter(readFileSync(f, "utf8")) }));
const commands = walk(join(KIT, "commands")).map((f) => ({ name: basename(f, ".md"), ...splitFrontmatter(readFileSync(f, "utf8")) }));

// Lines like  !`git status`  run a shell command in OpenCode/Claude. Other tools get an instruction instead.
const shellToInstruction = (body) => body.replace(/!`([^`]+)`/g, "(run `$1` and read the output)");

// How a command hands work to a role, per tool.
function rolePrefix(agent, tool) {
  if (!agent) return "";
  const roleDoc = `.factory/agents/${agent}.md`;
  if (agent === "foreman") return `Act as the factory foreman (role: ${roleDoc}).\n\n`;
  if (tool === "claude") return `Use the \`${agent}\` subagent for this task.\n\n`;
  if (tool === "gemini") return `Delegate this to the \`${agent}\` subagent.\n\n`;
  if (tool === "codex") return `Spawn the \`${agent}\` agent for this task (or take on the role in ${roleDoc}).\n\n`;
  return `For this task, take on the role described in ${roleDoc}.\n\n`; // pi: no subagents
}
const tomlLiteral = (s) => {
  if (s.includes("'''")) throw new Error("Text contains ''' and cannot be a TOML literal string");
  return `'''\n${s}'''`;
};
const CLAUDE_MODEL = { "eachlabs/foreman": "sonnet", "eachlabs/strong": "opus", "eachlabs/coder": "sonnet", "eachlabs/reviewer": "sonnet", "eachlabs/fast": "haiku" };

// ---------- install ----------
console.log(`Installing HackVenture Factory into ${target}\nTools: ${tools.join(", ")}${dry ? " (dry run)" : ""}\n`);
if (!dry) mkdirSync(target, { recursive: true });

// 1. Shared core (every tool)
const kitRules = kitFile("AGENTS.md");
const agentsMd = join(target, "AGENTS.md");
if (existsSync(agentsMd) && readFileSync(agentsMd, "utf8") !== kitRules && !force) {
  write("AGENTS.factory.md", kitRules);
  console.log("! AGENTS.md already exists: factory rules written to AGENTS.factory.md. Merge them by hand.\n");
} else {
  copy(join(KIT, "AGENTS.md"), "AGENTS.md");
}
copy(join(KIT, "factory.config.yaml"), "factory.config.yaml");
copyTree("templates", ".");
copyTree("ci", ".factory/ci");
copyTree("scripts", ".factory/scripts");
copyTree("hooks", ".factory/hooks");
copyTree("dashboard", ".factory/dashboard");
copyTree("agents", ".factory/agents"); // role docs any tool can read
copyTree("skills", ".agents/skills");  // read by OpenCode, Codex, Gemini CLI and pi

// Model list used by the check and CI review scripts (the OpenCode config doubles as the source).
if (!has("opencode")) copy(join(KIT, "opencode.jsonc"), ".factory/opencode.jsonc");

// 2. OpenCode
if (has("opencode")) {
  copy(join(KIT, "opencode.jsonc"), "opencode.jsonc");
  copyTree("agents", ".opencode/agents");
  copyTree("commands", ".opencode/commands");
  copyTree("plugins", ".opencode/plugins");
  write(".opencode/package.json", JSON.stringify({ private: true, dependencies: { "@opencode/plugin": "^2.5.1" } }, null, 2) + "\n");
}

// 3. Claude Code
if (has("claude")) {
  copyTree("skills", ".claude/skills"); // Claude Code only reads .claude/skills
  for (const a of agents) {
    if (a.name === "foreman") continue; // the main session is the foreman
    const fm = ["---", `name: ${a.name}`, `description: ${JSON.stringify(a.fm.description ?? a.name)}`];
    if (CLAUDE_MODEL[a.fm.model]) fm.push(`model: ${CLAUDE_MODEL[a.fm.model]}`);
    if (a.name === "reviewer") fm.push("tools: Read, Grep, Glob, Bash");
    write(`.claude/agents/${a.name}.md`, [...fm, "---", ""].join("\n") + a.body);
  }
  for (const c of commands) {
    const fm = ["---", `description: ${JSON.stringify(c.fm.description ?? "")}`];
    if (c.body.includes("!`")) fm.push("allowed-tools: Bash(git:*), Bash(cat:*), Bash(ls:*), Bash(grep:*), Bash(head:*)");
    write(`.claude/commands/${c.name}.md`, [...fm, "---", ""].join("\n") + rolePrefix(c.fm.agent, "claude") + c.body);
  }
  write("CLAUDE.md", "@AGENTS.md\n@PROGRESS.md\n@DECISIONS.md\n@RUN.md\n@factory.config.yaml\n@.factory/agents/foreman.md\n\n" +
    "The main session is the factory **foreman**: delegate to the subagents in .claude/agents.\n");
  write(".claude/settings.json", JSON.stringify({
    hooks: { PreToolUse: [{ matcher: ".*", hooks: [{ type: "command", command: 'node "$CLAUDE_PROJECT_DIR/.factory/hooks/guard.mjs"' }] }] },
  }, null, 2) + "\n");
}

// 4. Codex
if (has("codex")) {
  for (const a of agents) {
    if (a.name === "foreman") continue;
    write(`.codex/agents/${a.name}.toml`, [
      `name = ${JSON.stringify(a.name)}`,
      `description = ${JSON.stringify(a.fm.description ?? a.name)}`,
      `developer_instructions = ${tomlLiteral(a.body)}`,
      "",
    ].join("\n"));
  }
  // Codex has no project slash commands: each factory command becomes a skill ($factory-<name>).
  for (const c of commands) {
    write(`.agents/skills/factory-${c.name}/SKILL.md`, [
      "---",
      `name: factory-${c.name}`,
      `description: ${JSON.stringify(`Factory command /${c.name}: ${c.fm.description ?? ""}. Use when the user asks for ${c.name} or types $factory-${c.name}.`)}`,
      "---",
      "",
      rolePrefix(c.fm.agent, "codex") + shellToInstruction(c.body).replaceAll("$ARGUMENTS", "the user's request"),
    ].join("\n"));
  }
  write(".codex/hooks.json", JSON.stringify({
    hooks: { PreToolUse: [{ matcher: ".*", hooks: [{ type: "command", command: "node .factory/hooks/guard.mjs", timeout: 30 }] }] },
  }, null, 2) + "\n");
  copyTree("adapters/codex", ".factory/adapters/codex");
}

// 5. Gemini CLI
if (has("gemini")) {
  write(".gemini/settings.json", JSON.stringify({
    context: { fileName: ["AGENTS.md", "GEMINI.md"] },
    hooks: { BeforeTool: [{ matcher: ".*", hooks: [{ type: "command", name: "factory-guard", command: "node $GEMINI_PROJECT_DIR/.factory/hooks/guard.mjs" }] }] },
  }, null, 2) + "\n");
  for (const a of agents) {
    if (a.name === "foreman") continue;
    write(`.gemini/agents/${a.name}.md`, ["---", `name: ${a.name}`, `description: ${JSON.stringify(a.fm.description ?? a.name)}`, "---", ""].join("\n") + a.body);
  }
  for (const c of commands) {
    const prompt = rolePrefix(c.fm.agent, "gemini") + c.body.replace(/!`([^`]+)`/g, "!{$1}").replaceAll("$ARGUMENTS", "{{args}}");
    write(`.gemini/commands/${c.name}.toml`, `description = ${JSON.stringify(c.fm.description ?? "")}\nprompt = ${tomlLiteral(prompt)}\n`);
  }
  copyTree("adapters/gemini", ".factory/adapters/gemini");
}

// 6. pi
if (has("pi")) {
  for (const c of commands) {
    write(`.pi/prompts/${c.name}.md`, ["---", `description: ${JSON.stringify(c.fm.description ?? "")}`, "---", ""].join("\n") +
      rolePrefix(c.fm.agent, "pi") + shellToInstruction(c.body));
  }
  copy(join(KIT, "adapters/pi/factory-guard.ts"), ".pi/extensions/factory-guard.ts");
  copyTree("adapters/pi", ".factory/adapters/pi");
}

// 7. .gitignore: secrets never get committed
const gi = join(target, ".gitignore");
const needed = [".env", ".env.*", "!.env.example", "node_modules/", ".factory/run/"];
const current = existsSync(gi) ? readFileSync(gi, "utf8") : "";
const missing = needed.filter((l) => !current.split("\n").includes(l));
if (missing.length) {
  report.written.push(`.gitignore (+${missing.length} lines)`);
  if (!dry) appendFileSync(gi, (current && !current.endsWith("\n") ? "\n" : "") + "# HackVenture Factory\n" + missing.join("\n") + "\n");
}

// ---------- summary ----------
console.log(`Written: ${report.written.length} files`);
if (report.skipped.length) console.log(`Skipped (already exist, use --force to overwrite): ${report.skipped.length}`);
const start = { opencode: "opencode", claude: "claude", codex: "codex", gemini: "gemini", pi: "pi" };
const cmdHint = has("codex") && tools.length === 1 ? "$factory-prototype <your idea>" : "/prototype <your idea>";
console.log(`
Next steps:
  1. Set your key:   export EACHLABS_API_KEY=...   (never commit it)
  2. Check models:   node .factory/scripts/check-models.mjs
  3. Start:          ${tools.map((t) => start[t]).join("  |  ")}
  4. Then run:       ${cmdHint}
${has("codex") ? "\n  Codex: trust the project to load agents + hooks. Eachlabs setup: .factory/adapters/codex/README.md" : ""}${has("gemini") ? "\n  Gemini CLI: uses Gemini models only. See .factory/adapters/gemini/README.md" : ""}${has("pi") ? "\n  pi: add Eachlabs models to ~/.pi/agent/models.json. See .factory/adapters/pi/README.md" : ""}
`);
