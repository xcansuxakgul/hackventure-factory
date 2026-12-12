# Release report: <project> <version>

_Written by autopilot before GATE 2. A human reads this, opens the preview, then runs `/ship`
or `/continue <changes>`._

**Preview URL:** <url> · **Branch:** <branch> · **Date:** <date>

<!-- /iterate adds an "## Iteration <n>: <title>" section here, above the headline: what's new,
     screenshots, Numbers that changed, Not this iteration, review verdict, checks, cost. -->

## Headline
<One sentence from /impact: the efficiency gain, with unit and period.>

## What was built
- <spec> → <what it does, in user language>

## Acceptance criteria
| Spec | Criterion | Evidence |
|---|---|---|
| 01 | AC1 ... | ✅ test `...` / smoke test / screenshot |

## Checks
- Tests: <passed/failed counts> · Lint: <ok> · Build: <ok> · Smoke test: <url → ok>
  (from `.factory/run/checks.json`)

## Demo check
<READY / NOT READY from `.factory/demo/DEMO-CHECK.md`> · pitch numbers matching: <x/y> · video: `.factory/demo/video/demo.webm`

![main screen](.factory/demo/screenshots/01-<name>.png)

## Cost
<spent> of <budget> USD (`node .factory/scripts/cost.mjs status`)

## Reviewer verdict
<APPROVE / CHANGES REQUESTED, with the reviewer's must-fix list>

## Decisions made without a human (`[autopilot]`)
- <assumption or choice> - <why>

## Please check by hand
- [ ] Open the preview, click the demo path: <steps>
- [ ] Do the numbers on screen look believable?
- [ ] Anything faked or out of scope that the pitch must not claim?

## Demo path (90 seconds)
1. ...
