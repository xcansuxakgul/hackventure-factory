---
description: Save the team's memory - update PROGRESS.md and DECISIONS.md so anyone can continue
---
Make a checkpoint. Notes from the team: $ARGUMENTS

Recent commits:
!`git log --oneline -15 2>/dev/null`

Working tree:
!`git status --short 2>/dev/null`

1. Rewrite PROGRESS.md: hour estimate, current spec, live URL, Done / In progress / Next / Blockers.
   Keep it under 60 lines; move old "Done" items into one summary line if needed.
2. Append any decisions made since the last checkpoint to DECISIONS.md (one line each, with why).
3. Commit both files: `chore: checkpoint`.
4. Reply with a 3-line handover a teammate could read on their phone.
