# Autopilot run

_Written by `/autopilot`. The factory's state machine: any session can resume from here with `/continue`._

**Idea:** –
**Stage:** not started
**Waiting for:** –
**Branch:** –
**Preview URL:** –
**Cost:** see the dashboard (`node .factory/scripts/dashboard.mjs`) or `node .factory/scripts/cost.mjs status`

## Stages
- [ ] 0. Discover (IDEAS.md, PRODUCT-BRIEF.md)
- [ ] 1. Prototypes                    → 🧑 GATE 1: pick a prototype (`/continue <file> [feedback]`)
- [ ] 2. Spec (self-reviewed)
- [ ] 3. Setup (platform decided)
- [ ] 4. Seed data
- [ ] 5. Plan
- [ ] 6. Build + review loop
- [ ] 7. Verify (checks + smoke test)
- [ ] 8. Preview deploy
- [ ] 9. Release report (`RELEASE.md`)   → 🧑 GATE 2: review, then `/ship` or `/continue <changes>`

## Iterations
_Added by `/iterate`: number · title · branch · items (S/M) · status. Newest first._

## Log
_Newest first: time · stage · what happened · evidence._

## Escalations
_Things autopilot could not solve within its limits. A human answers with `/continue <answer>`._
