# 🏭 HackVenture Software Factory

**Vibe to discover, factory to deliver.**

A hackathon-sized software factory for [OpenCode](https://opencode.ai), with adapters for Claude Code, Codex, Gemini CLI and pi.
Instead of one person prompting one chat, your team runs a production line: specs, specialist
agents on routed models, automatic checks, reviews, memory and one-command deploys.

Built for HackVenture 2026 (theme: efficiency in industry and finance) but works for any project.

## Quickstart (5 minutes)

```bash
mkdir my-idea && cd my-idea && git init
npx github:<org>/hackventure-factory init            # OpenCode (default)
# or: ... init --tool opencode,claude,codex,gemini,pi   # or --tool all
export EACHLABS_API_KEY=...                          # never commit it
node .factory/scripts/check-models.mjs               # are all models reachable?
opencode
```
Then, inside OpenCode, just describe your idea. The factory starts by itself.

## Autopilot (default)

```
"An app that helps a bakery plan its daily dough"         (or /autopilot <idea>)
   (brainstorm + market research only if you ask for them)
   → 1 clickable prototype (~1 min) ──► 🧑 GATE 1: say "go" or what to change
   → quick build: the builder picks the fastest fitting stack, designs with the frontend-design skill,
     writes the demo data into the code (~5 min) → build + smoke test
   ──► 🧑 GATE 2: try it on localhost
         "add a weekly chart"  → iteration: size → build in parallel → checks + smoke ──► GATE 2 again
         "deploy"              → the factory asks once → only after your yes: deploy + smoke + demo capture
```

The first version skips spec, plan and review on purpose: the prototype is the spec, and speed
matters most. Quality grows in the iterations: tests for calculations, one review of bigger
features, and checks that must stay green. Between the gates the factory decides instead of asking,
logs every decision as `[autopilot]` in `DECISIONS.md`, and keeps its state in `RUN.md` so any session
or teammate can resume. It stops early only when a limit in `factory.config.yaml` is hit or a human
is truly needed (an account, a secret, a contradiction). **It never deploys without your yes.**

Set `autonomy.mode: manual` to drive the line command by command instead.

### Where demo data comes from

The prototype and first build use labeled synthetic data by default. Teams can keep it,
supply their own non-sensitive sample, or request a public dataset at any stage. Approving
the prototype starts the build without a dataset search or an extra setup question.

When a team requests a search, the builder has up to two searches and one minute to verify
a small sample for offline use. If lookup fails, it labels the simulated data and explains
the fallback. “Real data only” leaves unsupported fields empty. To request a search, try this:

> Build a downtime planner. Look for machine downtime records on Kaggle, grouped by failure
> reason and shift. Use real data only. Show unavailable fields if the sample is incomplete.

The builder checks whether the original dataset is measured or simulated. It skips sources
that require sign-in or lack clear reuse terms. These are agent instructions. Web access
depends on your coding tool. No Kaggle account or API key is required to run the Factory.

### Cost guard
A cheap model stuck in a loop is autopilot's biggest risk, so every run has a budget:

```yaml
autonomy:
  budget_usd: 3        # max Eachlabs spend per autopilot run
  budget_warn_at: 0.8  # at 80% the factory cuts scope
```

Eachlabs exposes the account balance (`GET /v1/billing/balance`) but no per-request cost, so
`.factory/scripts/cost.mjs` measures **spend = balance at run start − balance now**. The foreman
checks it after every stage; the plugin/hooks check it at most once a minute and, once the
budget is used up, block every tool except writing the escalation into `RUN.md`. A human continues
with `node .factory/scripts/cost.mjs raise 2`. **Use one Eachlabs organization (API key) per team**:
with a shared balance, other teams' spend counts too (the guard then stops early, never late).

### Demo check, screenshots and video
`/demo-check` turns the demo path in `RELEASE.md` into `.factory/demo/steps.json` and runs
`.factory/scripts/demo.mjs`: it clicks through the app at projector size (1280x720), checks that
every number the pitch claims is on screen, records console errors, failed requests and slow steps,
and saves screenshots and a video to `.factory/demo/`. Autopilot runs it after a deploy (screenshots
go into `RELEASE.md`): the jury backup if the live demo fails.
Uses Playwright when installed (`npm i -D playwright && npx playwright install chromium`), otherwise
an HTTP-only check.

### Factory dashboard
```bash
node .factory/scripts/dashboard.mjs     # → http://localhost:4321, put it on the projector
```
![Factory dashboard](docs/dashboard.png)

Shows the production line with the station working right now (and which agent and tool), gate
status, escalations, cost against the budget, test/lint/build results, the preview URL, the demo
check and the latest screenshot. Reads `RUN.md` and `.factory/run/*.json`; no dependencies, works offline.
Styled with the each::labs design system (dark builders theme, Inter and Geist Mono bundled).

## The line (manual mode)

```
/prototype → /promote → /setup → /plan → /build → /review → /deploy → /checkpoint
 discover     spec       stack    tasks   builder   reviewer   ship      memory
```

| Command | Station | What happens |
|---|---|---|
| `/autopilot <idea>` | foreman | Runs everything below until a human gate (describing an idea in chat does the same) |
| `/continue <input>` | foreman | Resumes after a gate or escalation (a plain chat reply works too) |
| `/ship` | foreman | Deploy (asks once first): checks, merge, deploy, smoke test, demo capture |
| `/iterate [changes]` | foreman | Add features to a working product without breaking it (starts by itself when you ask for changes at gate 2); no arguments = propose the 3 best next features |
| `/demo-check` | pitch | Click through the demo path, check pitch numbers, screenshots + video |
| `/ideate <theme or idea>` | strategist (strong) | 15–20 ideas → market research → scorecard, ICE, council → `PRODUCT-BRIEF.md` |
| `/prototype <idea>` | prototyper (fast model) | 1 clickable HTML prototype in `prototypes/` in about a minute (more on request) |
| `/promote <file>` | planner (strong) | Winning prototype → efficiency spec with testable criteria |
| `/setup` | architect (strong) | Asks ≤5 questions, recommends web / PWA / data / mobile / desktop, records it after your yes; `/plan` adds the setup task |
| `/spec <feature>` | planner | New spec: baseline → target → Given/When/Then |
| `/plan <spec>` | planner | 3–10 small tasks (T0 scaffolds the project), parallel-safe ones marked; fills checks and deploy commands |
| `/build` | foreman → builder (cheap coder) → reviewer | Test-first build, then independent review, then commit |
| `/review` | reviewer (different model family) | Read-only verdict: APPROVE or CHANGES REQUESTED |
| `/deploy` | – | Runs `deploy_commands` from `factory.config.yaml`; tunnel fallback |
| `/checkpoint` | – | Updates `PROGRESS.md` + `DECISIONS.md` for hand-overs |

## What's inside

```
factory/
├── AGENTS.md               # factory rules: lanes, gates, memory, safety
├── opencode.jsonc          # Eachlabs provider, model aliases, compaction, permissions
├── factory.config.yaml     # platform, stack, deploy, CI level, check commands, team roles
├── agents/      (8)        # foreman, strategist, architect, planner, builder, reviewer, prototyper, pitch
├── commands/   (16)        # the line above
├── skills/      (6)        # discovery: idea-brainstorm, market-research, idea-evaluation
│                           # UI design: frontend-design, unslop
│                           # AI inside the product: eachlabs-decisions
├── plugins/factory-guard.ts  # OpenCode: blocks .env access, runs fast checks after edits
├── hooks/guard.mjs         # same guard as a hook for Claude Code, Codex, Gemini CLI
├── adapters/               # codex (provider example), gemini, pi (models.json, extension)
├── ci/                     # GitHub Actions per stack + AI PR review
├── scripts/                # check-models, ai-review, smoke, cost, run-checks, demo, dashboard, decide
├── dashboard/              # projector page for the factory
└── templates/              # RUN.md, RELEASE.md, PROGRESS.md, DECISIONS.md, specs/_TEMPLATE.md, prototypes/
```

About 50 small files, all readable Markdown or short scripts. The factory isn't magic; it's files
your team can read in 15 minutes and change.

## Model routing (cost reduction)

Agents use **aliases**, defined once in `opencode.jsonc` and routed through the
[Eachlabs LLM Router](https://docs.eachlabs.ai/llm-router/overview) (OpenAI-compatible, one key):

| Alias | Default model | Price in/out per 1M | Used by | Why |
|---|---|---|---|---|
| `eachlabs/foreman` | DeepSeek V4 Flash | $0.09 / $0.18 | foreman | Orchestration takes the most turns and tokens: keep it cheap and fast |
| `eachlabs/strong` | DeepSeek V4 Pro | $0.77 / $1.59 | architect, planner, strategist | A wrong spec wastes every hour after it; V4 Pro keeps planning cheap |
| `eachlabs/coder` | DeepSeek V4 Flash | $0.09 / $0.18 | builder | Most tokens are spent here, so use a cheap, fast code model (V4.1 Flash 1017 is cheaper at $0.02/$0.20 but ~6-10x slower per call) |
| `eachlabs/coder-fallback` | Qwen3 Coder Next | $0.12 / $0.80 | builder, if the coder is down | Another provider |
| `eachlabs/reviewer` | DeepSeek V4 Pro | $0.77 / $1.59 | reviewer, CI review | Cost choice. A different family catches more of the builder's blind spots: swap in `ergo` or `kimi` for a stricter review |
| `eachlabs/fast` | Claude Haiku 5.5 | $0.10 / $0.50 | prototyper, pitch, compaction | Throwaway or simple text work |

Eachlabs list prices on 12 Dec 2026; Eachlabs adds a 5.5% fee. **Presets** (in `opencode.jsonc`):
*classic* (Opus 5.5 · DeepSeek V4 Flash · GPT-6.2 Sol · Haiku 5.5), *budget* (DeepSeek V4 Pro · V4 Flash · Kimi K3.1 Pro · GPT-6 Luna) and *premium* (Claude Fable 5.2 ·
Sonnet 5.5 · GPT-6.3 Astra · Haiku 5.5). Keep the reviewer in a different family from the coder.

**Model menu:** `opencode.jsonc` also lists 23 popular models under short names, so anyone can
switch with `/models` or `opencode -m eachlabs/<name>`:

| Family | Names |
|---|---|
| Anthropic | `fable` (Fable 5.2), `opus` (Opus 5.5), `sonnet` (Sonnet 5.5), `haiku` (Haiku 5.5) |
| OpenAI | `astra` (GPT-6.3 Astra), `sol` (GPT-6.2 Sol), `luna` (GPT-6 Luna), `codex` (GPT-5.3-Codex) |
| Amazon | `ergo` (Amazon Ergo) |
| DeepSeek | `deepseek-pro` (V4 Pro), `deepseek-flash` (V4 Flash), `deepseek-flash-41` (V4.1 Flash 1017) |
| Moonshot | `kimi` (Kimi K3.1 Pro), `kimi-code` (Kimi K2.7 Code) |
| Z.ai | `glm` (GLM 5.1), `glm-flash` (GLM 5.3 Flash) |
| Qwen | `qwen-coder` (Qwen3 Coder Next), `qwen-plus` (Qwen3.7 Plus) |
| Google | `gemini` (Gemini 4 Neon), `gemini-flash` (Gemini 3.8 Flash) |
| Others | `grok` (Grok 4.7), `minimax` (MiniMax M3), `devstral` (Devstral 2) |

Any other OpenRouter model ID works too ([full list](https://docs.eachlabs.ai/llm-router/models)).
Change a role by editing one `modelID`, then run `node .factory/scripts/check-models.mjs`: it tests
tool calling (streaming and non-streaming) for the 5 roles. `--all` tests the whole menu,
`--model kimi` tests one.

## Decision models inside the product
Many efficiency ideas need the app itself to decide: approve this invoice, flag a duplicate,
route a maintenance ticket, rate a payment's risk, spot a defect in a photo. The
`eachlabs-decisions` skill teaches the agents to use the **Eachlabs Decisions API** for that:
one call with typed questions (`noul` yes/no probability, `choice` one of named options, `score`
on an ordered scale) returns numbers the app can branch on and show ("82% likely a duplicate"),
plus the exact cost of the call. The skill covers question design, thresholds, images, async
runs, errors, a fallback for the demo and TypeScript/Python helpers. Try it from the terminal:

```bash
node .factory/scripts/decide.mjs --models
node .factory/scripts/decide.mjs .factory/decisions/example.json
```
The Decisions API is in alpha at Eachlabs: wrap it in one module and keep a rule-based fallback.

## Memory

- **Auto-compaction** summarizes long sessions with the cheap model (`compaction` in `opencode.jsonc`).
- **Repo memory:** `PROGRESS.md`, `DECISIONS.md` and `factory.config.yaml` are loaded into every
  session as instructions, so they survive compaction, new sessions and teammate hand-overs.
  `/checkpoint` keeps them fresh.

## Review pipeline (3 levels, set `ci_level` in `factory.config.yaml`)

1. **Local:** plugin fast checks after edits + `/review` before every commit.
2. **CI:** `.factory/ci/ci-<stack>.yml` → `.github/workflows/ci.yml` (tests, lint, build).
3. **AI PR review:** `.factory/ci/ai-review.yml` posts the reviewer model's verdict on every PR.
   Needs the repo secret `EACHLABS_API_KEY`.

## Platforms and deploys

`/setup` recommends a platform from the idea. When unsure, it picks web (or PWA for phone users).
The planner then writes the setup task and the exact deploy commands for that target into the plan
and `factory.config.yaml`.

| Platform | Stack | Deploy | Support |
|---|---|---|---|
| web | Next.js | Vercel | ✅ tested path |
| pwa | Next.js + manifest | Vercel | ✅ |
| data | Streamlit | Render / Streamlit Cloud | ✅ |
| web | static HTML | GitHub Pages | ✅ |
| mobile | Expo | Expo Go (QR) | ⚠️ advanced |
| desktop | Electron | GitHub Release | ⚠️ advanced |
| any | – | tunnel (cloudflared/ngrok) | 🆘 fallback |

## Supported tools

`--tool` takes a comma-separated list or `all`: `init --tool opencode,codex,pi`.

| | OpenCode | Claude Code | Codex | Gemini CLI | pi |
|---|---|---|---|---|---|
| **Rules** | `AGENTS.md` | `CLAUDE.md` → imports `AGENTS.md` | `AGENTS.md` | `AGENTS.md` (via `.gemini/settings.json`) | `AGENTS.md` |
| **Commands** | `/prototype` … | `/prototype` … | skills: `$factory-prototype` … | `/prototype` … | `/prototype` … |
| **Agents** | 7, incl. foreman | 6 subagents, main session = foreman | 6 in `.codex/agents/` | 6 in `.gemini/agents/` | none: roles from `.factory/agents/` |
| **Skills** | `.agents/skills` | `.claude/skills` | `.agents/skills` | `.agents/skills` | `.agents/skills` |
| **Guard** (.env, force push) | plugin + permissions | hook | hook (trusted project) | hook (trusted project) | extension (trusted project) |
| **Eachlabs model routing** | ✅ per role, in project config | ❌ Claude models | ⚠️ user config, only if Eachlabs serves the Responses API | ❌ Gemini models | ⚠️ user `~/.pi/agent/models.json`, switch with `/model` |

So **OpenCode is the full factory**, including cost routing per role. The other tools get the same
rules, line, roles, skills, memory and guard, with each tool's own models. Setup notes per tool are
installed in `.factory/adapters/<tool>/README.md`.

Role instructions always live in `.factory/agents/`, so a tool without subagents can still work
station by station. With OpenCode plus Claude Code, OpenCode sees skills in both `.agents/skills`
and `.claude/skills`; the content is identical.

## Status and known gaps

This kit targets **OpenCode V2** config (`providers`, `permissions`, plural `agents/`, `commands/`,
`skills/`, `plugins/`). Items marked `TODO(rehearsal)` in the files need a check on a real setup:
exact Eachlabs model IDs, the compaction model override, and the plugin event fields.
See [docs/REHEARSAL-CHECKLIST.md](docs/REHEARSAL-CHECKLIST.md).

## Credits

Inspired by [ECC](https://github.com/affaan-m/ECC) (MIT), a much larger agent harness. The
`market-research` and `idea-evaluation` skills are adapted from ECC's `market-research`,
`product-lens` and `council` skills; their MIT license is in each skill's `LICENSE-ECC`. If you
liked this kit, explore ECC after the hackathon.

The UI design skills are included unmodified: `unslop` by Damir Sokolovsky
([heydamir/unslop](https://github.com/heydamir/unslop), CC BY 4.0) and `frontend-design` from
[anthropics/skills](https://github.com/anthropics/skills) (Apache 2.0).

MIT License.
