/**
 * HackVenture Factory guard: pi extension.
 * Blocks agents from reading or editing .env files (except .env.example), from force pushing, and,
 * during an autopilot run whose Eachlabs budget is used up, from anything except reading and
 * writing RUN.md (cost guard). Loaded from .pi/extensions/ after you trust the project.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent"
import { spawnSync } from "node:child_process"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"

const ENV_FILE = /(^|[\s"'=\/\\])\.env(\.[\w-]+)?(?=$|[\s"'\/\\;|&)])/g
const COST_EVERY_MS = 60_000

export default function (pi: ExtensionAPI) {
  const root = process.cwd()
  let lastCost = 0
  let overBudget = false

  pi.on("tool_call", async (event) => {
    const e = event as { input?: unknown; toolName?: string }
    const input = JSON.stringify(e.input ?? {})
    if ([...input.matchAll(ENV_FILE)].some((m) => !(m[2] ?? "").startsWith(".example"))) {
      return { block: true, reason: "[factory] Agents may not read or edit .env files. Use .env.example for variable names." }
    }
    if (/git\s+push\s+(.*\s)?(--force|-f)(\s|$|")/.test(input)) {
      return { block: true, reason: "[factory] No force pushes. Ask a human." }
    }

    const costFile = join(root, ".factory/run/cost.json")
    let active = false
    try {
      active = existsSync(costFile) && JSON.parse(readFileSync(costFile, "utf8")).active === true
    } catch {
      active = false
    }
    if (!active) return
    if (Date.now() - lastCost > COST_EVERY_MS) {
      lastCost = Date.now()
      const r = spawnSync(process.execPath, [join(root, ".factory/scripts/cost.mjs"), "check"], { cwd: root, timeout: 20_000 })
      overBudget = r.status === 2
    }
    const escalating = input.includes("RUN.md") || /read|grep|find|ls/i.test(e.toolName ?? "")
    if (overBudget && !escalating) {
      return {
        block: true,
        reason:
          "[factory] COST GUARD: this run's Eachlabs budget is used up. Write an escalation in RUN.md and stop. " +
          "A human can run `node .factory/scripts/cost.mjs raise 2`.",
      }
    }
  })
}
