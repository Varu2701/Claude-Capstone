# Traceability Matrix

Based on: docs/requirements.md (Version 5), docs/architecture.md (Version 4), docs/design-review.md (Version 3, Rounds 1-3), docs/impl-plan.md (Version 1)   Version: 7   Status: Draft

Plan tasks come from docs/impl-plan.md (Version 1, section 7 and the task table, T-01 to T-23). Stage 5 group P0 (T-01 to T-06) is recorded: `npm test` ran 41 tests, 0 failed. `npm audit` did not run (registry unreachable) and is not reported as clean. Later groups extend the Code and Test columns. Architecture component names come from docs/architecture.md section 12 (source paths are in section 10). A cell reads `Not Found` until the downstream artifact exists. Status `Planned` means a plan task exists and no code yet. `In progress` means some code exists and other planned parts are pending. The Design findings column lists the design-review findings (`DR-n`, docs/design-review.md) that changed or constrain that row; DR-1 to DR-31 are Resolved (DR-1 to DR-30 folded into architecture v4, architecture section 13; DR-31 fixed by requirements v5). DR-32 is Low and open (section 3).

## 1. Story item to requirements
| Source item (user-story/_extracted.md) | Requirements |
|----------------------------------------|--------------|
| S1 Add new tasks with a title | FR-1, FR-2, FR-3, FR-4, FR-6, FR-15, FR-17 |
| S2 View all added tasks | FR-5, FR-6, FR-7, FR-16 |
| S3 Mark tasks as completed | FR-8, FR-6, FR-15 |
| S4 Edit existing tasks | FR-10, FR-11, FR-2, FR-6, FR-15 |
| S5 Delete tasks | FR-12, FR-6, FR-15 |
| S6 Distinguish completed and pending | FR-9, NFR-6 |
| Implied: storage failure, corrupt data | FR-13, FR-14, NFR-3, NFR-4 |
| Implied: accessibility of status changes (WCAG 4.1.3) | FR-15, NFR-6, NFR-8 |
| Implied: app must be served over HTTP to run | FR-16, NFR-10 |
| Implied: double activation of Add Task (500 ms rule) | FR-1, FR-17 |
| Implied: quality attributes | NFR-1 to NFR-12 |
| Acceptance criteria / NFRs in story | Not Found (derived in requirements.md, assumption A1) |

## 1a. Error texts, status messages, fallback and assumptions (docs/requirements.md sections 3 and 6)
| ID | Meaning | Referenced by | Architecture component | Design findings | Plan task(s) | Code / Test |
|----|---------|---------------|------------------------|-----------------|--------------|-------------|
| E1 | `Task title is required.` | FR-2, FR-3, FR-10, FR-17 | `messages.js` (text), `title.js` (`reason: 'empty'`); shown in `#add-error` and the per-row edit error | DR-12, DR-23 | T-03, T-04, T-09, T-12, T-13, T-14 | `src/messages.js`, `src/domain/title.js` / `tests/messages.test.js`, `tests/title.test.js` |
| E2 | `Task title must be 255 characters or fewer.` | FR-2, FR-3, FR-10 | `messages.js` (`tooLongMessage(max)`), `title.js` (owns `MAX_TITLE_LENGTH`, `reason: 'tooLong'`); same placement as E1 | DR-12, DR-29, DR-32 (open) | T-03, T-04, T-09, T-12, T-13 | `src/messages.js`, `src/domain/title.js` / `tests/messages.test.js`, `tests/title.test.js` |
| E3 | `Unable to save the task. Please try again.` | FR-8, FR-12, FR-13, FR-14 | `messages.js`, `todoController.js`; `#add-error`, per-row edit error, `#list-status` | DR-3, DR-17, DR-18, DR-28 | T-03, T-09, T-10, T-12, T-13, T-18 | `src/messages.js` (text only; other components pending) / `tests/messages.test.js` |
| E4 | `Saved tasks could not be read. Your stored data has not been changed.` | FR-14 | `messages.js`, `taskStore.js` (unreadable), `todoController.js` (mode `unreadable`); `#storage-status` | DR-5, DR-13, DR-18, DR-28 | T-03, T-07, T-09, T-12, T-15, T-18 | `src/messages.js` (text only; other components pending) / `tests/messages.test.js` |
| E5 | `Storage is unavailable, so tasks cannot be saved in this browser.` | FR-13, A9, A10 | `messages.js`, `taskStore.js` (unavailable), `main.js`, `todoController.js` (mode `memory`); `#storage-status` | Not Found | T-03, T-09, T-12, T-15 | `src/messages.js` (text only; other components pending) / `tests/messages.test.js` |
| SM1 | `Task added` | FR-15 | `messages.js`, `todoController.js` (announcement), `view.js` (`#status`), `index.html` | DR-7, DR-26 | T-03, T-10, T-11, T-12, T-21 | `src/messages.js` (text only; other components pending) / `tests/messages.test.js` |
| SM2 | `Task updated` | FR-15 | same as SM1 | DR-7, DR-26 | T-03, T-10, T-12, T-21 | `src/messages.js` (text only; other components pending) / `tests/messages.test.js` |
| SM3 | `Task marked completed` | FR-15 | same as SM1 | DR-7, DR-26 | T-03, T-10, T-12, T-21 | `src/messages.js` (text only; other components pending) / `tests/messages.test.js` |
| SM4 | `Task marked pending` | FR-15 | same as SM1 | DR-7, DR-26 | T-03, T-10, T-12, T-21 | `src/messages.js` (text only; other components pending) / `tests/messages.test.js` |
| SM5 | `Task deleted` | FR-15 | same as SM1 | DR-7, DR-26 | T-03, T-10, T-12, T-21 | `src/messages.js` (text only; other components pending) / `tests/messages.test.js` |
| F1 | `This app must be opened through a web server. Run npm start.` | FR-16 | `index.html` (static paragraph), `messages.js`, `main.js` (hides it) | DR-9 | T-03, T-11, T-15 | `src/messages.js` (text only; other components pending) / `tests/messages.test.js` |
| A1-A14 | Assumptions awaiting product owner confirmation (requirements OI-3; A13 already approved) | A3 covers E1-E4, A9 covers E5, A10 covers the in-memory fallback in FR-13, A11 covers SM1-SM5 and F1, A12 covers polite announcements, A13 covers the 500 ms window, A14 covers the unchanged-title Save (FR-10, FR-15) | A5 ids: `main.js`, `ids.js`, `tasks.js`. A7 display follows stored state: `todoController.js` commit-after-save. A10: mode `memory`. A13: `view.js` (`SUPPRESS_EMPTY_SUBMIT_MS`, injected `now`). A14: `todoController.js` (`saveEdit` closes edit without `save` or announcement). A11, A12: `messages.js`, `view.js`. Others have no component | DR-17 (A14), DR-23 (A13), DR-26 (A11) | A5: T-05, T-15. A7, A10: T-09, T-15. A11, A12: T-03, T-10, T-12. A13: T-14. A14: T-10. Others: Not Found | A5: `src/domain/ids.js` / `tests/ids.test.js`. A11 (text): `src/messages.js` / `tests/messages.test.js`. Others: Not Found |

## 2. Requirement to downstream artifacts
| Requirement | Source item | Architecture component | Design findings | Plan task(s) | Code file(s) | Test(s) | Status |
|-------------|-------------|------------------------|-----------------|--------------|--------------|---------|--------|
| FR-1 | S1 | `view.js` (add form, 500 ms empty-submit suppression), `todoController.js`, `tasks.js` | DR-3, DR-6, DR-23 | T-09, T-10, T-12, T-14 | Not Found | Not Found | Planned |
| FR-2 | S1, S4 | `title.js`, `tasks.js`, `messages.js` | DR-12, DR-13, DR-15 | T-04, T-06, T-09 | `src/domain/title.js`, `src/domain/tasks.js`, `src/messages.js` | `tests/title.test.js`, `tests/tasks.test.js`, `tests/messages.test.js` | In progress |
| FR-3 | S1 | `title.js`, `todoController.js`, `view.js`, `messages.js` | DR-3, DR-18 | T-03, T-04, T-09, T-12, T-14, T-22 | `src/domain/title.js`, `src/messages.js` (title and message part only) | `tests/title.test.js`, `tests/messages.test.js` | In progress |
| FR-4 | S1 | `tasks.js`, `ids.js`, `main.js` (id source wiring), `todoController.js` | DR-4, DR-14 | T-05, T-06, T-09, T-12, T-15 | `src/domain/tasks.js`, `src/domain/ids.js` (main.js wiring pending) | `tests/tasks.test.js`, `tests/ids.test.js` | In progress |
| FR-5 | S2 | `tasks.js` (array order), `view.js` | DR-1 | T-06, T-09, T-12 | `src/domain/tasks.js` (array order; view.js pending) | `tests/tasks.test.js` | In progress |
| FR-6 | S1-S5 | `taskStore.js`, `todoController.js` | DR-5, DR-21, DR-22 | T-07, T-08, T-09, T-15, T-18 | Not Found | Not Found | Planned |
| FR-7 | S2 | `taskStore.js`, `todoController.js`, `view.js` | Not Found | T-07, T-09, T-12, T-15, T-18 | Not Found | Not Found | Planned |
| FR-8 | S3 | `tasks.js`, `todoController.js`, `view.js` | DR-1, DR-3 | T-06, T-09, T-10, T-13, T-18 | `src/domain/tasks.js` (toggleTask; controller and view pending) | `tests/tasks.test.js` | In progress |
| FR-9 | S6 | `view.js`, `styles.css`, `tests/manual/checklist.md` | DR-8 | T-11, T-12, T-13, T-20 | Not Found | Not Found | Planned |
| FR-10 | S4 | `title.js`, `tasks.js`, `todoController.js` (unchanged title: close edit, no `save`, no SM2; A14), `view.js` | DR-2, DR-15, DR-17, DR-19 | T-04, T-06, T-10, T-13 | `src/domain/title.js`, `src/domain/tasks.js` (editTitle; controller and view pending) | `tests/title.test.js`, `tests/tasks.test.js` | In progress |
| FR-11 | S4 | `tasks.js`, `todoController.js` | DR-2 | T-06, T-10, T-13 | `src/domain/tasks.js` (editTitle; controller pending) | `tests/tasks.test.js` | In progress |
| FR-12 | S5 | `tasks.js`, `todoController.js`, `view.js` | DR-1, DR-2 | T-06, T-09, T-10, T-13, T-18 | `src/domain/tasks.js` (deleteTask; controller and view pending) | `tests/tasks.test.js` | In progress |
| FR-13 | Implied (uses E3, E5; assumptions A7, A10) | `taskStore.js`, `todoController.js` (modes), `main.js`, `messages.js` | DR-3, DR-5, DR-20 | T-03, T-07, T-08, T-09, T-10, T-15, T-18 | `src/messages.js` (E3, E5 text only) | `tests/messages.test.js` | In progress |
| FR-14 | Implied | `taskStore.js`, `todoController.js`, `messages.js` | DR-5, DR-13, DR-20, DR-28 | T-03, T-07, T-08, T-09, T-18 | `src/messages.js` (E3, E4 text only) | `tests/messages.test.js` | In progress |
| FR-15 | S1, S3, S4, S5 | `messages.js` (SM1-SM5), `todoController.js` (announcement after success only), `view.js` (`#status` re-announce), `index.html` (polite `#status` at load); unchanged-title Save announces nothing (A14) | DR-7, DR-17, DR-26, DR-27 | T-03, T-10, T-11, T-12, T-13, T-21 | `src/messages.js` (SM1-SM5 text only) | `tests/messages.test.js` | In progress |
| FR-16 | S2, Implied | `index.html` (static F1 paragraph), `messages.js` (F1), `main.js` (hides F1), `scripts/serve.js`, `package.json` (`start` script) | DR-9, DR-24, DR-25, DR-27 | T-01, T-03, T-11, T-15, T-16 | `src/messages.js` (F1 text), `package.json` (`start` script; `scripts/serve.js` pending) | `tests/messages.test.js` | In progress |
| FR-17 | S1, Implied | `view.js` (`SUPPRESS_EMPTY_SUBMIT_MS`, `lastAddAt`, injected `now`), `title.js` (`reason: 'empty'`), `main.js` (clock wiring), `tests/helpers/fakeClock.js`, `tests/manual/checklist.md` | DR-6, DR-23, DR-27, DR-32 (open) | T-14, T-15, T-20, T-22 | Not Found | Not Found | Planned |
| NFR-1 | Implied | `view.js`, `security.test.js` | DR-4 | T-12, T-17 | Not Found | Not Found | Planned |
| NFR-2 | Implied | `index.html` (CSP), all modules (no network APIs), `scripts/serve.js` (local only), `security.test.js` | DR-11, DR-24, DR-25 | T-11, T-15, T-16, T-17, T-23 | Not Found | Not Found | Planned |
| NFR-3 | Implied | `taskStore.js`, `todoController.js` (commit after save) | DR-5, DR-20, DR-28 | T-02, T-07, T-08, T-09, T-10, T-18 | Not Found | Not Found | Planned |
| NFR-4 | Implied | `taskStore.js`, architecture section 6 schema | DR-22 | T-07, T-08 | Not Found | Not Found | Planned |
| NFR-5 | Implied | `view.js` (fragment, delegation), `tests/manual/perf.html`, `tests/manual/perf.js`, `scripts/serve.js` (serves `tests/manual/`), `tests/manual/checklist.md` | DR-8, DR-24 | T-12, T-19, T-20 | Not Found | Not Found | Planned |
| NFR-6 | S6 | `view.js`, `index.html`, `styles.css`, `messages.js` (SM1-SM5), `todoController.js` (announcement), `tests/manual/checklist.md` | DR-1, DR-7, DR-8 | T-03, T-10, T-11, T-12, T-20, T-21 | `src/messages.js` (SM1-SM5 text only) | `tests/messages.test.js` | In progress |
| NFR-7 | Implied | `view.js` (focus restoration, keyboard handling), `styles.css`, `tests/manual/checklist.md` | DR-1, DR-19 | T-11, T-13, T-20, T-21 | Not Found | Not Found | Planned |
| NFR-8 | Implied | `view.js`, `index.html` (alert and status regions), `todoController.js` (message placement) | DR-18 | T-03, T-10, T-11, T-12, T-13, T-14, T-21 | `src/messages.js` (text only) | `tests/messages.test.js` | In progress |
| NFR-9 | Implied | `index.html`, `main.js`, `ids.js` (standard APIs only, id fallback), `tests/manual/checklist.md` | DR-8, DR-14 | T-05, T-11, T-15, T-20 | `src/domain/ids.js` (id fallback) | `tests/ids.test.js` | In progress |
| NFR-10 | Implied | `package.json` (no dependencies, exactly one dev dependency `jsdom`, `engines`), `scripts/serve.js`, project structure, `main.js` | DR-8, DR-10, DR-27, DR-30 | T-01, T-15, T-16, T-17, T-23 | `package.json` (no dependencies, one exact-pinned devDependency `jsdom` 31.2.0, `engines`), `package-lock.json` | Not Found (checked by review only) | In progress |
| NFR-11 | Implied | `tests/` with injected fakes (storage, clock) and jsdom; all modules use dependency injection | DR-10, DR-21 | T-01, T-02, T-18, T-23 | `tests/helpers/fakeStorage.js`, `tests/helpers/fakeClock.js`, `tests/helpers/dom.js`; injected `crypto`, `now`, `random` in `ids.js` | `tests/helpers.test.js`, `tests/ids.test.js` | In progress |
| NFR-12 | Implied | `title.js`, `ids.js`, `taskStore.js` (load schema check) | DR-4, DR-13 | T-04, T-05, T-07, T-17 | `src/domain/title.js`, `src/domain/ids.js` (`taskStore.js` pending) | `tests/title.test.js`, `tests/ids.test.js` | In progress |

## 3. Open design-review findings
| ID | Severity | Status | Affects | Summary | Owner |
|----|----------|--------|---------|---------|-------|
| DR-31 | Low | Resolved | requirements section 3 | Stale "calls them S1-S5" clause removed in requirements v5. docs/design-review.md still lists it as Open | design-reviewer (update status) |
| DR-32 | Low | Open | FR-17, `messages.js` | (a) FR-17 has no whitespace-only scenario and says "empty submit" (architecture: empty after trimming). (b) `messages.js` Outputs cell says "Frozen constants" but it also exports `tooLongMessage` | (a) requirements-analyst, (b) architect; non-blocking |

## 4. Plan consistency (docs/impl-plan.md)
| Check | Result |
|-------|--------|
| impl-plan section 7 equals the union of task `Covers` columns for FR-1 to FR-17 and NFR-1 to NFR-12 | In sync |
| Every file in architecture section 10 (except README, .gitignore, CHANGELOG, docs) has an owning task | In sync: package files T-01, helpers T-02, src T-03 to T-15, index.html and styles.css T-11, scripts/serve.js T-16, tests/manual/perf.* T-19, checklist.md T-20 |
| Every test file in architecture section 9 appears in a task | In sync (title, ids, tasks, taskStore, todoController, view, security, serve; fake clock in T-02) |
| Task dependency IDs exist, point to earlier rows, no cycle; Mermaid graph equals the table | In sync |
| Plan matches requirements v5 (500 ms rule, exact CSP, key names, one pinned dev dependency, engines node >=20, no `.env.example`) | In sync at plan time. After T-01, `package.json` `engines.node` is `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` (jsdom 31.2.0 requirement; plan risk 1 allowed this). Architecture still says `>=20` (section 5, D-1) |
| Test files in the plan but not in the architecture section 10 tree: `tests/helpers.test.js`, `tests/messages.test.js`, `tests/page.test.js`, `tests/main.test.js`, `tests/view.suppress.test.js`, `tests/view.a11y.test.js`, `tests/integration.test.js`, `tests/perf.test.js`, `tests/checklist.test.js` | Additive, not a conflict. Architecture owner may list them at its next revision |

## 5. Implementation drift (stage 5, group P0)
| ID | Doc says | Code says | Owner |
|----|----------|-----------|-------|
| D-1 | docs/architecture.md section 10 `package.json` line: `"engines": node >=20`; section 8 and R9 give the minimum as 20; docs/design-review.md DR-30 resolution quotes `>=20` | `package.json` `engines.node` is `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` | architect (R9 anticipated the rise) |
| D-2 | docs/impl-plan.md T-01 text may state `>=20`; risk 1 allows raising it | Same as D-1 | implementer (record the final range in the plan or commit) |
| D-3 | Not applicable | `npm audit` did not run (registry unreachable); no audit result exists | code-reviewer, verifier (run it) |
