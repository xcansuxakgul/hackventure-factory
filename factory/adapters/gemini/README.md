# Gemini CLI

- Rules: `.gemini/settings.json` makes Gemini read `AGENTS.md` (`context.fileName`).
- Agents: `.gemini/agents/*.md`. The main session is the foreman (subagents cannot call subagents).
- Commands: `.gemini/commands/*.toml` → `/prototype`, `/plan`, `/build`, ...
- Skills: `.agents/skills/`.
- Guard hook: `BeforeTool` hook in `.gemini/settings.json` (project hooks need trust).
- Models: Gemini CLI uses Gemini models only (Google sign-in, API key or Vertex). It cannot use
  the Eachlabs router, so model routing by role is not available here.
- Note: Google announced Antigravity CLI as the successor for some users (June 2026). Check which
  CLI your teams actually have before the event.
