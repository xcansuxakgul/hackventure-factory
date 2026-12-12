---
description: "Deploy: the team said deploy and confirmed. Checks, merge, deploy, smoke test, demo capture"
agent: foreman
---
The team asked to deploy. Notes: $ARGUMENTS

1. **Confirm first.** If the team has not yet said yes to a deploy in this conversation, ask once in one
   line ("Deploy <branch> to <preview|production> on <deploy target>? This publishes it.") and stop.
   The `/ship` command itself, or "yes" to that question, counts as the yes. Default to **production**
   unless the team asks for a preview link to test first.
2. `node .factory/scripts/run-checks.mjs` must be green. If red, do not deploy: fix it as an iteration and report.
3. If `deploy_commands` are empty, fill them from the presets in `.factory/agents/architect.md`. If the
   deploy needs a login, account or linking step, escalate: a human does that once.
4. Write a short `RELEASE.md` from `.factory/templates/RELEASE.md`: what the app does, the efficiency
   number, the demo path (the clicks), checks, iterations.
5. Production only: merge the run's branch (`autopilot/*` or `iterate/*`, from RUN.md) into `main`
   locally (or open/merge the PR if the team uses GitHub). Never force-push.
6. Deploy with `deploy_commands.production` (or `.preview`). If it fails twice, use `.fallback` and say so.
7. Smoke test the URL: `node .factory/scripts/smoke.mjs <url> "<smoke_text>"`.
8. Run the **/demo-check** flow against the URL for backup screenshots and video, and commit `.factory/demo/`.
9. In RUN.md tick `6. Deploy`, set the URL, `**Stage:** shipped` (or `preview deployed`) and
   `**Waiting for:** –`. After production, stop the cost guard (`node .factory/scripts/cost.mjs stop`)
   and log the final spend. Then run the /checkpoint flow and tell the team the URL.
