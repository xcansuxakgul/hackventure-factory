---
description: Build the next task(s) from a plan with the builder, then send each to the reviewer
agent: foreman
---
Build from the plan: $ARGUMENTS
(If no plan is named, use the newest `specs/*.plan.md` and the first task not marked done.)

Current progress:
!`cat PROGRESS.md 2>/dev/null`

For each task:
1. Delegate it to the `builder` subagent with the task text, its acceptance criteria and the files it may touch.
   Tasks marked `[parallel]` that touch different files may be delegated at the same time.
2. When the builder reports green checks, delegate a review to the `reviewer` subagent with the spec, task and diff.
3. If CHANGES REQUESTED: send the must-fix list back to the builder. Max 2 rounds, then ask the team.
4. If APPROVE: mark the task done in the plan, commit with a clear message, update PROGRESS.md.

Stop after the requested tasks (default: 1 task) and report results with evidence.
