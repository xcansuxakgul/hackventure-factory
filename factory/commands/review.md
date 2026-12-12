---
description: Independent review of the current changes against the spec (read-only, different model family)
agent: reviewer
subagent: true
---
Review the current work. Extra context: $ARGUMENTS

Changed files:
!`git status --short 2>/dev/null`

Diff (uncommitted, or branch vs main if clean):
!`git diff HEAD 2>/dev/null | head -c 60000; git diff --quiet HEAD 2>/dev/null && git diff main...HEAD 2>/dev/null | head -c 60000`

Find the matching spec in `specs/`, run the tests, and answer in your VERDICT format.
