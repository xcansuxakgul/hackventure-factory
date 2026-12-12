---
description: "Add features or changes to a product that already works: size it, spec it, build it without breaking the demo, then stop at gate 2"
agent: foreman
---
Iterate on the existing product. Requested changes: $ARGUMENTS

Current state:
!`cat RUN.md 2>/dev/null`
!`cat PROGRESS.md 2>/dev/null`
!`ls specs 2>/dev/null`

You are running an **iteration**: the product already works and the team wants more. The goal is to
add value without breaking what already works, and above all without breaking the demo.

## 0. Preconditions
- There must be a working product: app code exists and RUN.md says `shipped` or waits at gate 2, or
  PROGRESS.md shows built features. If not, stop: the first version comes from `/autopilot` or the line.
- If an autopilot run is still mid-build (not at a gate, not shipped), stop and tell the human to use
  `/continue <changes>` instead, so two runs never edit the same code.
- If RUN.md waits at gate 2 (not shipped yet), iterate on the current branch. Otherwise create
  `iterate/<n>-<slug>` from `main`, where `<n>` is the next iteration number in RUN.md.
- Start the cost guard: `node .factory/scripts/cost.mjs start iterate` (budget `iterate_budget_usd`).
  If it cannot read the balance, write "cost guard off" in RUN.md and continue.
- If `autonomy.feature_freeze` has passed, only **S** items (below) are allowed. Escalate anything
  bigger unless the human wrote "after freeze" in the request.

## 1. No request? Propose, then stop
If `$ARGUMENTS` is empty, propose the **3 best next features** and stop for the human to pick (reply
with `/iterate <choice>`). Draw them from PRODUCT-BRIEF.md ("later" items), IDEAS.md, reviewer
follow-ups and DEMO-CHECK.md. Rank by *impact on the demo and the efficiency number* ÷ *effort*, and
give one line each: what the jury would see, size, risk.

## 2. Size every request
Split the request into items. For each item decide:

| Size | Examples | What happens |
|---|---|---|
| **S** tweak or bug | copy, layout, a missing filter, a wrong number, a crash | One task. A bug starts with a failing test. Note it in the existing spec's changelog. |
| **M** feature | a new screen, an export, a new chart, a new calculation | New mini spec `specs/NN-<slug>.md` from the template, then a plan. |
| **L** risky | new platform, login or payments, a real external API, changing the data model everywhere | Do not build. Escalate with 2 options: a smaller M version, or `/prototype` first. |

Order the items by impact ÷ effort. Keep the total under `autonomy.iterate_max_tasks` build tasks;
put the rest under "Not this iteration" in RUN.md. Log every decision in DECISIONS.md.

## 3. Protect what works (baseline)
Before changing code:
1. `node .factory/scripts/run-checks.mjs`. If it is already red, fix that first as an S item.
2. If `.factory/demo/steps.json` exists, run `node .factory/scripts/demo.mjs --no-browser` (or with a
   browser if Playwright is installed) against the local app. This is the **demo baseline**.
3. Record the baseline result in the RUN.md log.

## 4. Spec and plan (M items)
Delegate to `planner`: a mini spec with *current state → target* (number + unit) and testable
acceptance criteria, including **"existing demo path still passes"**. Delegate a spec review to
`reviewer`. Then `planner` writes `specs/NN-<slug>.plan.md`. `locked: true` stays true: an iteration
does not change the platform or stack. If an item needs a new dependency, record why in DECISIONS.md.

## 5. Build loop
Same as the autopilot build loop: `builder` does one task at a time (test first), `reviewer` checks
it, up to `review_rounds` rounds, `task_retries` attempts. Run `node .factory/scripts/cost.mjs check`
after every task (exit 1: cut the lowest-ranked items; exit 2: stop and escalate). Commit after each
approved task with a message that names the iteration.

## 6. Numbers on screen
If an item changes a number the pitch or demo shows (OEE, hours saved, TL saved, ...):
- never change the number in the code or seed data just to keep the pitch true;
- update the expected value in `.factory/demo/steps.json`, and add the new value to RELEASE.md
  under "Numbers that changed" so the `pitch` agent and the humans see it.

## 7. Verify, preview, release
1. `node .factory/scripts/run-checks.mjs` must be green.
2. Run the demo check again. Every baseline step must still pass. A regression is a blocker: fix it
   before anything else. Add steps for the new feature to `steps.json` (click it, check its number).
3. Preview deploy (if `preview_deploy: true`), smoke test, then the **/demo-check** flow on the preview
   to refresh screenshots and video.
4. Update RELEASE.md: add a section **"Iteration <n>: <title>"** at the top with what's new,
   screenshots of the new feature, "Numbers that changed", "Not this iteration", the reviewer's
   verdict, checks and cost (`cost.mjs status`).

## 8. RUN.md and gate 2
- Add the iteration under `## Iterations` in RUN.md: number, title, branch, items with their sizes,
  status. Keep the earlier iterations.
- During the run, untick stages 2, 5, 6, 7, 8 and 9 and tick them again as you go, so the dashboard
  shows the line moving. Set `**Stage:** iteration <n> · <current stage>`.
- When done, set `**Waiting for:** GATE 2` and stop. The human reviews RELEASE.md and the preview, then
  `/ship` (merge + production) or `/continue <changes>`.

**Never** deploy to production, push to `main`, or remove an existing feature without the human
asking for it in this request.

In manual mode (`autonomy.mode: manual`), do steps 0–4 only, then tell the team to run `/build`.
