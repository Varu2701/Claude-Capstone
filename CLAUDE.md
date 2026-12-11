# Agentic SDLC — Claude Code project instructions

Capstone: a human-approved, agent-driven software delivery lifecycle (user story → requirements → architecture → design review → plan → implementation → code review → verification → pull request) built entirely from Claude Code subagents, skills, rules, commands, hooks and a Jira MCP server. Use case: **Automated Documentation Sync**.

## How to run
- `/run-sdlc [story file | Jira key | Confluence URL]` — start the pipeline (main session acts as orchestrator).
- `/resume-sdlc` — continue from `.sdlc/state.md`.
- `/sync-docs [final-scope | stage-scope <stage>]` — standalone documentation sync pass.
- Alternatively: `claude --agent sdlc-orchestrator`.

## Operating rules
- Follow `.claude/rules/agent-collaboration.md` for agent ownership, self-contained briefs, open questions, and bounded review loops.
- Follow `.claude/agents/sdlc-orchestrator.md` for the stage sequence, human approval gates, `.sdlc/state.md` ownership and format, and documentation sync. That file is the authoritative runtime reference.
- Only the **main session** can delegate (Claude Code subagents cannot spawn subagents). Subagents cannot ask the human; they return `OPEN QUESTIONS` and the orchestrator relays them.
- For delegated work, follow the applicable `.claude/agents/*.md` instructions and edit only artifacts within the assigned scope.
- Every stage runs through the orchestrator's retry loop (max 2 attempts, logged in `.sdlc/retry-log.md`); human "Request changes" is a revision cycle, not a failure.
- Skills in `.claude/skills/`: `requirements-analysis`, `architecture-design`, `js-implementation`, `code-review`, `testing-strategy`, `verification`, `pr-authoring`, `docs-sync-check`, `user-story-intake`. Each agent preloads the ones it needs.
- Every PR body contains the `AI-Assisted Pull Request` disclosure (see `pr-authoring`). No agent merges a PR.
- Artifact ownership: stage agents own their named stage outputs; `docs-sync` owns `docs/traceability.md`, `README.md`, `.gitignore`, and `.env.example`; `pr-creator` owns `docs/pr-description.md` and `CHANGELOG.md`; the orchestrator alone owns `.sdlc/state.md` and `.sdlc/retry-log.md`.
- Path-scoped rules live in `.claude/rules/` (`security` always applies; `code`, `testing`, `documentation`, `agent-collaboration` apply to matching paths).
- Hooks (`.claude/settings.json`, scripts in `.claude/hooks/`): secret scan before writes, changed-path recorder for `docs-sync`, and a session-start state hint. They never approve, commit, or publish anything.
- Jira/Confluence stories come from the `jira` MCP server in `.mcp.json` (read-only). Never ask for or store credentials; the token lives only in the git-ignored `.env`.

## Conventions
- Missing information is written as `Not Found`; never invent values.
- IDs: `FR-n`, `NFR-n`, `DR-n`, `CR-n`, `T-nn`; never renumber.
- Work on `feature/<slug>` branches, never `main`/`master`; Conventional Commits; `git add <specific files>`, never `git add -A`.
