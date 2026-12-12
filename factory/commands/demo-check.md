---
description: Rehearse the demo - click through the demo path, check on-screen numbers against the pitch, capture screenshots and video, flag stage risks
agent: pitch
---
Rehearse the demo. Target or notes: $ARGUMENTS
(Default target: the preview URL in RUN.md; otherwise `checks.url` with the dev server running.)

Release report:
!`cat RELEASE.md 2>/dev/null | head -120`

1. **Steps.** From the demo path in RELEASE.md, write `.factory/demo/steps.json` (format at the top of
   `.factory/scripts/demo.mjs`). Add an `expectNumber` with `"pitch": true` for **every number the
   pitch claims** (RELEASE.md headline, PITCH.md or slides if present) and a `screenshot` after each
   key screen.
2. **Run** at projector size, with video:
   `node .factory/scripts/demo.mjs --url <target> --viewport 1280x720 --video`
   If Playwright is missing, say so: `npm i -D playwright && npx playwright install chromium`
   (a dev dependency, fine to add) and re-run; otherwise use the HTTP fallback and report its limits.
3. **Analyse** `.factory/demo/report.json`: failed steps, pitch numbers that do not match, console
   errors, failed requests, slow steps (> 3 s), requests to localhost from a deployed page.
4. **Stage risks** to check too: cold starts (Render/Streamlit sleep: open the URL before the demo),
   missing demo data on the deployed site, external CDNs, login walls, text too small at 1280x720,
   anything depending on venue Wi-Fi.
5. **Write `.factory/demo/DEMO-CHECK.md`:** verdict **READY / NOT READY**, numbered issues with the
   fix and who should fix it, the screenshot list (these are the jury backup), the video path.
   Never change pitch numbers or app numbers yourself to make them match: flag both values.
