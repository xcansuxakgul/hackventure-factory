---
name: idea-evaluation
description: Score and pressure-test hackathon ideas with a product diagnostic, a jury-style scorecard, ICE ranking and a four-voice council, producing a go/no-go and a product brief. Use when choosing between ideas, before prototyping, or when the team is unsure an idea is worth building.
metadata:
  origin: Product diagnostic, ICE and council adapted from ECC (github.com/affaan-m/ECC) product-lens and council skills, MIT License. See LICENSE-ECC.
---
# Idea evaluation

Validate the *why* before building. Input: a shortlist (from `idea-brainstorm`) or one idea.

## 1. Product diagnostic (per idea)
Answer briefly; unknowns are allowed but must be labeled:
1. **Who** is this for? A specific person, not "companies".
2. **What's the pain?** Quantify: how often, how bad, what do they do today?
3. **Why now?** What changed (AI, regulation, costs, data availability)?
4. **10-star version:** what would it be with unlimited time and money?
5. **Hackathon MVP:** the smallest thing that proves the thesis in a 90-second demo.
6. **Anti-goal:** what we are explicitly NOT building.
7. **Proof metric:** the before/after number the demo shows.

## 2. Scorecard (1–5 each, per idea)
| Criterion | Question |
|---|---|
| Pain | Is the problem frequent and costly for a clear user? |
| Efficiency proof | Can the demo show a believable before/after number? |
| Feasibility | Can a student team build a convincing MVP in ~30 hours with fake data? |
| Differentiation | Is it clearly better than Excel, email and existing tools (see `market-research`)? |
| Market | Is there a reachable paying customer and a sensible business model? |
| Wow | Will the jury remember it (AI used meaningfully, live proof)? |

Show the scores per criterion. Do not hide weak spots in a total; if you must rank, use ICE below.

## 3. ICE ranking
For each idea: **Impact (1–5) × Confidence (1–5) ÷ Effort (1–5)**. Rank by ICE, then apply the hard
constraints (time, team skills, data). Keep the top 2–3 for prototyping.

## 4. Council for the final call (when the top ideas are close)
Get four independent views on: *"Which idea should we prototype, and why?"*
- **Skeptic:** challenges the premise and assumptions; proposes the simplest credible alternative.
- **Pragmatist:** optimizes for shipping in 36 hours and a clean demo.
- **Critic:** failure modes, what the jury will attack, data or legal risks.
- **Jury:** reads it like a HackVenture judge (problem, efficiency impact, business model, demo).

Anti-anchoring: if you can launch subagents, give each voice **only the question and the shortlist**,
not the whole conversation, and run them in parallel. Otherwise write your own position first, then
each voice separately before reading the others. In the synthesis: keep every position visible,
always include the strongest dissent, and say explicitly if a voice changed the recommendation.

```markdown
## Council: <decision>
**Skeptic:** <position> · **Pragmatist:** <position> · **Critic:** <position> · **Jury:** <position>
- Consensus: ...
- Strongest dissent: ...
- Premise check: ...
- Recommendation: ...
```

## Output
Write `PRODUCT-BRIEF.md`: the diagnostic for the chosen idea(s), the scorecard table, the ICE
ranking, the council verdict, key research findings, risks, and a **go / pivot / drop**
recommendation with the next step (`/prototype` for the top 2).
