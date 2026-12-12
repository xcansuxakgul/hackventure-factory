---
description: Split an approved spec into small build tasks, marking which can run in parallel
agent: planner
---
Write a build plan for the approved spec: $ARGUMENTS

Project config:
!`cat factory.config.yaml 2>/dev/null`

If the spec is not `Status: approved`, stop and say what is missing.
Save the plan as `specs/NN-<name>.plan.md`. Mark parallel-safe tasks with `[parallel]`.
Then set `locked: true` in factory.config.yaml and update PROGRESS.md "Next".
