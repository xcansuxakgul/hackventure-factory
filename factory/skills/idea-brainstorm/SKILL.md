---
name: idea-brainstorm
description: Generate many efficiency (verimlilik) product ideas for industry or finance, then cluster and shortlist them. Use at the start of a hackathon, when a team has no idea, a vague idea, or wants alternatives before prototyping.
---
# Idea brainstorm

Goal: go wide first, then narrow. Never fall in love with the first idea.

## 1. Frame (2 minutes)
Write one line each:
- **Vertical:** industry or finance (or both).
- **Who** might suffer: pick 3 concrete roles (e.g. maintenance planner, shift supervisor,
  SME accountant, procurement specialist, quality engineer, CFO of a 30-person company).
- **Constraint:** 36 hours, student team, fake data, demo must show a before/after number.

## 2. Diverge: generate 15–20 ideas
Use these lenses; aim for 3+ ideas per lens. One line per idea: *who · waste removed · how*.
1. **Wasted effort:** waiting, rework, defects, searching, overprocessing; for each, ask
   "where does this role lose time/money to it?"
2. **Repetitive work:** what does this role copy, re-type, reconcile, chase or check by hand every week?
3. **Invisible losses:** what is never measured (micro-stops, energy at night, late payments, scrap causes)?
4. **Decisions under uncertainty:** what do they decide by gut that data could support (maintenance timing, stock levels, cash planning)?
5. **"How might we…"** questions: rewrite 3 complaints as HMW questions and answer each twice.
6. **AI-native:** what becomes possible with an LLM or vision model (read invoices/photos, explain anomalies, answer questions over logs)?
7. **Steal a pattern:** take a tool that works in one industry and apply it to another.

Rules: no judging during this step; wild ideas allowed; quantity over quality.

## 3. Converge
1. Cluster similar ideas; name each cluster.
2. Drop ideas that fail a hard filter:
   - cannot show a measurable efficiency number in a demo
   - needs real company data or hardware the team cannot get in 36 hours
   - needs regulation-heavy integration to work at all (e.g. real tax systems, banking APIs)
3. Shortlist **5** ideas, each as: *one-liner · user · baseline guess · what the demo shows*.

Hand the shortlist to the `idea-evaluation` skill (and `market-research` for the top ones).

## Output
Write `IDEAS.md`: the frame, the full idea list (by lens), clusters, filtered-out ideas with the
reason, and the shortlist of 5.
