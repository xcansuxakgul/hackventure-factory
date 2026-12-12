---
description: Deploy using the target in factory.config.yaml (vercel, render, static, tunnel, ...)
---
Deploy the project. Extra instructions: $ARGUMENTS

Config:
!`cat factory.config.yaml 2>/dev/null`

1. Use `deploy_commands` from the config. If `deploy_commands.preview` is empty, stop and suggest `/plan` (the planner fills it).
2. Before deploying: run checks.test and checks.build. Do not deploy red builds.
3. Run `deploy_commands.preview`. Ask before `deploy_commands.production`.
4. After deploying, open the URL (or ask a human to) and check that the main screen and the efficiency number load.
5. Put the URL in PROGRESS.md. If the deploy fails twice, run `deploy_commands.fallback` and say so.
