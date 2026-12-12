// Tiny JSONC reader: strips // and /* */ comments outside strings and trailing commas.
import { readFileSync } from "node:fs";

export function readJsonc(path) {
  const src = readFileSync(path, "utf8");
  let out = "", inStr = false, esc = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i], n = src[i + 1];
    if (inStr) {
      out += c;
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') { inStr = true; out += c; continue; }
    if (c === "/" && n === "/") { while (i < src.length && src[i] !== "\n") i++; out += "\n"; continue; }
    if (c === "/" && n === "*") { i += 2; while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++; i++; continue; }
    out += c;
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

export function eachlabsModels(configPath = "opencode.jsonc") {
  const cfg = readJsonc(configPath);
  const p = cfg.providers?.eachlabs ?? {};
  return {
    baseURL: p.settings?.baseURL ?? "https://api.eachlabs.ai/v1",
    models: Object.fromEntries(Object.entries(p.models ?? {}).map(([alias, m]) => [alias, m.modelID ?? alias])),
  };
}
