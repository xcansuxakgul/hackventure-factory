---
description: Turn the winning prototype into an approved-ready spec (prototype lane → factory lane)
agent: planner
---
Promote this prototype to the factory lane: $ARGUMENTS

1. Read the prototype file. Treat it as a visual reference only; its code will NOT be reused.
2. Extract: the user, the problem, screens, data entities, and the efficiency number it shows.
3. Write a new spec from `specs/_TEMPLATE.md` (baseline, target, Given/When/Then acceptance criteria,
   out of scope, demo proof). Link the prototype file in "Screens".
4. Ask the product owner the open questions, in one message.
5. Add a DECISIONS.md line: which prototype won and why.

Next step to suggest: `/setup` (if no platform yet) or `/plan`.
