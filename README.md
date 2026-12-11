# Agentic SDLC Starter — Claude Code edition

Claude Code agents, skills, rules, commands, hooks and a Jira MCP server for a human-approved delivery lifecycle (user story → merged-ready PR). Ported from the GitHub Copilot capstone starter; use case: **Automated Documentation Sync**.

## Getting started

1. Open this folder in VS Code / terminal with Claude Code.
2. Jira (optional): set `JIRA_PERSONAL_TOKEN` as a Windows user environment variable and restart. Requires `uvx` (uv). Run `/mcp` and approve the `jira` server. It is **read-only**.
3. Run `/run-sdlc` with a story file in `user-story/` (`.md`, `.txt`, `.docx`, `.pdf`), a pasted story, a Jira key (e.g. `PROJ-123`) or a Confluence URL.
4. Approve or request changes at each gate (G0–G8). Nothing continues without explicit approval; no agent merges a PR.
5. Interrupted? `/resume-sdlc`.

## Layout

| Path | Purpose | Copilot original |
|------|---------|------------------|
| `CLAUDE.md` | Project-wide instructions | `.github/copilot-instructions.md` |
| `.claude/agents/` | Orchestrator + 9 specialist subagents | `.github/agents/` |
| `.claude/skills/` | 9 domain skills (preloaded by agents) | `.github/skills/` |
| `.claude/rules/` | Path-scoped rules (`security` always on) | `.github/instructions/` |
| `.claude/commands/` | `/run-sdlc`, `/resume-sdlc`, `/sync-docs` | `.github/prompts/` |
| `.claude/hooks/` + `.claude/settings.json` | Secret scan, changed-file recorder, session hint, permission rules | `.github/hooks/` |
| `.mcp.json` | Jira/Confluence MCP (`mcp-atlassian`), read-only; token comes from the `JIRA_PERSONAL_TOKEN` environment variable | `.vscode/mcp.json` |

## Pipeline

| Stage | Agent | Output | Gate |
|-------|-------|--------|------|
| 0 Preflight | orchestrator | `.sdlc/state.md` | G0 |
| 1 Requirements | requirements-analyst | `docs/requirements.md` | G1 |
| 2 Architecture | architect | `docs/architecture.md` | G2 |
| 3 Design review | design-reviewer | `docs/design-review.md` | G3 |
| 4 Planning | implementation-planner | `docs/impl-plan.md` | G4 |
| 5 Implementation | implementer | code + tests | G5 |
| 6 Code review | code-reviewer | `docs/code-review.md` | G6 |
| 7 Verify | verifier | `docs/verification-report.md` | G7 |
| 8 Pull request | pr-creator | PR, `docs/pr-description.md`, `CHANGELOG.md` | G8 |

`docs-sync` runs after every stage.

## Differences from the Copilot version

- Claude Code subagents cannot spawn subagents, so the orchestrator runs as the **main session** (`/run-sdlc` or `claude --agent sdlc-orchestrator`).
- Subagents cannot question the human; they return `OPEN QUESTIONS` and the orchestrator relays them.
- Safety is stronger: `permissions.deny` blocks force-push, `reset --hard`, `rm -rf`, `git add -A`, `gh pr merge`, and reading/editing `.env`; `git push` and `gh pr create` always ask.
- Hooks are Windows PowerShell scripts, like the original.
