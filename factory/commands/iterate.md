---
description: "Add features or changes to a product that already works (also starts by itself when the team asks for changes at gate 2): size, build fast, never break what works, then ask again"
agent: foreman
---
Iterate on the existing product. Requested changes: $ARGUMENTS

Specs so far (RUN.md and PROGRESS.md are already loaded as instructions):
!`ls specs 2>/dev/null`

You are running an **iteration**: the product works and the team wants more. In autopilot this
starts by itself whenever the team asks for changes or features at GATE 2; they do not need to type
`/iterate`. The goal: add value fast and cheaply, without breaking what already works.

## 0. Preconditions
- Apply any change in the team's data preference to RUN.md and the builder task. Reuse selected
  samples for unrelated changes. Only search for a dataset if requested for this task.
- There must be a working product (RUN.md has stage 4 Verify ticked, or the app was shipped). If not,
  the first version comes from the autopilot protocol.
- If an autopilot run is still mid-build (not at a gate), finish that first, so two runs never edit
  the same code.
- Before the first deploy, iterate on the current branch. After a deploy (`shipped`), create
  `iterate/<n>-<slug>` from `main`, where `<n>` is the next iteration number in RUN.md.
- Start the cost guard: `node .factory/scripts/cost.mjs start iterate` (budget `iterate_budget_usd`).
  If it cannot read the balance, write "cost guard off" in RUN.md and continue.
- If `autonomy.feature_freeze` has passed, only **S** items (below) are allowed. Escalate anything
  bigger unless the team wrote "after freeze".

## 1. No request? Propose, then stop
If `$ARGUMENTS` is empty, propose the **3 best next features** and stop for the team to pick. Rank by
*impact on the demo and the efficiency number* ÷ *effort*, one line each: what the jury would see, size.

## 2. Size every request
Split the request into items. For each item decide:

| Size | Examples | What happens |
|---|---|---|
| **S** tweak or bug | copy, layout, a missing filter, a wrong number, a crash | One `builder` task, no spec, no reviewer. A bug starts with a failing test. |
| **M** feature | a new screen, an export, a new chart, a new calculation | A few lines of acceptance criteria in RUN.md (no separate spec file, no spec review), then builder task(s). |
| **L** risky | new platform, login or payments, a real external API, changing the data model everywhere | Do not build. Ask the team: a smaller M version, or a prototype first. |

Keep the total under `autonomy.iterate_max_tasks` build tasks; put the rest under "Not this
iteration" in RUN.md. Log decisions in DECISIONS.md as `[autopilot]`.

## 3. Build
- Start the builder tasks for items that touch different files **in the same message** (parallel);
  items that share files go one after another. Each builder runs `checks.fast` and its own tests.
- New or changed efficiency calculations get a unit test.
- **Review only M items**, with **one** `reviewer` call for all of them at the end of the iteration
  (a verdict per item). Fix CHANGES REQUESTED (max `review_rounds`). S items need no review.
- Run `node .factory/scripts/cost.mjs check` after the build (exit 1: drop the lowest-ranked items;
  exit 2: stop and escalate). Commit each finished item with a message that names the iteration.

## 4. Do not break what works
- `node .factory/scripts/run-checks.mjs` must be green (it runs test, lint and build at the same time).
- Restart `checks.dev` if needed and run `node .factory/scripts/smoke.mjs <checks.url> "<checks.smoke_text>"`.
- If `.factory/demo/steps.json` exists, also run `node .factory/scripts/demo.mjs --no-browser`: every
  step that passed before must still pass. A regression is a blocker: fix it first.
- If an item changes a number the demo shows, never change the number just to keep a pitch true;
  note the old and new value in the RUN.md log.

## 5. Report and ask again (GATE 2)
- Add the iteration under `## Iterations` in RUN.md: number, title, items with sizes, status. Tick
  `5. Iterate`, set `**Stage:** iteration <n>` and `**Waiting for:** GATE 2`.
- Tell the team in a few lines what is new and where to see it (`<checks.url>`), then ask:
  **more changes, or deploy?** **Stop.**

**Never** deploy (that needs the team's explicit yes, see stage 6 of the autopilot protocol), push to
`main`, or remove an existing feature unless the team asked for it.

In manual mode (`autonomy.mode: manual`), do steps 0–2 only, then tell the team to run `/build`.
