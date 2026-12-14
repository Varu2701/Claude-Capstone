# SDLC State
Story: Develop a Simple To-Do Application (Jira EPMCDMETST-77147)
Slug: simple-todo-app   Branch: feature/simple-todo-app
Current stage: 8 Pull request (Phase B, publish)   Status: IN_PROGRESS

## Stages
| Stage | Status | Approved at | Commit |
|-------|--------|-------------|--------|
| 0 Preflight | APPROVED | 2026-12-11 | see git log |
| 1 Requirements | APPROVED | 2026-12-11 | see git log |
| 2 Architecture | APPROVED | 2026-12-11 | see git log |
| 3 Design review | APPROVED | 2026-12-11 | see git log |
| 4 Impl. planning | APPROVED | 2026-12-11 | see git log |
| 5 Implementation P0 (T-01..T-06) | APPROVED | 2026-12-14 | see git log |
| 5 Implementation P1 (T-07..T-10) | APPROVED | 2026-12-14 | see git log |
| 5 Implementation P2 (T-11..T-15) | APPROVED | 2026-12-14 | see git log |
| 5 Implementation P3 (T-16..T-21) | APPROVED | 2026-12-14 | see git log |
| 5 Implementation P4 (T-22..T-23) | APPROVED | 2026-12-14 | see git log |
| 6 Code review | APPROVED | 2026-12-14 | see git log |
| 7 Verify | APPROVED (human accepted manual residual) | 2026-12-14 | see git log |
| 8 Pull request | APPROVED (G8, 2026-12-14); Phase B publishing | 2026-12-14 | see git log |

## Retry counters
| Stage unit | Attempts used (max 2) | Status | Last failure reason |
|------------|-----------------------|--------|---------------------|
| 0 Preflight | 1 | SUCCEEDED | - |
| 1 Requirements | 1 | SUCCEEDED | - |
| 2 Architecture | 1 | SUCCEEDED | - |
| 3 Design review | 1 | SUCCEEDED | - |
| 4 Impl. planning | 1 | SUCCEEDED | - |
| 5 P0 (T-01..T-06) | 1 | SUCCEEDED (validated by orchestrator) | agent died on API 401; npm audit not run (network) |
| 5 P1 (T-07..T-10) | 1 | SUCCEEDED | - |
| 5 P2 (T-11..T-15) | 1 | SUCCEEDED | - |
| 5 P3 (T-16..T-21) | 1 | SUCCEEDED | - |
| 5 P4 (T-22..T-23) | 1 | SUCCEEDED | - |
| 6 Code review | 1 | SUCCEEDED | - |
| 7 Verify | 1 | SUCCEEDED (verdict BLOCKED, human decision) | manual browser steps cannot be run by an agent |

## Decisions (human answers)
- [1] Q1-3 platform/persistence/users -> Browser SPA + localStorage, single user, no auth
- [1] Q4-7 task rules -> accept defaults (trim, 1-255, duplicates allowed, inline edit Save/Cancel, immediate delete)
- [1] Q8-10 presentation -> accept defaults (creation order, checkbox+strikethrough+ARIA, WCAG 2.1 AA, latest 2 browsers, 1000 tasks <100ms, listed out-of-scope items)

- [3] DR-6 -> view ignores empty submit in same event-loop turn as a successful add
- [3] DR-7 -> add polite status announcements (new text constants)
- [3] DR-8/DR-10 -> pinned jsdom as the only dev dependency; axe/Safari/cross-browser stay manual checklist; no runtime deps
- [3] DR-9 -> small stdlib scripts/serve.js (npm start) plus file:// fallback message
- [3] DR-23 -> suppress empty submit for ~500 ms after a successful add (injected clock); replaces "same event-loop turn" wording (FR-17); add manual real-double-click checklist step
- [3] DR-26 -> status message ids are SM1-SM5 (as in requirements v3), not S1-S5

## Assumptions accepted
- [1] Requirements A1-A10 accepted at G1 (E1-E5 wording, FR-14 backup, FR-13 in-memory fallback, completed tasks editable)
- [3] Requirements v5 A11-A14 accepted at G3 (SM1-SM5/F1 wording, announcement rules, 500 ms window semantics, unchanged-title Save no-op); engines node >=20 to be checked at implementation; Low DR-32 carried forward

## Docs-sync log
- [1] stage-scope pass 1: fixed traceability gap; NFR range and E5 revised by requirements-analyst; pass 2: 3 fixes, 0 unresolved
- [2] stage-scope: traceability Architecture column filled; 0 blocking, 3 minor observations (tasks.js for FR-10/FR-2 in §12; §10 omits README/.gitignore; .env.example)
- [3] stage-scope final: traceability v5; remaining Low drift: design-review DR-31 status + header version, architecture header cites requirements v4 (now v5), messages.js "Frozen constants" cell (DR-32b), FR-17 whitespace-only scenario (DR-32a)
- [4] stage-scope: traceability v6 (Plan column); 0 blocking; Low drift owned by others: architecture header cites req v4 and §10 omits 9 test files; design-review DR-31 status; DR-32 handled by T-04/T-14/T-22
- [5-P0] stage-scope: traceability v7; drift D-1 engines range (architecture/design-review say >=20, package.json has jsdom-required range), D-2 plan text, D-3 npm audit not run
- [5-P1] stage-scope: traceability v8; drift D-4..D-7 (controller contract: getSnapshot, announcement reset rule, unknown-id behaviour, edit.error persistence) owned by architect
- [5-P1] G5 approved; edit.error persistence (deviation 4) not explicitly answered: proceeding with implemented behaviour, view must not assume typing clears edit.error; revisit at review if the human objects
- [5-P2] stage-scope: traceability v9; additive drift D-9..D-15 (view contract, focus rules, accessible names, edit-error id, F1 hidden, start(env)) owned by architect; accessible names are implementer-chosen (human confirmation pending)
- [5-P2] G5 approved; accessible names (implementer-chosen) not explicitly confirmed: carry to T-21 accessibility pass, flag again at G5-P3
- [5-P3] stage-scope: traceability v10; coverage 23 automated, 5 automated+manual not run, 1 manual-only (NFR-5), 0 uncovered; drift D-17..D-26 (serve.js behaviours, perf page, viewFixture, secret scan breadth); npm audit never run
- [5-P3] G5 approved; human confirmed accessible names acceptable (Complete:/Edit:/Delete:/Edit title: <title>, Completed/Pending); implementer agent set to model: sonnet (cost control, human decision)
- [5-P4] G5 approved (2026-12-14); implementer.md model: sonnet committed with this group
- [6] stage-scope: traceability v12 (new section 7 Code review); D-21 corrected (in-memory success announces SM1), D-22 answered; 0 semantic conflicts with upstream; CR-10 file-name convention conflict (architecture camelCase vs skill kebab-case) for architect/skill owner; README rewrite pending final-scope
- [5-P4] stage-scope: traceability v11; npm audit 0 vulnerabilities (orchestrator-verified 2026-12-14); upstream drift consolidated by owner (architect revision D-1,4-7,9-15,17-20,24,DR-32b; requirements DR-32a; design-reviewer DR-31)
- [6] G6 approved (2026-12-14): human chose to fix CR-1, CR-2, CR-3, CR-4, CR-6 (guard + IME checklist step) before Stage 7; CR-5 (implementer model: sonnet, human decision) to be recorded in PR description; CR-7..CR-11 accepted as Open suggestions (PR Known Limitations)
- [6] remediation round 1 + re-review round 2: CR-1,2,3,4,6 Fixed (258 tests, npm audit 0); traceability v13; new drift D-27 (impl-plan T-15 wording, implementer/planner) and D-28 (architecture lacks describeServerError and keyCode 229 guard, architect); README rewrite pending final-scope
- [7] stage-scope: traceability v14 (section 8 Verification); 263 tests pass; verdict BLOCKED (automated PASS); F-1 README rewrite (final-scope), F-3 CHANGELOG (pr-creator), F-5 doc statuses Draft (orchestrator after gates), F-6 D-1/D-23, F-7 .error:empty (optional), F-8 PORT fallback; code-review.md wording "uncommitted" stale (code-reviewer)
- [7] G7 approved by human (2026-12-14) with verdict BLOCKED (automated PASS): manual browser steps NFR-5/6/7/9, FR-9/15/16/17, IME 3.7 NOT run; accepted as residual and must be listed in PR Known Limitations; checklist results stay Not Found
- [8] final-scope: README rewritten for the app; traceability v15; doc statuses flipped to Approved by orchestrator; OPEN semantic conflict: .claude/rules/security.md says provide .env.example, plan/architecture (section 10) decided none because app reads no secrets (PORT optional, no .env loader) - human decision requested at G8; remaining upstream drift D-1, D-17, D-27, D-28, DR-31, DR-32 and code-review "uncommitted" wording carried as known limitations
- [8] G8 approved by human (2026-12-14): commit draft, push feature/simple-todo-app, open PR against main (no merge). .env.example decision: NOT added (app reads no secrets, PORT optional, nothing loads .env); documented human-approved exception to security.md, recorded in PR Known Limitations item 4
