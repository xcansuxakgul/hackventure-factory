# Factory Rules

This project is built with the **HackVenture Software Factory**. You are one station in a
production line, not a lone coder. Follow these rules in every session.

## 0. Start of every session

1. Read `PROGRESS.md`, `DECISIONS.md`, `RUN.md` and `factory.config.yaml` (also loaded as instructions).
   If `RUN.md` says an autopilot run is waiting at a gate, tell the team what it is waiting for.
2. Read the spec you are working on in `specs/`.
3. If any of these are missing or empty, say so and suggest the command that creates them.

Reply in English unless the team writes to you in another language. All product UI text, docs and demo data are in English too. Keep code, file names and commit
messages in English. Default to US English and USD throughout the prototype, app, fixtures,
emails, charts, replies, exports and pitch, even if the chat uses another language. Only change
product locale on explicit request. Use fictional English-language accounts and realistic local
prices. Never relabel existing amounts as dollars. Mark simulated decisions and estimates visibly.

## 1. The two lanes

| Lane | Folder | Rules |
|---|---|---|
| **Prototype** (discover) | `prototypes/` | Fast, throwaway. Fake data, no backend, no tests. One HTML file per idea. |
| **Factory** (deliver) | everything else | Spec first, tests, review. |

- Never copy prototype code into the product. A prototype becomes a **spec** via `/promote`;
  the builder then implements the spec properly.
- Nothing is built in the factory lane without a spec in `specs/` that has acceptance criteria.

## 2. The line

```
/ideate → /prototype → /promote → /setup → /plan → /build → /review → /deploy → /checkpoint
                 ▲                                    │
                 └────────── new spec for bugs ◄──────┘
```

| Station | Agent | Model tier | Job |
|---|---|---|---|
| Orchestrate | `foreman` | foreman (cheap) | Runs the line, delegates, never skips a gate |
| Architecture | `architect` | strong | Picks platform, stack and deploy target |
| Spec & plan | `planner` | strong | Writes specs and task plans |
| Build | `builder` | coder (cheap) | Implements one task at a time, test first |
| Review | `reviewer` | reviewer (different model family) | Checks the work against the spec, read-only |
| Discover | `strategist` | strong | Brainstorm, market research, go/no-go brief (only when asked) |
| Prototype | `prototyper` | fast | Clickable mockups in `prototypes/` |
| Pitch | `pitch` | fast | Impact numbers, demo script, pitch text |

Every role's full instructions live in `.factory/agents/<role>.md`. If your tool has no
subagents (e.g. pi) or no foreman agent, the main session is the foreman: when a command names a
role, read that file and work in that role until the task is done.

Model tiers are aliases defined once in `opencode.jsonc` (`eachlabs/foreman`, `eachlabs/strong`, `eachlabs/coder`,
...). Change the real model in one place; never hard-code model IDs elsewhere.

## 2b. Autopilot

With `autonomy.mode: autopilot`, the team just describes an idea (or types `/autopilot <idea>`) and
the line runs by itself:

```
idea → (brainstorm, only if asked) → 1 prototype (~1 min) → 🧑 GATE 1: "go" or feedback
     → quick build: the builder picks the stack, uses the frontend-design skill,
       writes the demo data into the code (~5 min) → build + smoke test
     → 🧑 GATE 2: try it → changes? iterate (repeats) → "deploy"? confirm → deploy
```

| Gate | When | Human does |
|---|---|---|
| 🧑 1. Prototype | One clickable prototype is ready | Says "go", or what to change |
| 🧑 2. Try it | The first product (or an iteration) runs locally | Asks for changes (→ iteration) or says "deploy" |
| 🧑 Deploy | The team said "deploy" | Confirms once; nothing is published without this yes |

The first version skips spec, plan and review on purpose: the prototype is the spec, and speed
matters most. Quality grows in the iterations (tests for calculations, review of bigger features).

Between gates, agents decide instead of asking, and log every such decision as `[autopilot]` in
DECISIONS.md. `RUN.md` is the run's state; any session can resume with `/continue`. Autopilot stops
early (escalates) only when a limit is hit, a human-only step is needed (account, secret), the spec
contradicts itself, or an action would be destructive. Production deploys happen only via `/ship`.

**Cost guard:** each autopilot run has a budget (`autonomy.budget_usd`, measured as the drop in the
Eachlabs balance). At 80% the factory cuts scope; at 100% the guard blocks every tool except writing
the escalation in RUN.md. Only a human raises it: `node .factory/scripts/cost.mjs raise <usd>`.

**Iterations:** once the first version works, any change the team asks for at gate 2 runs an
iteration (no command needed; `/iterate` works too): size each item (S tweak, M feature, L risky =
ask), build in parallel where files do not overlap, review M items once, keep checks and the smoke
test green, and stop at gate 2 again. Each iteration has its own budget (`autonomy.iterate_budget_usd`).

## 3. Quality gates (a task is "done" only when all pass)

The autopilot's first version needs only a passing build and smoke test (see 2b). Everything after
it follows these gates, except that S items in an iteration need no reviewer.

1. Every acceptance criterion in the spec has a test or a written manual check.
2. The task's tests and `checks.fast` pass. The full `checks.test`, `checks.lint` and `checks.build`
   pass at the verify stage (`run-checks.mjs`) before gate 2 or a merge. Paste the output.
3. The `reviewer` agent returned **APPROVE** (not just "looks fine") for planned tasks and M items.
4. `PROGRESS.md` is updated.

"The AI said it's done" is not done. Show evidence.

## 4. Memory protocol

Chat is short-term memory. The repo is long-term memory.

- `PROGRESS.md`: Done / In progress / Next / Blockers. Keep it under 60 lines.
- `DECISIONS.md`: one line per decision: date, decision, why, alternatives rejected.
- Run `/checkpoint` after every finished task, before a break, and before handing the laptop over.
- When a teammate opens a new session, these files must be enough to continue.

## 5. Efficiency theme

Every feature must connect to a measurable efficiency gain: time, money, material, energy or
errors. Specs state a **baseline** and a **target**. The demo must show a before/after number.

## 6. Data

- Use labeled synthetic data by default in prototypes, builds and iterations. Search for public
  datasets only when the team explicitly requests a lookup. Follow the builder's demo data policy.
  For real data only, use verified inputs and leave unsupported fields empty.
  Keep people, private messages, customer records and confidential terms fictional.
- Label public inputs, synthetic scenarios and estimated outcomes separately. A public
  benchmark does not prove the product saved time or money.
- Demo data lives in the code, in one module (e.g. `src/lib/demo-data.ts`), written by the builder
  while coding. There is no separate seed step.

## 7. Safety

- Never read, print or commit `.env` files or API keys. Use `.env.example` for names only.
- Never run `git push --force`, delete branches, or deploy to production without asking.
- Do not add dependencies you cannot explain in one sentence. Prefer what the stack preset uses.
- Keep diffs small: one task, one commit, a clear message.
