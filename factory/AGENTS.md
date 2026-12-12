# Factory Rules

This project is built with the **HackVenture Software Factory**. You are one station in a
production line, not a lone coder. Follow these rules in every session.

## 0. Start of every session

1. Read `PROGRESS.md`, `DECISIONS.md`, `RUN.md` and `factory.config.yaml` (also loaded as instructions).
   If `RUN.md` says an autopilot run is waiting at a gate, tell the team what it is waiting for.
2. Read the spec you are working on in `specs/`.
3. If any of these are missing or empty, say so and suggest the command that creates them.

Reply in the language the team writes in (often Turkish). Keep code, file names and commit
messages in English.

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
| Orchestrate | `foreman` | strong | Runs the line, delegates, never skips a gate |
| Architecture | `architect` | strong | Picks platform, stack and deploy target |
| Spec & plan | `planner` | strong | Writes specs and task plans |
| Build | `builder` | coder (cheap) | Implements one task at a time, test first |
| Review | `reviewer` | reviewer (different model family) | Checks the work against the spec, read-only |
| Discover | `strategist` | strong | Brainstorm, market research, go/no-go brief |
| Prototype | `prototyper` | fast | Clickable mockups in `prototypes/` |
| Pitch | `pitch` | fast | Demo data, impact numbers, pitch text |

Every role's full instructions live in `.factory/agents/<role>.md`. If your tool has no
subagents (e.g. pi) or no foreman agent, the main session is the foreman: when a command names a
role, read that file and work in that role until the task is done.

Model tiers are aliases defined once in `opencode.jsonc` (`eachlabs/strong`, `eachlabs/coder`,
...). Change the real model in one place; never hard-code model IDs elsewhere.

## 2b. Autopilot

With `autonomy.mode: autopilot`, `/autopilot <idea>` runs the whole line by itself and stops only at
two **human gates**:

| Gate | When | Human does |
|---|---|---|
| 🧑 1. Prototype | After discovery (`PRODUCT-BRIEF.md`) and the prototypes are built | Picks one (with feedback) → `/continue <file>` |
| 🧑 2. Release | After build, tests, smoke test, preview deploy and `RELEASE.md` | Reviews → `/ship` or `/continue <changes>` |

Between gates, agents decide instead of asking, and log every such decision as `[autopilot]` in
DECISIONS.md. `RUN.md` is the run's state; any session can resume with `/continue`. Autopilot stops
early (escalates) only when a limit is hit, a human-only step is needed (account, secret), the spec
contradicts itself, or an action would be destructive. Production deploys happen only via `/ship`.

**Cost guard:** each autopilot run has a budget (`autonomy.budget_usd`, measured as the drop in the
Eachlabs balance). At 80% the factory cuts scope; at 100% the guard blocks every tool except writing
the escalation in RUN.md. Only a human raises it: `node .factory/scripts/cost.mjs raise <usd>`.

**Iterations:** once a first version works, `/iterate <changes>` adds features without breaking it:
size each item (S tweak, M feature, L risky = escalate), record a test and demo baseline, spec and
plan M items, build and review, re-run the demo check (every baseline step must still pass), update
RELEASE.md with an "Iteration <n>" section, and stop at gate 2 again. Each iteration has its own
budget (`autonomy.iterate_budget_usd`) and branch `iterate/<n>-<slug>`. With no arguments, `/iterate`
proposes the 3 best next features and waits for the team to pick.

## 3. Quality gates (a task is "done" only when all pass)

1. Every acceptance criterion in the spec has a test or a written manual check.
2. `checks.test`, `checks.lint` and `checks.build` from `factory.config.yaml` pass. Paste the output.
3. The `reviewer` agent returned **APPROVE** (not just "looks fine").
4. `PROGRESS.md` is updated.

"The AI said it's done" is not done. Show evidence.

## 4. Memory protocol

Chat is short-term memory. The repo is long-term memory.

- `PROGRESS.md`: Done / In progress / Next / Blockers. Keep it under 60 lines.
- `DECISIONS.md`: one line per decision: date, decision, why, alternatives rejected.
- Run `/checkpoint` after every finished task, before a break, and before handing the laptop over.
- When a teammate opens a new session, these files must be enough to continue.

## 5. Efficiency theme (verimlilik)

Every feature must connect to a measurable efficiency gain: time, money, material, energy or
errors. Specs state a **baseline** and a **target**. The demo must show a before/after number.
Use `/impact` to turn results into a pitch line.

## 6. Data

- Use realistic **fake** data (generated by a seeded script). Never ask the team for real
  company or personal data. TL amounts, Turkish company and person names are fine and encouraged.
- Seed files live in `data/seed/` and are committed.

## 7. Safety

- Never read, print or commit `.env` files or API keys. Use `.env.example` for names only.
- Never run `git push --force`, delete branches, or deploy to production without asking.
- Do not add dependencies you cannot explain in one sentence. Prefer what the stack preset uses.
- Keep diffs small: one task, one commit, a clear message.
