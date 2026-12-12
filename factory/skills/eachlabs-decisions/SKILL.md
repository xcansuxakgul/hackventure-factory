---
name: eachlabs-decisions
description: How to use the Eachlabs Decisions API (decision models such as typesafe/jev, cloudflare/clef, liquid/d1) to get typed answers (yes/no probability, one of named options, a score on a scale) instead of free text. Use when a product feature must classify, approve, route, rate risk or inspect a photo, and the app should branch on the answer.
---
# Eachlabs Decisions: typed answers your app can branch on

A chat model returns prose that you must parse. A **decision model** answers a set of typed
questions about one context and returns numbers: a probability, a named option, or a level on a
scale. One HTTP call, no parsing, no prompt asking for "JSON only". Ideal for the efficiency theme:
approve or flag, route to the right team, rate a risk, inspect a photo.

> **Alpha.** Eachlabs marks the Decisions API as alpha: the contract may change. Wrap it in one
> module (`src/lib/decide.ts` or `decide.py`), keep a fallback (rule or demo-data answer) so the demo
> never depends on it, and record the choice in DECISIONS.md.

## How it works

```
POST https://api.eachlabs.ai/v1/decisions        (same key as the LLM Router)
Authorization: Bearer $EACHLABS_API_KEY
{
  "model": "typesafe/jev-1.13",          // a decision model (list below)
  "state": "...context...",              // string, object or array: what every question reads
  "questions": { "<name>": { "type", "instructions", "criteria" }, ... },
  "images": ["https://..."],             // optional, models that read images
  "safety_identifier": "<stable pseudonymous user id>"   // REQUIRED
}
```

- The answer is **synchronous**: one call evaluates all questions. Ask several questions over the
  same `state` in one call; it is cheaper than one call per question.
- It is **not OpenAI-compatible**: no SDK method, call it with `fetch` / `requests`.
- Any field other than `model`, `state`, `questions`, `images`, `safety_identifier` returns `400`
  (no streaming, no `metadata`, no webhooks here).
- **Models change:** read the list, do not hard-code it:
  `curl https://api.eachlabs.ai/v1/decisions/models -H "Authorization: Bearer $EACHLABS_API_KEY"`
  or `node .factory/scripts/decide.mjs --models`. Seen in the docs: `typesafe/jev-1.13`,
  `cloudflare/clef`, `cloudflare/clef-flash`, `liquid/d1`.

## The three question types

| `type` | Use it for | `criteria` | Answer |
|---|---|---|---|
| `noul` | yes/no: approve? anomaly? urgent? | optional `{ "true": "...", "false": "..." }` | `{ "noul": 0.82 }` probability of yes |
| `choice` | pick one: category, team, root cause | **required** `{ "option": "description or null", ... }` | `{ "choice": "standard", "confidence": 0.71, "probabilities": {...} }` |
| `score` | ordered scale: risk, priority, quality | **required** array, **lowest first** | `{ "score": 1, "legend": {"0": "low", ...}, "probabilities": {...} }` |

Answers come back under your own question names: `answers.<name>`. The response also has
`usage.cost` (USD for this call), so log it and show it on the dashboard if useful.

## Writing good questions

1. **One decision per question.** "Is this invoice a duplicate?" and "Is the amount unusual?" are two
   `noul` questions, not one.
2. **Describe every option.** In `choice`, write what each option means (`"maintenance": "machine,
   tool or spare part problems"`). Add an `unknown` / `other` option so the model is not forced.
3. **Scales are lowest first** and each level says what it looks like (`"low: no action this week"`).
4. **Put facts in `state`, not in `instructions`.** `state` can be an object: pass the record as
   JSON (`{ "invoice": {...}, "supplier_history": [...] }`). Keep it short: only fields that matter.
5. **Decide thresholds in code, not in the prompt.** `noul >= 0.8` auto-approve, `0.4–0.8` send to a
   human, `< 0.4` reject. Put thresholds in one config object and show them in the UI.
6. **Show the probability.** "82% likely a duplicate" builds trust with the jury and the user;
   a human stays in the loop for the middle band.

## Efficiency examples (finance and industry)

| Feature | Question(s) |
|---|---|
| Invoice check (e-fatura) | `noul` duplicate? · `noul` amount unusual for this supplier? · `choice` expense category |
| Payment approval queue | `score` risk `["low","medium","high"]` · `noul` needs a second approver? |
| Bank reconciliation | `choice` match type `{exact, partial, fee, unknown}` for an unmatched line |
| Maintenance tickets | `choice` route `{mechanical, electrical, quality, other}` · `score` urgency |
| Downtime log | `choice` loss type (breakdown, setup, minor stop, slow speed, scrap, rework) from the operator's free-text note |
| Visual inspection | `images` with a part photo · `noul` defect visible? · `choice` defect type |
| Supplier email triage | `choice` intent `{quote, complaint, delivery_delay, invoice, other}` |

## Code

Server-side only: the API key must never reach the browser (Next.js route handler / server action,
FastAPI endpoint, Streamlit backend, Electron main process).

**TypeScript (`src/lib/decide.ts`)**
```ts
type Question =
  | { type: "noul"; instructions: string; criteria?: { true: string; false: string } }
  | { type: "choice"; instructions: string; criteria: Record<string, string | null> }
  | { type: "score"; instructions: string; criteria: string[] };

export async function decide(state: unknown, questions: Record<string, Question>, opts: { model?: string; images?: string[]; userId: string }) {
  const res = await fetch("https://api.eachlabs.ai/v1/decisions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.EACHLABS_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: opts.model ?? process.env.EACHLABS_DECISION_MODEL ?? "typesafe/jev-1.13",
      state, questions, ...(opts.images ? { images: opts.images } : {}),
      safety_identifier: opts.userId, // stable hash of the app user, never an email
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`decisions ${res.status}: ${await res.text()}`);
  return (await res.json()) as { answers: Record<string, any>; model: string; usage: { cost: number } };
}
```

**Python (`decide.py`)**
```python
import os, requests
def decide(state, questions, user_id, model=None, images=None):
    body = {"model": model or os.getenv("EACHLABS_DECISION_MODEL", "typesafe/jev-1.13"),
            "state": state, "questions": questions, "safety_identifier": user_id}
    if images: body["images"] = images
    r = requests.post("https://api.eachlabs.ai/v1/decisions", json=body, timeout=30,
                      headers={"Authorization": f"Bearer {os.environ['EACHLABS_API_KEY']}"})
    r.raise_for_status()
    return r.json()
```

**Fallback:** if the call fails or times out, return a rule-based answer (or the demo data's
labelled answer) and mark it in the UI as "rule-based". Unit-test the threshold logic with fixed
answers; never call the real API in tests.

## Images

- Pass `images` (public URL, data URL or plain base64): PNG, JPEG or WebP, up to 16 images,
  each under 5 MB, 12 MB in total; inline base64 total about 6 MB (pass URLs for more).
- Only some models read images (`cloudflare/clef`, `cloudflare/clef-flash`, `typesafe/jev-1.13`,
  `liquid/d1`). Clef works best under about 300 KB. Jev needs PNG or JPEG with each side
  256–1568 px; smaller images return `400`. Resize before sending.
- Send `state` as a real JSON array, never as a string containing JSON (that returns `400`).

## Async and workflows

For slow batches, run it as the `eachlabs-decisions` model: `POST /v1/prediction` with
`{ "model": "eachlabs-decisions", "input": { model, state, questions, images }, "safety_identifier" }`,
then poll `GET /v1/prediction/{id}` until `status` is `success` (answers are in `output`). In an
Eachlabs workflow, a later step reads `$.<step_id>.primary.answers.<question>.choice`.

## Errors and safety

- `400` names the bad field or model: fix the request, do not retry it.
- `429` / `5xx`: retry with backoff (honour `Retry-After`), then use the fallback.
- `403 END_USER_BLOCKED` is final: never retry, never resend with a different or missing ID;
  show it to the user.
- `safety_identifier` is a stable pseudonymous ID of the real end user (hash of your user id),
  never an email or name.
- Decisions are suggestions: for money or safety (payments, credit, machine stops) keep a human
  approval step and log the answer with its probability.

## Try it from the terminal

```bash
node .factory/scripts/decide.mjs --models
node .factory/scripts/decide.mjs .factory/decisions/example.json   # prints answers and cost
```
