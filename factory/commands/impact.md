---
description: Turn the product's results into a pitch-ready efficiency claim with formula and assumptions
agent: pitch
---
Calculate the impact for: $ARGUMENTS

Use the baseline and target from the specs (impact = (baseline − target) × volume × cost per unit):
!`grep -h -A3 "Baseline today\|Target with" specs/*.md 2>/dev/null`

Output:
1. One headline sentence for the pitch (e.g. "A 50-person plant recovers ~X machine hours / Y TL per month").
2. The formula and every assumption, labeled.
3. A conservative and an optimistic version.
4. Which screen in the app shows this number live.
