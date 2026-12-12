/**
 * HackVenture Factory guard: OpenCode V2 plugin.
 *
 * 1. Blocks agents from reading or editing .env files (second layer behind the
 *    permission rules in opencode.jsonc).
 * 2. After an agent edits a code file, runs `checks.fast` from factory.config.yaml
 *    (e.g. a type check) and appends any failure to the tool result, so the agent
 *    sees and fixes it right away.
 * 3. COST GUARD: during an autopilot run, checks the Eachlabs spend at most once a minute
 *    (.factory/scripts/cost.mjs) and blocks all work except reading and writing RUN.md
 *    once the run's budget is reached, so the agent can only escalate.
 * 4. Writes .factory/run/activity.json (which agent is using which tool) for the dashboard.
 *
 * Written against the OpenCode V2 plugin docs (Plugin.define, ctx.tool.hook).
 * Type-checked against @opencode/plugin 2.5.1. TODO(rehearsal): confirm in a live session that
 * the appended `result.content` note reaches the model.
 */
import { Plugin } from "@opencode/plugin"
import { exec, execSync } from "node:child_process"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const EDIT_TOOLS = new Set(["edit", "write", "patch", "multiedit", "apply_patch"])
const FILE_TOOLS = new Set([...EDIT_TOOLS, "read"])
const CODE_FILE = /\.(ts|tsx|js|jsx|mjs|cjs|py|json|css|html)$/i
const DEBOUNCE_MS = 15_000
const CHECK_TIMEOUT_MS = 90_000
const COST_EVERY_MS = 60_000
const READ_ONLY_TOOLS = new Set(["read", "glob", "grep", "list", "ls"])

function filePathOf(input: unknown): string {
  if (!input || typeof input !== "object") return ""
  const i = input as Record<string, unknown>
  const p = i.filePath ?? i.file_path ?? i.path ?? ""
  return typeof p === "string" ? p : ""
}

function isSecretEnvFile(p: string): boolean {
  const name = p.split(/[\\/]/).pop() ?? ""
  if (!name.startsWith(".env")) return false
  return !name.endsWith(".example")
}

function readFastCheck(root: string): string {
  const cfg = join(root, "factory.config.yaml")
  if (!existsSync(cfg)) return ""
  const m = readFileSync(cfg, "utf8").match(/^\s*fast:[ \t]*(?:"((?:[^"\\]|\\.)*)"|'((?:[^']|'')*)'|([^#\n]*))/m)
  if (!m) return ""
  if (m[1] != null) return m[1].replace(/\\(["\\])/g, "$1").trim()
  if (m[2] != null) return m[2].replace(/''/g, "'").trim()
  return (m[3] ?? "").trim()
}

export default Plugin.define({
  id: "hackventure-factory-guard",
  async setup(ctx) {
    const root = process.cwd()
    let lastRun = 0
    let lastCost = 0
    let overBudget = false

    const costActive = () => {
      try {
        return JSON.parse(readFileSync(join(root, ".factory/run/cost.json"), "utf8")).active === true
      } catch {
        return false
      }
    }
    const recordActivity = (agent: string, tool: string, file: string) => {
      try {
        mkdirSync(join(root, ".factory/run"), { recursive: true })
        writeFileSync(join(root, ".factory/run/activity.json"), JSON.stringify({ agent, tool, file, at: new Date().toISOString() }))
      } catch {
        /* dashboard data only */
      }
    }

    await ctx.tool.hook("execute.before", (event) => {
      const p = filePathOf(event.input)
      recordActivity(String(event.agent), event.tool, p)

      // Cost guard (only during an autopilot run).
      if (costActive()) {
        const now = Date.now()
        if (now - lastCost > COST_EVERY_MS) {
          lastCost = now
          // Speed: check in the background so the agent never waits on the balance API.
          // The result applies from the next tool call on (at most ~1 call late).
          exec("node .factory/scripts/cost.mjs check", { cwd: root, timeout: 20_000 }, (err) => {
            overBudget = (err as { code?: number } | null)?.code === 2
          })
        }
        const escalating = p.endsWith("RUN.md") || READ_ONLY_TOOLS.has(event.tool)
        if (overBudget && !escalating) {
          throw new Error(
            "[factory] COST GUARD: this run's Eachlabs budget is used up. Stop now: write an escalation in RUN.md " +
              "(Waiting for: ESCALATION, budget reached) and tell the team. A human can run " +
              "`node .factory/scripts/cost.mjs raise 2` to continue.",
          )
        }
      } else {
        overBudget = false
      }

      if (!FILE_TOOLS.has(event.tool)) return
      if (p && isSecretEnvFile(p)) {
        throw new Error(
          "[factory] Blocked: agents may not read or edit .env files. Use .env.example for variable names.",
        )
      }
    })

    await ctx.tool.hook("execute.after", (event) => {
      if (event.status !== "completed") return
      if (!EDIT_TOOLS.has(event.tool)) return
      const p = filePathOf(event.input)
      if (p && !CODE_FILE.test(p)) return

      const cmd = readFastCheck(root)
      const now = Date.now()
      if (!cmd || now - lastRun < DEBOUNCE_MS) return
      lastRun = now

      try {
        execSync(cmd, { cwd: root, stdio: "pipe", timeout: CHECK_TIMEOUT_MS })
      } catch (err) {
        const e = err as { stdout?: Buffer; stderr?: Buffer }
        const out = `${e.stdout ?? ""}${e.stderr ?? ""}`.trim().split("\n").slice(-30).join("\n")
        const note = `\n\n[factory] fast check failed (\`${cmd}\`). Fix this before continuing:\n${out}`
        // Append the failure to what the model reads back from the tool call.
        const content = event.result.content
        if (typeof content === "string") {
          event.result = { ...event.result, content: content + note }
        } else if (Array.isArray(content)) {
          event.result = { ...event.result, content: [...content, { type: "text", text: note }] }
        } else {
          console.error(note)
        }
      }
    })
  },
})
