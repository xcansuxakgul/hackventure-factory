# pi + Eachlabs

pi reads custom models only from your user folder, not from the project.

1. Merge `models.json` (this folder) into `~/.pi/agent/models.json`
   (or copy it there if you have none). Model IDs and context sizes: confirm on Eachlabs first.
2. `export EACHLABS_API_KEY=...`
3. Eachlabs requires a `safety_identifier` on every request. If pi's requests fail with
   `END_USER_ID_REQUIRED`, check pi's `compat`/`headers` options for adding it (TODO: rehearsal).
4. Start `pi`, trust the project, then pick a model with `/model`.

pi has no subagents: switch models with `/model` per station
(strong for `/spec` and `/plan`, coder for `/build`, reviewer for `/review`).
Commands are in `.pi/prompts/`, skills in `.agents/skills/`.
