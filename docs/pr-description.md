# feat: add simple to-do web app with local persistence

## 🤖 AI-Assisted Pull Request

This pull request was created with the assistance of an AI-driven SDLC workflow.

AI assistance was used for requirements analysis, planning, design, implementation and supporting documentation, as applicable to this PR.

**Human Review Required:**
All generated changes and supporting evidence must be reviewed and validated by a human before approval and merging.

## Summary
This PR adds a browser-only To-Do application for Jira story EPMCDMETST-77147 ("Develop a Simple To-Do Application"). Users add, complete, edit and delete tasks. Tasks persist in `localStorage` under one versioned key, with defined messages for validation and storage errors (E1-E5), and a small loopback-only dev server (`npm start`) serves the app. The work was produced through the agent-driven SDLC; a human approved each gate G0 to G7, and no agent merges this PR.

Stage status: automated verification PASS; overall verdict BLOCKED on human-run browser steps, accepted by the human at G7 as a known residual (see Known Limitations).

## Changes Made
All 50 files in `git diff --name-only main...HEAD` are listed. Task and requirement IDs come from `docs/impl-plan.md` and `docs/traceability.md` section 2.

### Application source (added)
- `index.html` — added — page shell, exact CSP meta tag, label, input, polite status region, F1 fallback text (FR-1, FR-15, FR-16, NFR-1, NFR-2, NFR-6)
- `styles.css` — added — completed strikethrough, visible focus, forced-colours rules, `.error:empty` hiding (FR-9, NFR-6, NFR-7)
- `src/main.js` — added — composition root; hides F1 after start, wires storage, clock and id source (FR-4, FR-16, NFR-9)
- `src/messages.js` — added — frozen message texts E1-E5, SM1-SM5, F1 and `tooLongMessage` (FR-3, FR-15)
- `src/domain/title.js` — added — trim and 1-255 code point validation, owns `MAX_TITLE_LENGTH` (FR-2, FR-3, NFR-12)
- `src/domain/ids.js` — added — id generation (`randomUUID` with fallback) and id validation (FR-4, NFR-9, NFR-12)
- `src/domain/tasks.js` — added — pure add, toggle, edit, delete operations that keep order (FR-4, FR-5, FR-8, FR-10 to FR-12)
- `src/storage/taskStore.js` — added — versioned `localStorage` load and save, backup of unreadable data, E4 and E5 handling (FR-6, FR-7, FR-13, FR-14, NFR-3, NFR-4, NFR-12)
- `src/controller/todoController.js` — added — application state, error and announcement rules, revert on failed write (FR-1 to FR-15)
- `src/ui/view.js` — added — DOM rendering with `textContent` only, focus management, IME guard, 500 ms empty-submit window (FR-3, FR-9, FR-10, FR-15, FR-17, NFR-1, NFR-6, NFR-7)
- `scripts/serve.js` — added — static dev server, loopback only, file allow-list, path traversal rejection, busy-port message (FR-16, NFR-10; fix for CR-1)

### Project configuration (added)
- `package.json` — added — `npm start` and `npm test` scripts, `engines`, one exact-pinned dev dependency `jsdom` 31.2.0 (NFR-10)
- `package-lock.json` — added — lockfile for the pinned `jsdom` dependency tree (NFR-10)

### Tests and test helpers (added)
- `tests/title.test.js` — added — title validation boundaries 1/254/255/256, Unicode (FR-2, FR-3)
- `tests/ids.test.js` — added — id generation, fallback, id validation (FR-4, NFR-9, NFR-12)
- `tests/tasks.test.js` — added — pure task operations (FR-4, FR-5, FR-8, FR-10 to FR-12)
- `tests/messages.test.js` — added — exact message texts (FR-3, FR-15)
- `tests/taskStore.test.js` — added — persistence, unreadable-data cases, backup, quota (FR-6, FR-7, FR-13, FR-14, NFR-3, NFR-4, NFR-12)
- `tests/todoController.test.js` — added — controller behaviour and announcements (FR-1 to FR-15)
- `tests/view.test.js` — added — rendering, focus, edit mode, IME Enter (FR-3, FR-5, FR-9, FR-10, NFR-1, NFR-7)
- `tests/view.suppress.test.js` — added — FR-17 empty-submit window boundaries (FR-17)
- `tests/view.a11y.test.js` — added — accessible names, alert and status regions (FR-15, NFR-6, NFR-8)
- `tests/page.test.js` — added — static page structure, CSP, F1, CSS rules (FR-9, FR-16, NFR-6)
- `tests/main.test.js` — added — composition root wiring, no-network spies (FR-16, NFR-2, NFR-9; fix for CR-3)
- `tests/integration.test.js` — added — full-stack storage failures and reload scenarios (FR-6, FR-7, FR-13, FR-14, NFR-3; consolidated for CR-4)
- `tests/security.test.js` — added — banned DOM and network tokens, CSP, package.json shape, secret scan (NFR-1, NFR-2, NFR-10, NFR-12)
- `tests/serve.test.js` — added — static server routing, 32 traversal cases, MIME, headers, busy port (FR-16, NFR-10; CR-1)
- `tests/perf.test.js` — added — checks the manual perf page renders 1,000 rows, no timing assertion (NFR-5)
- `tests/checklist.test.js` — added — manual checklist covers the required requirements (NFR-5, NFR-6, NFR-7, NFR-9, FR-9, FR-17)
- `tests/helpers.test.js` — added — tests for fake storage and fake clock (NFR-11)
- `tests/verification.test.js` — added — five gap-fill tests added at Stage 7 (FR-6, FR-9, FR-10 to FR-13, FR-15, FR-17, NFR-4)
- `tests/helpers/csp.js` — added — single shared CSP string for tests (CR-4)
- `tests/helpers/dom.js` — added — jsdom page helper (NFR-11)
- `tests/helpers/fakeClock.js` — added — injectable clock (FR-17, NFR-11)
- `tests/helpers/fakeStorage.js` — added — fake `localStorage` with failure modes (FR-13, FR-14, NFR-11)
- `tests/helpers/viewFixture.js` — added — shared view fixture and `withViewFixture` (CR-4)
- `tests/manual/checklist.md` — added — manual browser steps; every result cell reads `Not Found` (NFR-5, NFR-6, NFR-7, NFR-9, FR-9, FR-15, FR-16, FR-17)
- `tests/manual/perf.html` — added — manual 1,000-task render benchmark page (NFR-5)
- `tests/manual/perf.js` — added — benchmark script for `perf.html` (NFR-5)

### Documentation (added or modified)
- `README.md` — modified — rewritten for the app: setup, `PORT`, usage, tests, structure (docs-sync, final scope)
- `docs/requirements.md` — added — requirements FR-1 to FR-17, NFR-1 to NFR-12, messages
- `docs/architecture.md` — added — architecture, module layout, storage format, test strategy
- `docs/design-review.md` — added — design review findings DR-1 to DR-32
- `docs/impl-plan.md` — added — tasks T-01 to T-23
- `docs/code-review.md` — added — code review findings CR-1 to CR-11, two rounds
- `docs/traceability.md` — added — requirement to code to test matrix (version 15), drift list
- `docs/verification-report.md` — added — Stage 7 verification report

### Pipeline configuration and state
- `.claude/agents/implementer.md` — modified — adds the line `model: sonnet` to the implementer agent (CR-5; outside T-01 to T-23)
- `.sdlc/state.md` — added — pipeline state log maintained by the orchestrator
- `.sdlc/retry-log.md` — added — pipeline retry log maintained by the orchestrator

## Test Evidence
Source: `docs/verification-report.md` (Stage 7, commit `209a81a`, Node v26.13.1) and a re-run of `npm test` for this PR on the HEAD checkout.

Command: `npm test` (runs `node --test`), re-run for this PR:

```text
> simple-todo-app@1.0.0 test
> node --test
...
ℹ tests 263
ℹ suites 0
ℹ pass 263
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1525.1347
```

Command: `npm audit` (from `docs/verification-report.md`, exit 0):

```text
found 0 vulnerabilities
```

Live server check (`PORT=18765 node scripts/serve.js`, `curl --path-as-is`, from `docs/verification-report.md`):
- `GET /`, `/index.html`, `/styles.css`, `/src/main.js`, `/src/ui/view.js`, `/tests/manual/perf.html`: 200, correct content types (`text/javascript` for modules), `X-Content-Type-Options: nosniff` on every response. All 8 modules of the import graph return 200.
- `/../package.json`, `/%2e%2e/package.json`, `/src/%2e%2e/package.json`, `/src/..%5cpackage.json`, `/package.json`, `/.git/config`, `/.env`, `/scripts/serve.js`, `/docs/requirements.md`, `/node_modules/jsdom/package.json`: 404 with body `Not Found`.
- `/%zz`: 400 `Bad Request`. `/src/missing.js`: 404. `POST /`: 405 with `Allow: GET, HEAD`. `HEAD /styles.css`: 200.
- Second server on the same port: `Port 18765 is unavailable. Set PORT to another value.`, exit 1, no stack trace.
- `PORT=abc`: serves on `http://127.0.0.1:8080/` (silent fallback, drift D-17).

Requirements-to-test coverage (29 requirements, FR-1 to FR-17 and NFR-1 to NFR-12; `docs/traceability.md` section 6.2):
- 19 automated only: FR-2 to FR-8, FR-11 to FR-14, NFR-1, NFR-2, NFR-3, NFR-4, NFR-8, NFR-10, NFR-11, NFR-12.
- 9 automated plus a manual criterion with no result: FR-1, FR-9, FR-10, FR-15, FR-16, FR-17, NFR-6, NFR-7, NFR-9.
- 1 manual only: NFR-5.
- 0 uncovered. 19 + 9 + 1 + 0 = 29.
- The verification report counts the same 29 as 19 Pass, 8 Pass (automated) with manual `Not Found`, and 2 manual only (NFR-5, NFR-9); the only difference is how NFR-9 is classed.

Other checks recorded in the report: no skipped, removed or weakened tests since the previous round (258 baseline plus 5 added); no banned DOM tokens (`innerHTML`, `eval`, `document.write` and similar) in `src/`, `scripts/`, `tests/manual/` or `index.html`; no secret-shaped strings except the scanner's own regex line in `tests/security.test.js`; `.env` is not tracked. Coverage percentage: Not Found (no coverage tool is configured). Linter and type checker: Not Found (none configured).

Verdict from the report: automated PASS; overall BLOCKED on human-run browser steps (accepted at G7).

## Known Limitations
1. **Manual browser checks were NOT run.** Every result cell in `tests/manual/checklist.md` is `Not Found`. Not run: NFR-5 render timing for 1,000 tasks (no automated timing assertion exists); NFR-6 axe, contrast tool and screen reader; NFR-7 real keyboard-only run; NFR-9 eight-browser smoke run (Chrome, Edge, Firefox, Safari, latest and previous); FR-9 forced colours; FR-15 screen-reader announcement; FR-16 real `file://` open (step 6.16); FR-17 real double click; FR-13 and FR-14 blocked-storage steps (6.13, 6.14); IME step 3.7 (Safari). The human accepted this residual at gate G7 (verdict BLOCKED on human-run steps, automated PASS). jsdom is not a browser, so layout, CSS, focus visibility, real key events and rendering time are unverified, not failed. The suite was run on Node v26.13.1 only; `engines` also allows `^22.22.2` and `^24.15.0`. "Passes with the network disabled" (NFR-11) was shown by inspection, not by an offline run.
2. **Open code-review findings** (`docs/code-review.md`, none a Blocker or Major):
   - CR-5 (Minor): the one-line addition `model: sonnet` in `.claude/agents/implementer.md`. This is a pipeline-config change chosen by the human and is outside tasks T-01 to T-23. Reviewers may ask to split it into a separate PR.
   - CR-7 (Suggestion): `createView` in `src/ui/view.js` is long; optional split into `src/ui/focus.js`.
   - CR-8 (Suggestion): `rebuildTasks(document)` in `src/storage/taskStore.js` shadows the DOM global name.
   - CR-9 (Suggestion): `closeEditUnchanged` in `src/controller/todoController.js` repeats `cancelEdit`.
   - CR-10 (Suggestion): camelCase file names (architecture) conflict with the kebab-case default in the `js-implementation` skill.
   - CR-11 (Suggestion): banned-token scans cover `src/` only; extra secret-scan patterns optional.
   - Fixed in round 2 and committed: CR-1, CR-2, CR-3, CR-4, CR-6.
3. **Documentation drift owned by other agents, still open** (`docs/traceability.md` section 9.3):
   - D-1: `docs/architecture.md` says Node `>=20`; `package.json` `engines` is `^22.22.2 || ^24.15.0 || >=26.0.0`. `package.json` applies.
   - D-17: an invalid `PORT` silently falls back to 8080 (observed live; not in requirements).
   - D-27 and D-28: `docs/impl-plan.md` T-15 text lists scenarios that moved to `tests/integration.test.js`; the `serve.js` startup-error behaviour and the keyCode 229 Enter guard are not described in the architecture or in T-13 and T-16.
   - DR-31 (status still Open in `docs/design-review.md`, resolved by requirements v5) and DR-32 (FR-17 whitespace-only wording; `messages.js` Outputs cell omits `tooLongMessage`) are wording items.
   - `docs/code-review.md` still describes the round 2 fixes as uncommitted; they are committed in `209a81a`.
4. **`.env.example` is intentionally not provided.** The app reads no secrets; `PORT` is optional and no `.env` loader exists. `.claude/rules/security.md` says "Provide `.env.example`". The human decided at gate G8 (2026-12-14) not to add the file and to keep the plan as is: the app reads no secrets, `PORT` is the only optional variable (documented in `README.md`), and nothing loads a `.env` file, so an example file would configure nothing. This is a documented, human-approved exception to that rule.
5. **No linter, type checker or coverage tool is configured.** Coverage percentage: Not Found. Adding a coverage tool would break NFR-10 (exactly one dev dependency).
6. **F-7 (optional, accessibility):** `.error:empty { display: none }` may stop some screen readers announcing a `role="alert"` region that changes from hidden to visible. Not proven wrong; check at manual step 2.7. If it fails there, keep the regions rendered but visually collapsed.

## Reviewer Checklist
- [ ] Requirements in `docs/requirements.md` are met (FR/NFR table in `docs/traceability.md` section 2 checked)
- [ ] Architecture matches `docs/architecture.md`; deviations are documented (D-1 engines range, D-17 `PORT` fallback listed above)
- [ ] Run `npm install && npm test`: expect 263 tests, 263 pass, 0 fail, 0 skipped
- [ ] Run `npm audit`: expect 0 vulnerabilities; confirm `jsdom` 31.2.0 is the only dependency and it is a dev dependency
- [ ] Run `npm start`, open `http://127.0.0.1:8080/`, and try add, Enter, complete, edit (Save, Cancel, Escape), delete, reload
- [ ] Try an empty title, a 256-character title and a markup title such as `<img src=x onerror=alert(1)>`; each must show the error or render as plain text
- [ ] Open `index.html` straight from the file system: the "must be opened through a web server" message shows (FR-16, manual step 6.16)
- [ ] Run, or knowingly accept as residual, the manual steps in `tests/manual/checklist.md` (all results are `Not Found`)
- [ ] Review the CR-5 line (`model: sonnet` in `.claude/agents/implementer.md`); keep it in this PR or ask to split it out
- [ ] No secrets/tokens in code, config, fixtures, logs, or output (`.env` is git-ignored and untracked)
- [ ] Input validation and error handling reviewed (storage quota, unreadable data, storage blocked, path traversal on the dev server, busy port)
- [ ] Tests cover happy path and Not Found / missing-field cases; all pass
- [ ] Dependencies reviewed; no known-vulnerable versions
- [ ] Docs in sync: `README.md`, `CHANGELOG.md`, `docs/traceability.md`; confirm the documented decision not to add `.env.example` (Known Limitations item 4)
- [ ] Known limitations acceptable

🤖 Generated with [Claude Code](https://claude.com/claude-code)
