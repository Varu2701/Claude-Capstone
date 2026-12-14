# Verification Report — Develop a Simple To-Do Application (Jira EPMCDMETST-77147)

Based on: docs/requirements.md (Version 5), docs/architecture.md (Version 4, section 9), docs/traceability.md (Version 13), docs/code-review.md (Version 2)   Version: 1   Status: Approved

Date: 2026-12-14   Stage 7 attempt: 1   Branch: `feature/simple-todo-app`   Commit verified: `209a81a` (clean tree before this stage)   Node: v26.13.1

## Verdict

**Overall: BLOCKED on human-run browser steps. Automated verification: PASS.**

- Automated: 263 tests, 263 pass, 0 fail, 0 skipped, 0 todo. `npm audit`: 0 vulnerabilities. No defects found. Live HTTP checks of `scripts/serve.js` all matched the requirements.
- Why BLOCKED and not PASS: the `verification` skill allows PASS only when every Must criterion has a passing test. Three Must criteria have a measurable target that only a real browser can measure, and this agent has no browser, axe, screen reader or second browser engine:
  - NFR-5 (render under 100 ms for 1,000 tasks) has no automated assertion at all (jsdom timing is not Chrome timing).
  - NFR-6 (0 axe violations, contrast, screen reader) and NFR-9 (8 browser versions) are only partly covered by jsdom proxies.
  - FR-9 forced colours, FR-15 screen-reader announcement, FR-16 real `file://` open, FR-17 real double click and step 3.7 (Safari IME) are the same kind of residual.
- Why not FAIL: nothing failed, no acceptance criterion contradicts the code, and no regression was found.
- No manual result has been invented. Every result cell in `tests/manual/checklist.md` still reads `Not Found`.
- Human decision at the gate: either run the manual steps in section "Requires human execution" and record the results, or accept the residual risk knowingly. The pull request must list the residual as a known limitation if it is accepted.

## Commands Run
| # | Command | Exit | Result | Duration |
|---|---------|------|--------|----------|
| 1 | `git status --short`; `git rev-parse --short HEAD`; `node --version` | 0 | clean tree; `209a81a`; `v26.13.1` | under 1 s |
| 2 | `npm test` (`node --test`), first run, before my added file | 0 | 258 tests, 258 pass, 0 fail, 0 skipped | duration_ms 1418 |
| 3 | `node --test tests/verification.test.js` (my new gap tests) | 0 | 5 tests, 5 pass | duration_ms 944 |
| 4 | `npm test`, final run, with my added file | 0 | 263 tests, 263 pass, 0 fail, 0 cancelled, 0 skipped, 0 todo | duration_ms 1556 |
| 5 | `npm audit` | 0 | found 0 vulnerabilities | under 2 s |
| 6 | `PORT=18765 node scripts/serve.js` plus `curl` requests (section "Live server check") | 0 | all expected statuses and headers | about 5 s |
| 7 | `PORT=18765 node scripts/serve.js` while the first server held the port | 1 | one line, no stack trace | under 1 s |
| 8 | `PORT=abc timeout 2 node scripts/serve.js` | 124 (timeout kill) | `Serving on http://127.0.0.1:8080/` (invalid PORT falls back to 8080) | 2 s |
| 9 | `grep` scans: banned DOM tokens, secret shapes, absolute local paths, TBD, `.env` tracked, `confirm(` | n/a | no hits (details in section "Security and hygiene spot-checks") | under 1 s |
| 10 | ID, link, path and fence checks over `docs/*.md` | n/a | see section "Documentation consistency" | under 1 s |

Coverage: Not Found: no coverage tool is configured (no `c8`; adding one would break NFR-10 "exactly one dev dependency").
Linter and type checker: Not Found: none configured.

## Test Results
Unit and integration run together under `node --test` (no separate integration command exists): 263 passed / 0 failed / 0 skipped.
Baseline in the previous record (docs/code-review.md round 2, docs/traceability.md v13): 258 passed. Now 263 = 258 + 5 tests that I added in `tests/verification.test.js`.

## Acceptance Criteria Coverage

Result column: `Pass` means the cited automated test ran green this session and I read it to confirm it asserts the criterion. `Pass (automated); manual: Not Found` means automated tests cover everything that can run under Node and jsdom, and a manual step with no result remains. File names are in `tests/`.

| Requirement | Test(s) that assert it (file: test name, abbreviated) | Result |
|-------------|--------------------------------------------------------|--------|
| FR-1 add; Enter; double click | `todoController.test.js`: FR-1 FR-4 add success stores, clears errors and announces SM1. `view.suppress.test.js`: FR-1 FR-17 Enter plus click dispatched synchronously give one task, no E1, one SM1. `view.test.js`: FR-13 E3 on failed add keeps typed text and a retry succeeds (add via form submit). Enter key itself is native browser form behaviour: manual 6.1 and 3.1 | Pass (automated); manual: Not Found (native Enter) |
| FR-2 trim, 1-255 code points | `title.test.js`: FR-2 title is trimmed; FR-3 length boundaries 1, 254, 255 accepted and 256 rejected; FR-3 255 emoji accepted and 256 emoji rejected; NFR-1 script text is accepted unchanged; FR-3 whitespace around 255 characters is not counted. `view.test.js`: NFR-1 markup in titles renders as text. `todoController.test.js`: FR-1 FR-4 (trim, stored `Buy milk`) | Pass |
| FR-3 inline E1/E2, text kept, no task | `view.test.js`: FR-3 E1 and E2 appear in #add-error, typed text is kept, aria-invalid is set then cleared (also asserts the list is unchanged and the error clears on the next valid add). `todoController.test.js`: FR-3 add rejects empty with E1 and does not save; FR-3 add rejects 256 code points with E2 and accepts 255. `messages.test.js`: exact texts | Pass |
| FR-4 pending, cleared input, unique id, duplicates | `tasks.test.js`: FR-2 FR-4 add appends a pending task; FR-4 duplicate titles get distinct ids; FR-5 add appends second item. `view.test.js`: FR-3 test asserts input cleared after a valid add. `ids.test.js`, `main.test.js`: NFR-9 FR-4 app works with crypto absent (fallback ids) and uses randomUUID | Pass |
| FR-5 creation order, completed stays, edit keeps position | `view.test.js`: FR-5 rows follow array order for 0, 1 and 1,000 tasks; FR-5 FR-9 completed shows checked checkbox. `todoController.test.js`: FR-8 FR-10 FR-11 edit success keeps position and completed. `tasks.test.js`: FR-10 FR-11 edit keeps position and completed. `verification.test.js` (added): FR-6 FR-9 FR-5 NFR-4 reload restores order | Pass |
| FR-6 persistence | `taskStore.test.js`: FR-6 NFR-4 normal save then load round trips; FR-6 load round trips Unicode and combining characters in order. `integration.test.js`: FR-6 NFR-11 Unicode and combining characters survive a reload round trip. `verification.test.js` (added): full-stack reload keeps order, completed state, an edited title and a delete | Pass |
| FR-7 empty first run | `taskStore.test.js`: FR-7 load returns empty when the key is absent; FR-7 load of an empty tasks array. `todoController.test.js`: FR-7 empty storage starts with an empty normal list and no messages. `integration.test.js`: FR-7 empty storage and deleting all tasks then reloading show an empty list with no error | Pass |
| FR-8 toggle, revert on failure | `todoController.test.js`: FR-5 FR-15 toggle announces SM3 then SM4; FR-12 FR-13 failed toggle reverts. `tasks.test.js`: FR-8 toggle twice returns the original. `view.test.js`: FR-8 FR-12 E3 for toggle and delete shows in #list-status and the checkbox reverts. `integration.test.js`: NFR-3 FR-13 quota error on toggle | Pass |
| FR-9 checked box, strikethrough, state text, forced colours | `view.test.js`: FR-5 FR-9 completed shows checked checkbox, strike class and Completed text; pending shows Pending. `page.test.js`: FR-9 NFR-7 styles.css has completed, hidden, focus-visible and forced-colors rules (checks the CSS text only). `verification.test.js` (added): states survive a reload. Forced colours in a real browser: manual 5.1, 5.2 | Pass (automated); manual: Not Found |
| FR-10 inline edit, Save, Cancel, validation, unchanged no-op | `todoController.test.js`: FR-8 FR-10 FR-11 edit success; FR-10 invalid edit keeps draft, shows E1 or E2; FR-10 unchanged title after trim closes edit without save, announcement or E3. `view.test.js`: FR-10 NFR-7 starting an edit swaps in a text input with Save and Cancel; FR-3 FR-10 E1 and E2 show beside the edit field; Enter tests incl. IME. `verification.test.js` (added): view-level Cancel button and unchanged Save write nothing and announce nothing. Safari IME in a real browser: manual 3.7 | Pass (automated); manual: Not Found (3.7) |
| FR-11 completed state kept, invalid or cancel keeps title | `todoController.test.js`: FR-11 cancelEdit restores state; FR-8 FR-10 FR-11 edit success (completed task stays completed); FR-10 invalid edit. `view.test.js`: FR-11 Escape cancels the edit with no announcement. `verification.test.js` (added): completed task edited through the view stays completed | Pass |
| FR-12 immediate delete, no confirm, duplicates, failure | `tasks.test.js`: FR-12 delete removes only the targeted id of two identical titles. `todoController.test.js`: FR-8 remove success; FR-12 FR-13 failed remove keeps the task. `integration.test.js`: NFR-3 FR-13 quota error on remove; FR-7 delete all. `verification.test.js` (added): FR-12 no `confirm`, `prompt` or `alert` call and tasks removed at once (pending and completed) | Pass |
| FR-13 E3, E5, in-memory session | `integration.test.js`: NFR-3 FR-13 quota error on add, toggle, remove; FR-13 failed edit save keeps edit open with E3; FR-13 FR-15 storage unavailable at load shows E5, works in memory only, announces SM1 and never writes. `taskStore.test.js`: FR-13 load/save unavailable cases. `view.test.js`: FR-13 E3 on failed add ... retry succeeds. `verification.test.js` (added): in-session tasks are not restored after reload | Pass |
| FR-14 unreadable data, backup, E4 | `taskStore.test.js`: 18 `load treats ... as unreadable and writes nothing` cases; FR-14 NFR-4 unreadable save backs up the raw value before the main write; FR-14 backup failure blocks the main write. `integration.test.js`: FR-14 invalid JSON / unsupported version / entry missing id; backup write fails; getItem null or throws at save time | Pass |
| FR-15 polite status SM1-SM5 | `todoController.test.js`: toggle announces SM3 then SM4; remove announces SM5; edit success announces SM2; FR-15 announcement is absent after E1, E3 and cancel; FR-15 announcement seq increases. `view.test.js`: FR-15 SM1 to SM5 reach #status after defer; FR-15 identical consecutive texts are cleared then set again; FR-15 a render without a new announcement does not touch #status. `page.test.js`: FR-15 NFR-6 status region is polite and present at load. `view.a11y.test.js`: status never holds the title; no `aria-live="assertive"`. Real screen reader: manual 2.7 | Pass (automated); manual: Not Found |
| FR-16 F1 fallback, `npm start` | `page.test.js`: FR-16 F1 text is present in the static HTML and visible without JavaScript. `main.test.js`: FR-16 F1 is visible in the static HTML and hidden after start. `serve.test.js`: FR-16 resolveRequestPath accepts (9 paths); NFR-10 busy port. Live HTTP check (this report). "No data read or written under `file://`": no JavaScript-free code path touches storage (`security.test.js`: no inline script), proxy only. Real `file://` open: manual 6.16 | Pass (automated); manual: Not Found |
| FR-17 500 ms empty-submit window | `view.suppress.test.js`: 50/100/499 ms ignored entirely (no E1, no `add` call, no announcement); 500/501/1000 ms show E1; three-space title at 499 then 500; first-ever empty submit shows E1; failed add (E3) and rejected adds (E1, E2) start no window; non-empty submit at +50 ms adds and restarts; ignored submit does not restart; Enter plus click. `verification.test.js` (added): the same 499 ms / 500 ms boundary through the real `start` composition root with an injected `performanceNow`. Real mouse double click: manual section 4 | Pass (automated); manual: Not Found |
| NFR-1 text only | `security.test.js`: NFR-1 src/ does not use innerHTML, outerHTML, insertAdjacentHTML, document.write, eval, new Function. `view.test.js`: NFR-1 markup in titles renders as text, never as elements (`<img onerror>` and `<script>` titles, `img` and `script` count 0) | Pass |
| NFR-2 no network, no secrets | `security.test.js`: NFR-2 src/ does not contain fetch, XMLHttpRequest, WebSocket, sendBeacon, dynamic import(, http://, https://; exact CSP first in head; no external URLs; no secret-like content in repository files. `main.test.js`: NFR-2 no fetch or XMLHttpRequest call during add, toggle, edit and delete (spies on `globalThis` and the jsdom window). Browser network log: part of manual NFR-9 smoke run, no separate step | Pass |
| NFR-3 no loss of stored tasks | `integration.test.js` (add, toggle, remove, edit quota errors keep the stored value; FR-14 failure paths); `taskStore.test.js`: NFR-3 quota error on save leaves the stored value identical; FR-14 main write failure after backup keeps the store unreadable and the value intact | Pass |
| NFR-4 one versioned key | `taskStore.test.js`: FR-6 NFR-4 normal save then load round trips through one data key (`version` 1, one key); NFR-4 normal save never touches the backup key; NFR-4 after a successful write a second save does not write the backup again. `verification.test.js` (added): after a mixed full-stack sequence the only key is `todoApp.tasks` | Pass |
| NFR-5 render under 100 ms for 1,000 tasks | `perf.test.js`: perf.html has no inline script or external URL; perf page is not linked from index.html; benchmark renders 1,000 rows five times under jsdom (correctness only, no timing assertion). `view.test.js`: FR-5 rows follow array order for 0, 1 and 1,000 tasks. **No automated assertion of the 100 ms target exists or can be trusted under jsdom.** Manual section 1 | Manual only: Not Found |
| NFR-6 WCAG 2.1 AA | `view.a11y.test.js`: every interactive control has a non-empty accessible name (list and edit modes); accessible names of the row controls; error regions are role=alert and the status region is polite. `page.test.js`: label tied to the input. Contrast computed from `styles.css` by me (see "Supporting calculations"): 7.00 to 17.40 for text, 6.39 focus ring. axe, a real contrast tool and a screen reader: manual section 2 | Pass (automated proxy); manual: Not Found |
| NFR-7 keyboard, visible focus | `view.test.js`: NFR-7 focus returns to the same checkbox; after Save and Cancel focus is on that row Edit button; after Delete focus is on the add input; when the focused row is gone focus falls back; draft and caret survive a re-render; Escape cancels. `view.a11y.test.js`: no tabindex greater than 0. `page.test.js`: `:focus-visible` rule exists. A real keyboard-only run, tab order and focus visibility: manual section 3 | Pass (automated proxy); manual: Not Found |
| NFR-8 errors beside the input, announced | `view.a11y.test.js`: NFR-8 aria-describedby of every input points to existing alert regions; aria-invalid set and cleared for add and edit inputs. `view.test.js`: FR-3 FR-10 E1 and E2 show beside the edit field. `page.test.js`: alert regions exist | Pass |
| NFR-9 latest two versions of four browsers | `ids.test.js` (fallback id paths), `main.test.js`: NFR-9 FR-4 crypto absent or present, `view.test.js`: Enter with keyCode 229 (Safari IME). The 8-browser smoke run is not automatable here: manual sections 5 and 6 | Manual only: Not Found |
| NFR-10 no build, no runtime deps, one pinned dev dep | `security.test.js`: NFR-12 package.json: no dependencies, one exact-pinned jsdom devDependency, engines, module type. `npm ls`: only `jsdom@31.2.0` at top level. `serve.test.js` (32 traversal cases, MIME, nosniff, HEAD, 405, busy port). Live HTTP check (this report) | Pass |
| NFR-11 verifiable offline | `helpers.test.js`: fake storage and clock behave as specified; all suites use injected fakes and jsdom. I grepped `tests/` for `http(s)://`: only loopback and the regexes in `security.test.js`. I could not disable the network adapter, so "passes with the network disabled" is shown by inspection plus loopback-only use, not by an offline run | Pass (by inspection; offline run Not Found) |
| NFR-12 external input validated | `taskStore.test.js`: 18 unreadable cases (schema, ids with `"`, `]`, space, duplicate ids, 256 code points, non-boolean completed); `title.test.js`: NFR-12 non-string input rejected; `ids.test.js`: NFR-12 isValidId rejects unsafe or malformed ids; `view.test.js`: NFR-12 an id such as `a"]b` does not break row lookup | Pass |

Unmapped criteria: none. Weakly covered (proxy only, see "Requires human execution"): NFR-5, NFR-6, NFR-7, NFR-9, FR-9 forced colours, FR-15 screen reader, FR-16 real `file://`, FR-17 real double click, FR-1 native Enter key.

## Requirements-to-Test Traceability (scenario categories)

Each FR below lists the scenario categories I confirmed exist (P positive, N negative, B boundary, E edge) with the test that carries each. Missing categories are marked.

| Requirement | Scenario | Test | Result |
|-------------|----------|------|--------|
| FR-1 | P add via form; P Enter (native, manual only); E double activation; N empty submit shows E1 | `todoController.test.js` FR-1 FR-4; `view.suppress.test.js` FR-1 FR-17 Enter plus click; FR-17 first-ever empty submit | Pass |
| FR-2 | P trim; N empty, whitespace; B 1/254/255/256; E 255 and 256 emoji; E `<script>` | `title.test.js` (all listed) | Pass |
| FR-3 | N E1, E2 with text kept and no task; P error removed on next valid add | `view.test.js` FR-3 E1 and E2 appear in #add-error | Pass |
| FR-4 | P pending and cleared input; E duplicates; B list length 1 then 2 | `tasks.test.js` duplicates and two appends; `view.test.js` FR-3 test (input cleared) | Pass |
| FR-5 | P order; P completed stays; B 0, 1, 1,000; N edit keeps position | `view.test.js` FR-5 rows follow array order; `tasks.test.js` edit keeps position | Pass |
| FR-6 | P reload; P delete persists; E Unicode and combining | `integration.test.js` Unicode round trip; `verification.test.js` reload | Pass |
| FR-7 | P first run; B all deleted then reload | `integration.test.js` FR-7 | Pass |
| FR-8 | P both directions; E toggled twice; N write failure reverts and E3 | `tasks.test.js`, `view.test.js` FR-8 FR-12 E3 | Pass |
| FR-9 | P completed; P pending; N forced colours (CSS text only) | `view.test.js`, `page.test.js`; real forced colours manual | Pass (automated); manual: Not Found |
| FR-10 | P save; P cancel; N empty and whitespace; N 256; B 255; E unchanged title | `todoController.test.js`, `verification.test.js` | Pass |
| FR-11 | P completed stays; P pending stays; N invalid edit keeps title and typed text | `todoController.test.js`, `view.test.js` FR-3 FR-10 | Pass |
| FR-12 | P pending; P completed; B one task; B identical titles; N write failure | `tasks.test.js`, `todoController.test.js`, `verification.test.js` | Pass |
| FR-13 | N quota (add, toggle, remove, edit); N E5 at load; N empty list; E in-session add and E5 stays; E reload loses session tasks; P retry clears E3 | `integration.test.js`, `view.test.js`, `verification.test.js` | Pass |
| FR-14 | N invalid JSON; N unsupported version; N missing id or non-string title; P backup then save; N backup failure | `taskStore.test.js`, `integration.test.js` | Pass |
| FR-15 | P SM1-SM5; N rejected, failed, cancelled, unchanged Save; E repeat announcement; Check polite region at load | `view.test.js`, `todoController.test.js`, `page.test.js`, `verification.test.js` | Pass |
| FR-16 | P F1 visible without JS; P hidden after start; N no storage access (proxy); Check static HTML | `page.test.js`, `main.test.js`; live HTTP check | Pass (automated); manual: Not Found |
| FR-17 | P two activations; N first empty submit; N 1000 ms; N failed add; B 499/500/501; E Enter plus click; E non-empty within window; E ignored submit does not restart | `view.suppress.test.js` (all), `verification.test.js` (through `start`) | Pass |

## Regression Check
- Test count: 258 (baseline in docs/code-review.md round 2 and docs/traceability.md v13) to 263 now. The +5 are mine (`tests/verification.test.js`). Round 1 was 259; round 2 removed 4 duplicate `tests/main.test.js` tests and added 2 serve tests and 1 IME test (net -1). I verified by `git diff --stat 9c710a4 HEAD -- tests` and by counting `test(` declarations (178 at `9c710a4`, 177 at HEAD, loops excluded) that this matches; the code review checked each removed test for equal or stronger coverage in `tests/integration.test.js`.
- Skipped, removed or weakened tests since HEAD: none. `git status --short` shows only the new untracked `tests/verification.test.js`. `grep` for `.skip`, `.todo`, `xit(`, `xtest(` and `only(` in `tests/`: no hits. `skipped 0`, `todo 0` in the run output.
- I did not edit or delete any existing test, `src/`, `scripts/`, other docs, `package.json`, `.sdlc/` or `.claude/`.

## Edge-case Matrix
| Case | Test | Result |
|------|------|--------|
| Happy path (add, toggle, edit, delete, reload) | `view.test.js`, `todoController.test.js`, `verification.test.js` | Pass |
| Not Found / missing field (stored entry missing id, missing version) | `taskStore.test.js` unreadable cases; `integration.test.js` entry missing id | Pass |
| Storage API failure (quota on every write, getItem throws, SecurityError at load) | `integration.test.js`, `taskStore.test.js`, `main.test.js` | Pass |
| Timeout | Not applicable: the app and server make no timed or network calls (NFR-2) | n/a |
| Missing file (server) | `serve.test.js`: `/src/missing.js` gives 404 with a bare body; non-allow-listed paths 404 | Pass |
| Empty repo / input (empty storage, empty list, empty title) | `integration.test.js` FR-7; `title.test.js` | Pass |
| Malformed input (bad JSON, bad percent encoding, wrong types) | `taskStore.test.js`; `serve.test.js` 400 cases (`/%zz`, `/%`) | Pass |
| Path traversal | `serve.test.js` 32 rejected paths; live HTTP check of `/../package.json`, `/%2e%2e/package.json` | Pass |
| Busy port | `serve.test.js` child-process test; live check (exit 1, one line) | Pass |
| Secret leakage | `security.test.js`: NFR-2 no secret-like content in repository files; my grep for `ghp_`, `AKIA`, `-----BEGIN`, `xox`, `sk-`: only the regex source line in `security.test.js`. Server error bodies contain no path or file name (`serve.test.js`) | Pass |
| Output scrubbing: status messages never contain the task title | `view.a11y.test.js` FR-15 NFR-6 status text never contains the task title | Pass |

## Output Document Quality Check
The system's output is the running web page. I rendered it in jsdom through the real composition root (all the view and integration tests) and fetched it over HTTP. The "output documents" of the pipeline are `docs/*.md`.

| Check | Result | Evidence |
|-------|--------|----------|
| Every required element present in `index.html`: label, input, Add Task button, `#add-error`, `#storage-status`, `#task-list`, `#list-status`, polite `#status`, F1 paragraph, module script | Pass | `index.html` read in full; `page.test.js` (5 tests) |
| Exact texts E1-E5, SM1-SM5, F1 equal requirements section 3 | Pass | `messages.test.js` deep-equals the full object; I compared the strings against `docs/requirements.md` lines 41-56 |
| Absent data shown as nothing misleading (empty regions, no `null`, `undefined`, `TBD` in rendered output) | Pass | empty-state assertions in `integration.test.js` (three regions are `''`); `.error:empty` hides empty regions |
| No secrets, absolute local paths, stack traces in output or docs | Pass | grep of `docs/`, `src/`, `tests/`, `scripts/`, `index.html`, `styles.css`, `package.json`, `README.md` for the user-profile path, `C:\Users`, `/home/`: no hits. Server startup error is one line with the port only |
| Markdown renders: code fences balanced; tables column counts | Pass | fence counts: architecture 12, impl-plan 2, others 0 (all even); tables read in full for requirements, traceability, code-review, checklist |
| Links and referenced paths resolve | Pass with one note | all relative links and backticked `src/`, `tests/`, `scripts/` paths in `docs/traceability.md` exist, except `src/ui/focus.js`, which is an optional suggestion (CR-7) and not a claim that the file exists |
| Factual spot-checks against source (at least 5) | Pass | (1) 255 limit lives only in `src/domain/title.js` (`MAX_TITLE_LENGTH`). (2) `SUPPRESS_EMPTY_SUBMIT_MS` is 500 in `src/ui/view.js:3`, matching FR-17. (3) Storage keys `todoApp.tasks` and `todoApp.tasks.backup`, version 1, match `taskStore.js:4-7` and architecture. (4) `package.json`: one dev dependency `jsdom` `31.2.0` exact, no `dependencies`, matches NFR-10 and the lockfile (`npm ls`). (5) CSP string in `index.html:4` equals `tests/helpers/csp.js` (asserted by `page.test.js`). (6) Server binds `127.0.0.1`, default port 8080, checked live |
| Consistent terminology; no duplicated sections | Pass | the single term "task"; IDs FR/NFR/DR/CR/T unchanged |
| IDs resolvable | Pass | FR-1..FR-17 and NFR-1..NFR-12 (29 ids) appear in requirements, architecture, impl-plan, traceability and code-review with no undefined or missing id; CR ids match between code-review and traceability |
| No `TBD`, `FIXME`, `undefined` as a placeholder in docs | Pass | grep hits are only the words quoted inside docs/code-review.md and docs/impl-plan.md descriptions of tests |
| Idempotence of generation | Not applicable | no document generator exists; the page is static and the tests build isolated jsdom pages, so every run is identical |
| README matches the code | **Fail (known)** | see Findings F-1 |

## Live server check (`scripts/serve.js`, port 18765)
Server started with `PORT=18765 node scripts/serve.js`, requested with `curl --path-as-is`, then stopped (the port was refused afterwards, curl exit 7). Raw output, trimmed:

```text
Serving on http://127.0.0.1:18765/
== GET /              HTTP/1.1 200 OK  Content-Type: text/html; charset=utf-8   X-Content-Type-Options: nosniff
== GET /index.html    200  text/html; charset=utf-8   nosniff
== GET /styles.css    200  text/css; charset=utf-8    nosniff
== GET /src/main.js   200  text/javascript; charset=utf-8   nosniff
== GET /src/ui/view.js 200 text/javascript; charset=utf-8   nosniff
== GET /tests/manual/perf.html 200 text/html; charset=utf-8  nosniff
all 8 modules of the import graph (main, messages, ids, tasks, title, taskStore, todoController, view): 200 text/javascript; charset=utf-8
GET /../package.json                  status=404 body=Not Found
GET /%2e%2e/package.json              status=404 body=Not Found
GET /src/%2e%2e/package.json          status=404 body=Not Found
GET /src/..%5cpackage.json            status=404 body=Not Found
GET /package.json                     status=404 body=Not Found
GET /.git/config  /.env  /scripts/serve.js  /docs/requirements.md  /node_modules/jsdom/package.json   status=404 (each)
GET /%zz                              status=400 body=Bad Request
GET /src/missing.js                   status=404 body=Not Found
POST /                                HTTP/1.1 405 Method Not Allowed  Allow: GET, HEAD  nosniff
HEAD /styles.css                      200  text/css; charset=utf-8  nosniff
second server on the same port:       "Port 18765 is unavailable. Set PORT to another value."   exit=1   (no stack trace)
PORT=abc:                             "Serving on http://127.0.0.1:8080/" (falls back to default; documented drift D-17)
```

Confirmed: headers (`text/javascript` for modules, `nosniff` on every response), traversal rejection, bare error bodies without paths, 405 with `Allow`, busy-port message and exit code 1. The module graph the browser needs over HTTP is fully served, which is the HTTP half of FR-16.

## Supporting calculations (not a substitute for NFR-6 manual steps 2.5 and 2.6)
Computed WCAG contrast ratios from the colours in `styles.css` against `#ffffff` (my own calculation with Node, not a browser tool): body text `#1a1a1a` 17.40:1; completed title `#595959` 7.00:1; error text `#9b0017` 8.73:1; focus ring `#0b57d0` 6.39:1; control border `#595959` 7.00:1. All meet 4.5:1 for text and 3:1 for the focus ring. Real rendering, hover and forced-colour states are not covered.

## Security and hygiene spot-checks
| Check | Result |
|-------|--------|
| `grep` for `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval(`, `new Function` in `src/`, `scripts/`, `tests/manual/`, `index.html` | No hits (also scanned by `security.test.js` for `src/`) |
| Secret shapes (`ghp_`, `AKIA`, `-----BEGIN`, `xox*-`, `sk-`) in tracked files outside `.claude/` | Only the regex source line `tests/security.test.js:10` (the scanner's own pattern); no secret values |
| `.env` tracked | No. `git ls-files` lists no `.env`; `git check-ignore -v .env node_modules` matches `.gitignore` lines 1 and 6. The file exists in the working directory, is untracked and ignored; I did not open it |
| `.gitignore` covers `.env`, `.env.*`, `/node_modules/` | Yes (`!.env.example` kept; no `.env.example` exists, correct because the app reads no variables) |
| Absolute local paths in `docs/`, `src/`, `tests/`, `scripts/`, `README.md` | None |
| `npm audit` | 0 vulnerabilities |
| `confirm(` in `src/` | None (FR-12 no confirmation) |

## Requires human execution (manual-only; results stay `Not Found`)
Setup for all: run `npm install` once, then `npm start`; open `http://127.0.0.1:8080/` (set `PORT` to use another port). Record results in the tables of `tests/manual/checklist.md` (browser, version, date, result).

| Req | Checklist step | Exact procedure and URL | What the automated proxy does and does not prove |
|-----|----------------|-------------------------|---------------------------------------------------|
| NFR-5 | 1.1-1.4 | Open `http://127.0.0.1:8080/tests/manual/perf.html` in the latest Chrome, press Run, read the median of 5 runs; repeat in Firefox or Safari. Pass if every median is under 100 ms. If not, record it and raise the keyed-diff fallback task | `perf.test.js` proves the page renders 1,000 rows five times and returns a median under jsdom with a fake clock. It does not measure real browser time. No timing assertion exists |
| NFR-6 | 2.1-2.4 | axe extension on `http://127.0.0.1:8080/` in four states: empty list; several tasks with some completed; one row in edit mode; an error visible (submit an empty title). Pass if 0 violations in all four | `view.a11y.test.js` checks accessible names, `aria-describedby` targets, `role=alert`, polite status. It does not run axe rules (colour, landmark, name computation in a real engine) |
| NFR-6 | 2.5, 2.6 | Check text contrast (at least 4.5:1) and focus or control outline contrast (at least 3:1) with a contrast tool | My calculation above says the CSS colours pass; a tool on rendered pixels has not been run |
| NFR-6 / FR-15 | 2.7 | NVDA with Firefox, or Narrator with Edge: add, toggle, edit, delete, submit an empty title. Pass if every control has a name, each error and SM1-SM5 is announced once, and completed or pending is announced | jsdom proves the text lands in a `role="status"` `aria-live="polite"` region after the clear-then-set defer. It cannot prove a screen reader speaks it once. Note for the tester: `.error:empty { display: none }` means an alert region goes from hidden to visible when an error is set; listen specifically for E1 to E5 being announced on first appearance |
| NFR-7 | 3.1-3.6 | Keyboard only: add with Enter; Space on a checkbox; Edit then Enter in the input; Escape in an edit; Enter on Delete; tab through the page forwards and backwards. Pass criteria as in the checklist, focus always visible, no trap | `view.test.js` and `view.a11y.test.js` prove the focus target after each action and no `tabindex` above 0. They do not prove visible focus, tab order or real key handling by a browser |
| NFR-7 / NFR-9 / FR-10 | 3.7 | In Safari and one other browser: start an edit, type with an IME (Japanese or Chinese), press Enter to confirm the composition. Pass if the edit is not saved and stays open; a second Enter saves | `view.test.js` Enter with keyCode 229 proves the guard branch with synthetic events. A real WebKit composition event sequence is not exercised |
| FR-17 | 4.1-4.3 (6.17) | Type a valid title; with a real mouse, double-click Add Task: one task, no E1. Repeat with a screen reader: SM1 announced once, E1 not announced. Wait one second, click Add Task with an empty input: E1 shown | `view.suppress.test.js` and `verification.test.js` prove the 499/500/501 ms rule with an injected clock and synchronous Enter plus click. Real event timing of a double click is not exercised |
| FR-9 | 5.1, 5.2 | Emulate `forced-colors: active` (devtools or a Windows contrast theme). View a completed and a pending task; tab through the controls. Pass if they are distinguishable without colour and the focus ring is visible | `page.test.js` checks that the CSS contains the `forced-colors` rule and `line-through`; the checkbox state and `Completed` or `Pending` text are asserted in `view.test.js`. The rendered result is not seen |
| NFR-9 | 5.3 and section 6 (steps 6.1-6.17) | Run all 17 smoke steps in 8 browser versions: Chrome, Edge, Firefox and Safari, each latest and previous | Id fallback and standard-API use are tested; nothing proves behaviour in the 8 engines |
| FR-16 | 6.16 | Open `index.html` directly from the file system (double-click the file): the message `This app must be opened through a web server. Run npm start.` must be visible and no task data read or written. Then open `http://127.0.0.1:8080/`: message hidden, app works | Static HTML contains F1 visibly and `main.test.js` proves it is hidden after `start`; live HTTP check proves every module is served. Real blocking of module scripts on `file://` is browser behaviour that is not exercised |
| FR-1 (native) | 3.1, 6.1 | Type a title in the input and press Enter | `requestSubmit()` triggers the same `submit` handler; the browser's implicit-submission-on-Enter is native and jsdom does not simulate a keypress |
| FR-13 / FR-14 | 6.13, 6.14 | Block site storage in browser settings and open the page (E5 beside the input, usable until reload). In devtools set `todoApp.tasks` to `{not json`, reload (E4), add a task (`todoApp.tasks.backup` holds `{not json`) | Automated with fake storage and a throwing getter; real browser storage-blocked behaviour is not exercised. Included in the 8-browser smoke run |

## Defects Found
None. No automated check failed, and no live check contradicted a requirement.

## Findings (not defects)
| ID | Owner | Finding |
|----|-------|---------|
| F-1 | docs-sync (final scope) | `README.md` still describes the Agentic SDLC starter (headings "Getting started", "Layout", "Pipeline", "Differences from the Copilot version"). It has no `npm install`, `npm start`, `PORT`, `npm test`, Node `engines` range, jsdom pin, project structure or link to the manual checklist, and no description of the busy-port message. docs/traceability.md section 6.4 already lists the required content. The README commands in the file today (Jira, `/run-sdlc`) are pipeline commands, not app commands, so there is nothing to "run as written" for the app |
| F-2 | docs-sync | Test count: docs say 258; the suite is now 263 because of the 5 tests added in this stage (`tests/verification.test.js`). Update the counts and the FR-6, FR-10, FR-11, FR-12, FR-13 and FR-17 Test(s) cells (FR-17 now also has a test through `start`; traceability row FR-17 still says "no test asserts it through `start`") |
| F-3 | docs-sync / pr-creator | `CHANGELOG.md` does not exist yet (owner pr-creator, Stage 8). The `.env.example` is correctly absent |
| F-4 | docs-sync | docs/code-review.md and docs/traceability.md say the round 2 fixes are "uncommitted in the working tree". They are committed in `209a81a`. Informational wording |
| F-5 | orchestrator | All pipeline docs still carry `Status: Draft`; only the orchestrator flips them to `Approved` after the gate (rule documentation.md). `docs/design-review.md` is `Approved with ...` |
| F-6 | architect (known) | Known drift confirmed: architecture says `engines` node `>=20`, `package.json` has `^22.22.2 \|\| ^24.15.0 \|\| >=26.0.0` (D-1). The test title "pending for human confirmation" in `tests/view.a11y.test.js` (D-23) is stale. No action for verification |
| F-7 | implementer (optional, accessibility) | `styles.css` hides empty alert regions with `.error:empty { display: none }`. Some screen readers do not announce a `role="alert"` element that changes from `display: none` to visible with its text. Not a failure of any automated test and not proven wrong; manual step 2.7 should listen for this explicitly. If it fails there, keep the regions rendered (visually collapsed, not `display: none`) |
| F-8 | none | `PORT` with an invalid value falls back to 8080 silently (observed live; documented as D-17). Not in requirements |

## Not Verified / Limitations
- No browser, axe, screen reader or second browser engine was available to this agent. Everything in "Requires human execution" is unverified, not failed.
- jsdom is not a browser: layout, CSS, focus visibility, real keyboard events, IME, `file://` module blocking and rendering time are not exercised.
- No coverage tool exists, so I cannot report a coverage percentage.
- "Tests pass with the network disabled" (NFR-11) was not run with the network disabled; shown by inspection and loopback-only use.
- The suite was run on Node v26.13.1 only; `engines` also allows `^22.22.2` and `^24.15.0`, which I did not run.
- Tests that I added are listed in the next section; I made no other change.

## Tests added in this stage
`tests/verification.test.js` (5 tests, all green; no production code touched). They close gaps found while tracing criteria to tests:
1. `FR-6 FR-9 FR-5 NFR-4 reload restores order, completed states, an edited title and a delete; one data key` (no earlier test reloaded completed state, an edit and a delete through the real `start`).
2. `FR-17 through start: the injected clock decides the 499 ms and 500 ms boundary` (the earlier FR-17 tests used the view fixture, so the `performanceNow` wiring in `src/main.js` was untested).
3. `FR-13 edge: in-session tasks are not restored after a reload when storage is unavailable` (stated in FR-13, not asserted before).
4. `FR-10 FR-11 FR-15 Cancel button keeps the title, unchanged Save closes edit with no write and no announcement` (view-level Cancel button and unchanged Save; completed state kept after an edit through the view).
5. `FR-12 delete is immediate for pending and completed tasks and asks for no confirmation` (no `confirm`, `prompt` or `alert` call).

## Raw Test Output (trimmed)
Final run, `npm test` (exit 0). Repeated passing lines removed; the full counts block is verbatim.

```text
> simple-todo-app@1.0.0 test
> node --test

✔ NFR-5 the manual checklist covers NFR-5
✔ NFR-6 the manual checklist covers NFR-6
✔ NFR-7 the manual checklist covers NFR-7
✔ NFR-9 the manual checklist covers NFR-9
✔ FR-9 the manual checklist covers FR-9
✔ FR-17 the manual checklist covers FR-17
✔ FR-1 to FR-17 each have a smoke step with an expected result
✔ FR-17 the double-click steps include the empty click after one second
✔ NFR-9 result tables list eight browser versions and leave results as Not Found
...  (about 240 further passing lines; no failing, skipped or todo lines)
✔ FR-17 FR-3 empty submit at +500 ms shows E1
✔ FR-17 an ignored submit at +100 ms does not restart the window
✔ FR-1 FR-17 Enter plus click dispatched synchronously give one task, no E1, one SM1
✔ FR-6 FR-9 FR-5 NFR-4 reload restores order, completed states, an edited title and a delete; one data key
✔ FR-17 through start: the injected clock decides the 499 ms and 500 ms boundary
✔ FR-13 edge: in-session tasks are not restored after a reload when storage is unavailable
✔ FR-10 FR-11 FR-15 Cancel button keeps the title, unchanged Save closes edit with no write and no announcement
✔ FR-12 delete is immediate for pending and completed tasks and asks for no confirmation
ℹ tests 263
ℹ suites 0
ℹ pass 263
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1555.817
```

First run before my additions (same command, exit 0):

```text
ℹ tests 258
ℹ suites 0
ℹ pass 258
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1418.3062
```

`npm audit` (exit 0):

```text
found 0 vulnerabilities
```
