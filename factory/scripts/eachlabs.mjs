// Shared helpers for talking to Eachlabs from factory scripts.
import { createHash } from "node:crypto";

export const EACHLABS_API = process.env.EACHLABS_API_BASE || "https://api.eachlabs.ai"; // override only for tests

// Eachlabs requires a stable pseudonymous `safety_identifier` on every chat request.
export function safetyId() {
  return process.env.EACHLABS_SAFETY_ID
    || "hackventure-" + createHash("sha256").update(process.cwd()).digest("hex").slice(0, 12);
}

// Organization balance in USD (GET /v1/billing/balance). Returns null when unavailable.
export async function getBalance(key = process.env.EACHLABS_API_KEY) {
  if (!key) return null;
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(`${EACHLABS_API}/v1/billing/balance`, { headers: { Authorization: `Bearer ${key}` } });
    if (res.status === 429) { await new Promise((r) => setTimeout(r, 1100)); continue; }
    if (!res.ok) return null; // 503 = unavailable; never treat as zero
    const j = await res.json();
    return typeof j.balance_usd === "number" ? j.balance_usd : null;
  }
  return null;
}
