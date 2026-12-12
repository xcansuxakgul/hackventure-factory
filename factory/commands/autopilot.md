---
description: "Autopilot: idea → prototypes → spec → setup → build → test → preview deploy, stopping only at the 2 human gates"
agent: foreman
---
Run the factory on autopilot for this idea:

$ARGUMENTS

Current state:
!`cat RUN.md 2>/dev/null`

Config:
!`cat factory.config.yaml 2>/dev/null`

If RUN.md shows a run in progress, do not start over: tell the team and suggest `/continue`.
Otherwise start a new run. Follow the **Autopilot protocol** in your role instructions exactly:
create a branch, fill RUN.md, then go stage by stage (discover → prototypes) until gate 1. Stop there.
