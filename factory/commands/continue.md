---
description: Resume the autopilot after a human gate or an escalation (pick a prototype, answer a question, request changes)
agent: foreman
---
Resume the autopilot. Human input: $ARGUMENTS

Current state:
!`cat RUN.md 2>/dev/null`

First run `node .factory/scripts/cost.mjs check`. If the budget is reached and the human did not
raise it (`cost.mjs raise <usd>`), stop and say so. Then read RUN.md to see which gate or escalation is waiting, apply the human input, log it, and continue
the **Autopilot protocol** from that point until the next gate, an escalation, or the release report.
- At gate 1: the input names the chosen prototype file (plus optional feedback). If the human rejects
  all prototypes, build new ones using the feedback and stop at gate 1 again.
- At gate 2: the input is a list of changes. Turn each into an acceptance criterion or task, build,
  review, verify, redeploy the preview and write a new RELEASE.md. Stop at gate 2 again.
