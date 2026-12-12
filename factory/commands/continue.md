---
description: Resume the autopilot after a human gate or an escalation ("go", feedback, changes, an answer). Plain messages at a gate work too.
agent: foreman
---
Resume the autopilot. Human input: $ARGUMENTS

RUN.md is already loaded as instructions; do not read it again. First run `node .factory/scripts/cost.mjs check`. If the budget is reached and the human did not
raise it (`cost.mjs raise <usd>`), stop and say so. Then read RUN.md to see which gate or escalation is waiting, apply the human input, log it, and continue
the **Autopilot protocol** from that point until the next gate, an escalation, or the release report.
- At gate 1: "go" (or a prototype file name) builds the first product (stages 2–4). Anything else is
  feedback: update the prototype and stop at gate 1 again.
- At gate 2: a list of changes or features runs an **iteration** (`/iterate` rules), then stops at
  gate 2 again. "deploy" means stage 6: confirm once, then follow `/ship` only after a clear yes.
- After an escalation: apply the answer and continue from the stage that escalated.
