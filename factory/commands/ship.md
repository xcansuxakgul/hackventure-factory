---
description: "Gate 2 passed: a human approved the release - merge, production deploy, final checkpoint"
agent: foreman
---
A human reviewed RELEASE.md and approved shipping. Notes: $ARGUMENTS

Current state:
!`cat RUN.md 2>/dev/null`

1. Confirm RUN.md is waiting at gate 2 and RELEASE.md exists. If not, stop and say what is missing.
2. Re-run `checks.test` and `checks.build`. If red, do not ship; go back to the build loop and report.
3. Merge the run's branch (`autopilot/*` or `iterate/*`, from RUN.md) into `main` (or open/merge the PR if the team uses GitHub).
4. Production deploy with `deploy_commands.production` from the config. This was explicitly approved by the `/ship` command.
5. Smoke test the production URL: `node .factory/scripts/smoke.mjs <url> "<smoke_text>"`.
6. Capture the production demo: `node .factory/scripts/demo.mjs --url <production url> --viewport 1280x720 --video`
   and commit `.factory/demo/` (backup screenshots and video for the jury).
7. In RUN.md set `**Stage:** shipped`, `**Waiting for:** –` and the production URL. Stop the cost guard:
   `node .factory/scripts/cost.mjs stop` and log the final spend. Then run the /checkpoint flow.
