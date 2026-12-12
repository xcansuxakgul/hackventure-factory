# Codex

- Rules: `AGENTS.md` (read natively).
- Agents: `.codex/agents/*.toml` (planner, builder, reviewer, ...). The main session is the foreman.
- Commands: Codex has no project slash commands, so each factory command is a skill:
  type `$factory-prototype`, `$factory-plan`, `$factory-build`, ...
- Guard hook: `.codex/hooks.json` blocks `.env` access and force pushes. Project hooks and agents load
  only for **trusted** projects.
- Models: Codex uses OpenAI models by default. For Eachlabs, see `config.toml.example`.
