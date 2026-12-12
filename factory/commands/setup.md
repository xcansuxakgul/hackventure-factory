---
description: Architect picks platform, stack and deploy for the idea and records it after you confirm
agent: architect
---
Set up this project for building.

Current config:
!`cat factory.config.yaml 2>/dev/null`

Specs available:
!`ls specs/ 2>/dev/null`

Extra context from the team: $ARGUMENTS

Follow your architect steps: ask (max 5 questions) → recommend with reasons → wait for a yes →
record platform, stack and deploy in factory.config.yaml → log the decision. The planner adds the setup task and deploy commands in `/plan`.
If `locked: true` is already set, do not change the platform unless the team explicitly asks; explain the cost first.
