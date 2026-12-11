# Design Review — Develop a Simple To-Do Application

Based on: docs/architecture.md (Version 4), docs/requirements.md (Version 4)   Version: 3   Status: Approved with conditions met (Round 3 verification; 2 Low findings open, non-blocking; the orchestrator flips the pipeline document status after the human gate)

Reviewed: docs/architecture.md v1 (Round 1), v2 (Round 2), v3 and v4 (Round 3 verification)   Reviewer: design-reviewer   Rounds: 1, 2, 3 (Round 3 is a verification check, not a full review round)

## Round 1

### Lens summary
| Lens | Result |
|------|--------|
| Requirement coverage | Every FR/NFR has a component. Two table gaps (DR-15, DR-16). No gold-plating found beyond DR-22 (Low). |
| Correctness of data flow | Ordering is sound. Gaps: add-failure input handling (DR-3), cached backup value (DR-5), edit draft and focus across re-render (DR-1, DR-2). |
| Failure modes | Well covered (E1-E5, atomic commit, backup-before-write). Gaps: DR-5, DR-17, DR-18, DR-20. |
| Security | Text-only rendering and CSP are sound. Gaps: DR-4 (stored id used as selector), DR-11, DR-13. |
| Testability | Good seams (injected storage, `newId`, document). Gaps: DR-8, DR-10, DR-14, DR-21. |
| Maintainability and simplicity | Right-sized. Minor: DR-22. |
| Operability and portability | Gaps: no defined way to serve the app (DR-9), no browser test harness (DR-8). No logging exists, so no secret-logging risk. |
| Documentation sync | `architecture.md` section 12 duplicates `docs/traceability.md` (DR-16). README, `.gitignore`, CHANGELOG missing from section 10 (DR-16). |

### Findings
Status column below is the state at the end of Round 1. Resolution is recorded in Round 2 (DR-1 to DR-22) and Round 3 (DR-23 to DR-30).

| ID | Severity | Area | Finding | Evidence | Recommendation | Status |
|----|----------|------|---------|----------|----------------|--------|
| DR-1 | High | Correctness / Accessibility (NFR-7, NFR-6) | Every action does a full `replaceChildren` of the list. The element holding focus is destroyed, so focus drops to `body` after toggle (Space on checkbox), after a failed toggle revert, and after any other re-render. Focus handling is specified only for edit start, Save, Cancel and Delete. A keyboard user loses position after every toggle (WCAG 2.4.3, AA). axe will not detect this. | architecture.md section 4 (view row), section 10 "Performance" (single `replaceChildren`) and "Edit mode" (focus rules); R6 covers edit only. Violates SRP/“fail visibly” and NFR-7. | Add a rule: after every render the view restores focus to the control that had it, found by task id and control role (checkbox, Edit, Delete, edit input), falling back to the add input if the row is gone. Add a view test for toggle, failed toggle, and re-render while a row control is focused. Alternative: update only the changed row in place. | Open |
| DR-2 | Medium | Correctness (FR-10, FR-11) | The edit draft survives a re-render only if the controller knows the draft, but the action list has no `updateDraft`, and `edit.draft` is in the snapshot. Not specified: what happens when the user toggles or deletes another task while a row is in edit mode, starts a second edit, or deletes the row being edited. | architecture.md section 4 contracts (actions: `add, toggle, startEdit, saveEdit, cancelEdit, remove`; snapshot `edit: {id, draft, error}`); R6. | State one rule: only one row edits at a time. Starting a second edit cancels the first (draft discarded) or is blocked. Either add `updateDraft(text)` to the controller or have the view read the draft from the DOM before each render and pass it to `saveEdit`. Deleting the edited row clears `edit`. Add tests for each. | Open |
| DR-3 | Medium | Data flow (FR-3, FR-13) | The add sequence diagram ends with "list re-rendered, input cleared" outside the success/failure branches, so it reads as clearing the input on E3 failure too. FR-13 requires a retry to work, so the typed text must stay. The view also has no defined signal for "add succeeded". | architecture.md section 5 sequence (last `V-->>U`); section 7 "Double activation". | Specify: the input is cleared only when the returned snapshot has no `addError` for this action (or `add` returns `{ok, snapshot}`). Fix the diagram. Add a test: write failure keeps the typed text, then retry succeeds. | Open |
| DR-4 | Medium | Security (NFR-12, security rule on queries) | Ids come from storage, which the user can edit, and the schema only requires "non-empty string". The design restores focus and finds rows by id (R6, DR-1). A `querySelector('[data-id="' + id + '"]')` built from a stored id is string-built selector from untrusted input and can throw or match the wrong row. Also "extra properties ignored" must mean fields are copied explicitly, not the parsed object reused. | architecture.md section 6 (load validation), R6, section 10 focus rules. Principle: security by design, "storage is user-controlled". | Constrain stored ids on load, for example `^[A-Za-z0-9_-]{1,64}$`, and make the id generator and its fallback emit only that charset. Find rows by iterating children and comparing `dataset.id`, or use a `Map`, never by selector string. `load()` rebuilds each entry as `{id, title, completed}` from explicit fields. Add tests with ids containing `"`, `]`, and `__proto__`. | Open |
| DR-5 | Medium | Failure modes / state ownership (FR-14, NFR-3) | The store keeps the raw unreadable value "inside the store" from load time, while the controller also owns `mode`. Two owners of one fact (unreadable or not). The backup holds the load-time copy. If storage changed since load (second tab), the backup is stale and the current value is overwritten unbacked-up. The contract does not say when the store leaves unreadable mode. | architecture.md section 4 contracts ("In `unreadable` mode its first successful call writes the saved raw value"), section 5 load flow ("raw kept inside store"), section 7 "Block-until-recovered". Principle: shared state has one owner. | Make the store own "needs backup" and expose it only via the result of `load()` and `save()`. At save time, in unreadable mode, re-read the current raw value with `getItem` and back that up (not the cached copy). Define: after a successful main write the store leaves unreadable mode. Document that the controller `mode` mirrors the store result and is not a second source of truth. Add a test where storage is changed between load and save. | Open |
| DR-6 | Medium | Requirement conflict (FR-1 edge, FR-3, NFR-8) | Double activation creates one task, as FR-1 requires, but the second activation raises E1 as an announced `role="alert"` immediately after a successful add. Screen reader users hear an error for a successful action. A test written from FR-1 ("exactly one task") would pass while the UX is wrong. Known as R1. | architecture.md section 7 "Double activation", R1. | Product owner to decide (see Questions). Option A: accept. Option B: the view ignores an empty submit that arrives in the same task of the event loop as a successful add (flag cleared in a microtask or `setTimeout 0`, no timer injection needed beyond that). A real empty submit later still shows E1. Whichever is chosen, add an explicit FR-1 double-click test (it is missing from section 9). | Open |
| DR-7 | Medium | Accessibility (NFR-6, WCAG 4.1.3) | No non-error status is announced. After Add or Delete (and after Delete, focus jumps to the add input), a screen reader user gets no confirmation. WCAG 2.1 AA 4.1.3 covers status messages for results of an action. Success texts are not in the requirements (only E1-E5). | architecture.md section 10 "Edit mode" focus rules and "ARIA limited to alert/aria-label/aria-describedby/aria-invalid"; requirements.md section 3 lists only E1-E5. | Human call (see Questions). If wanted, add one visually hidden `role="status"` region and constants in `messages.js` (for example "Task added", "Task deleted") and request a requirements note. If not wanted, record an accepted risk against NFR-6 for the manual checklist. | Open |
| DR-8 | Medium | Testability (NFR-5, NFR-6, NFR-7, NFR-9, FR-9) | The automated suite runs only on a fake DOM. Focus order, axe, forced-colors, keyboard-only operation, perf timing and the 8-browser smoke test have no defined runner, owner or tool. OI-2 covers only NFR-9. Verification later needs something it can execute. | architecture.md section 9 last row ("documented in test plan", "method decided in test plan, OI-2"); requirements.md NFR-5 to NFR-9. | Decide now at the level of "which tool, pinned, dev-only" (for example `axe-core` plus a browser driver, or a manual checklist with named owner) and record it in section 2 and section 8 (dependency record). If manual only, state that NFR-5/6/7/9 are verified manually and say so in traceability. | Open |
| DR-9 | Medium | Operability (NFR-10, R3) | The app cannot run from `file://`, and the design defines no way to serve it. `package.json` has only a `test` script. Users who double-click `index.html` see a blank page with no message. Suggesting `npx serve` would add an unpinned dependency. | architecture.md section 2 "Serving", R3, section 10 (`package.json` scripts.test only). | Choose one: (a) document a no-dependency server (for example `python -m http.server`) in README; (b) add `scripts/serve.js` using Node `http` and `path` with path-traversal protection and a `start` script. Also add a static, visible fallback paragraph in `index.html` ("This app must be opened through a web server.") that `main.js` hides on start. It needs no inline script, so CSP is unaffected. | Open |
| DR-10 | Medium | Testability (NFR-1, NFR-8, NFR-11) | The hand-written `fakeDom.js` must implement `createElement`, `textContent`, `replaceChildren`, `DocumentFragment`, `closest`, `dataset`, `classList`, focus and event dispatch. It is a mini-DOM to maintain and can diverge from real browsers (Liskov: a fake must honour the real contract). Focus and event behaviour, the most fragile parts (DR-1), cannot be proved with it. The design already says jsdom is "acceptable if the fake becomes costly". | architecture.md section 2 "View testing", section 9 `createFakeDom()`. | Decide up front. Preferred: jsdom as one pinned dev dependency (NFR-10 allows dev dependencies, version-pinned and recorded). If the fake is kept, list the exact DOM surface it supports and add a test that the fake rejects unsupported calls loudly. | Open |
| DR-11 | Low | Security (NFR-2) | The CSP meta lacks `form-action` and `base-uri` (they do not fall back to `default-src`). No test asserts the CSP content. The `security.test.js` grep covers `src/` only, so an external `<link>`, `<script src>` or `<img>` in `index.html`, or dynamic `import()` of a URL, is not caught. A meta CSP also applies only to content after it, so the tag must be first in `<head>`. | architecture.md section 4 (`index.html` row), section 8 NFR-2, section 9 `security.test.js`. | Add `form-action 'none'; base-uri 'none'` to the CSP. Make `security.test.js` assert the CSP string, assert the meta is the first `<head>` child, scan `index.html` for `http(s)://` and `//` URLs, and scan `src/` for `import(`. Note that `style-src 'self'` forbids `style` attributes: use CSS classes only. | Open |
| DR-12 | Low | Correctness (FR-2, A2) | If the title input gets `maxlength="255"`, the browser counts UTF-16 units, so 255 emoji (510 units) could not be typed, and E2 could never appear. Also `String.prototype.trim` does not remove zero-width space, so a title of U+200B passes as non-empty and renders blank. | architecture.md section 4 `title.js` row; requirements.md FR-2 emoji edge. | State in section 10: no `maxlength` attribute on any title input; validation is only in `validateTitle`. State that "whitespace" means `String.prototype.trim` and list zero-width characters as accepted. Add a unit test for both. | Open |
| DR-13 | Low | Security (NFR-12, FR-14) | Load validation accepts a stored title of only whitespace (length 1-255) although FR-2 forbids it for new input. The app would display a blank-looking task. | architecture.md section 6 load validation ("string `title` of 1-255 code points"). | Apply the same rule as `validateTitle` on load: non-empty after `trim`, at most 255 code points (count the raw value). Do not reject surrounding whitespace. | Open |
| DR-14 | Low | Testability / Portability (FR-4, NFR-9) | The id fallback lives in `main.js`, the one file with no tests, so the fallback is untested. The fallback is needed not only for old browsers: `crypto.randomUUID` is absent in insecure contexts such as `http://<LAN address>`. Time plus random can collide within the same millisecond. | architecture.md section 2 "Id generation", section 4 `main.js`, R5. | Extract `createIdGenerator(cryptoLike, now, random)` into a small module (`src/domain/ids.js`) with tests for both paths. Use a counter plus random so ids are unique within a session. State the id charset (see DR-4). Reword R5 to include insecure contexts. | Open |
| DR-15 | Low | Coverage (FR-2, FR-10) | Section 12 omits `tasks.js` for FR-10 (`editTitle`) and FR-2 (it applies the trimmed title on add and edit). Who passes the trimmed title (`validateTitle` result into `addTask`/`editTitle`) is not stated. Same gap in `docs/traceability.md` section 2. | architecture.md section 4 `tasks.js` row vs section 12 FR-2, FR-10 rows. Known item. | Add `tasks.js` to FR-2 and FR-10. State in the `tasks.js` row that it receives an already validated, trimmed title. Docs-sync updates the traceability rows afterwards. | Open |
| DR-16 | Low | Documentation sync | Section 10 omits `README.md`, `.gitignore` and `CHANGELOG.md`, though section 2 and section 8 say docs-sync writes the README. Section 12 duplicates the requirement-to-component table kept in `docs/traceability.md` section 2, so two copies can drift. | architecture.md section 10 tree; section 8 ("`.env.example` is not needed by the app"). Known item. | Add `README.md`, `.gitignore`, `CHANGELOG.md` and the `docs/` files to section 10 with owners. State that `traceability.md` is the single maintained matrix and section 12 is the design-time source it is copied from, regenerated by docs-sync. Confirm that no `.env.example` is created because the app has no env vars. | Open |
| DR-17 | Low | Failure modes (FR-10 edge) | "Unchanged title, Save: task unchanged and edit closes" is not handled in the design. As written, Save calls `store.save`, so an unchanged edit shows E3 when storage is failing and rewrites storage for no reason. | architecture.md section 4 controller row (`saveEdit` always runs domain op then `store.save`). requirements.md FR-10 edge. | In `saveEdit`, if the validated title equals the current title, close edit mode without calling `save`. Add a test with a failing fake storage. | Open |
| DR-18 | Low | Failure modes / NFR-8 | E3 for toggle and delete goes to a shared `#list-status`, not next to the checkbox or button concerned. NFR-8 asks for errors "next to the input concerned". Also unspecified: when a failed backup in unreadable mode shows E3, is E4 still displayed (it should be). | architecture.md section 7 "Error placement", section 5 failure table row "Write fails". | Accept `#list-status` placed directly above or below the list and record the deviation, or place a per-row error. Specify that E3 and E4 can be shown together and which actions clear which message. | Open |
| DR-19 | Low | Maintainability / Accessibility (FR-10, NFR-7) | One delegated `keydown` handler on the list: Enter on a focused Save or Cancel button would fire the key handler and the native click (double save). Enter during IME composition would save a half-typed title. | architecture.md section 10 "Performance" (delegated keydown) and "Edit mode" (Enter saves, Escape cancels). | Handle Enter only when `event.target` is the edit text input and `!event.isComposing`; leave buttons to native click. Add tests. | Open |
| DR-20 | Low | Failure modes (NFR-3, R4, R7) | Accepted-risk candidates with one missing note each. R4 (single backup slot) is acceptable, but a later unreadable value replaces an earlier backup, which is a loss of data NFR-3 says is "preserved". R7: two tabs write last-writer-wins and can drop tasks silently. With full storage, unreadable mode can leave the user unable to add anything (backup plus main write fails, E3 forever). | architecture.md section 6 last bullet, R4, R7. | Mark R4, R7 and the full-storage case as Accepted risk with the exact consequence written in section 11. No design change needed. | Open |
| DR-21 | Low | Testability | The test table lacks: FR-1 double-activation; FR-6 round trip of Unicode and combining characters; memory-mode toggle, edit and delete (FR-8, FR-10, FR-12 in A10 mode); E3 and E4 shown together; DR-1 to DR-5 cases. | architecture.md section 9 table. | Add these rows to section 9 so the test plan and plan stage inherit them. | Open |
| DR-22 | Low | Simplicity (YAGNI, SRP) | `createTaskStore({storage, key, backupKey})` makes key names parameters although only one value each exists. `messages.js` holds both error texts and `MAX_TITLE_LENGTH` ("and" in its description) and is imported by the domain. | architecture.md section 4 `taskStore.js` and `messages.js` rows. | Keep key names as exported constants in `taskStore.js` (inject only `storage`), or note that tests need different keys. Optionally name the file `constants.js`. Not required. | Open |

### Review of already-raised items
| Item | Assessment |
|------|------------|
| tasks.js missing for FR-10/FR-2 | Confirmed, DR-15 (Low). |
| Section 10 omits README/.gitignore | Confirmed, DR-16 (Low). |
| R1 double-click shows E1 | Meets "exactly one task" but see DR-6 (Medium, human call). |
| R2 100 ms target | Reasonable: 1,000 rows, one fragment, one replace. Fallback named. Accept; only manual measurement exists (DR-8). |
| R3 file:// | Risk understated: no way to serve is defined (DR-9). |
| R4 single backup slot | Acceptable (DR-20). |
| R5 randomUUID fallback | Wider cause (insecure contexts) and untested (DR-14). |

### Counts by severity
| Severity | Count | IDs |
|----------|-------|-----|
| Blocker | 0 | none |
| High | 1 | DR-1 |
| Medium | 9 | DR-2, DR-3, DR-4, DR-5, DR-6, DR-7, DR-8, DR-9, DR-10 |
| Low | 12 | DR-11 to DR-22 |

### Questions for the human
1. DR-6 (R1): accept an announced E1 after a successful double activation, or have the view ignore an empty submit in the same event-loop turn as a successful add?
2. DR-7: add polite status announcements ("Task added", "Task deleted") with new text constants, or accept no success announcements and record it as an NFR-6 risk?
3. DR-8 / DR-10: allow pinned dev dependencies (jsdom for view tests, axe-core plus a browser driver for NFR-5/6/7/9), or keep everything dependency-free with manual browser checks?
4. DR-9: serve with a documented stdlib command (`python -m http.server`) or a small `scripts/serve.js`?

### Verdict: Approve with conditions
No Blocker. Condition: the architect resolves DR-1 (High) and folds DR-2 to DR-5 (data flow, security and failure-mode gaps) into architecture v2. DR-6 to DR-10 need the human answers above first. Low findings may be batched into the same revision or deferred with a note.

## Round 2

Reviewed: docs/architecture.md v2 against docs/requirements.md v2 (v3 is being written in parallel; the human decisions on DR-6 to DR-10 are treated as binding).

### Round 1 findings: status
| ID | Status | Evidence in architecture v2 |
|----|--------|-----------------------------|
| DR-1 | Resolved | Section 10 "Focus restoration": records `{taskId, role}`, finds row by iterating children, falls back to add input. Tests in section 9 (view row: focus after toggle, failed toggle, any re-render). |
| DR-2 | Resolved | Section 4 controller row: `updateDraft`, one edit at a time, rules for `remove` and toggle of other rows. Tests in section 9 controller row. |
| DR-3 | Resolved | Section 4 (actions return `{ok, snapshot}`, input cleared only on `ok`); section 5 diagram clears input only in the success branch; retry test in section 9. |
| DR-4 | Resolved | Section 6 id charset and explicit field copy, `Set` for uniqueness; section 4 `ids.js`; section 8 no selector from ids; tests list `"`, `]`, `__proto__`. |
| DR-5 | Resolved | Section 4 `taskStore.js` row and Contracts: store owns backup-needed state, re-reads current raw value at save, leaves unreadable mode after a successful write; controller mode mirrors (section 2 Failure modes). Test: storage changed between load and save. See DR-28 for two edge cases. |
| DR-6 | Resolved | Human decision implemented: section 2 "Dedup", section 4 `view.js`, section 7, R1. The mechanism itself is questioned in new finding DR-23. |
| DR-7 | Resolved | Human decision implemented: section 4 Messages S1-S5, polite `#status` region, re-announce rule; tests in section 9. Naming collision raised as DR-26. |
| DR-8 | Resolved | Human decision implemented: section 2 "Browser-only NFRs", section 9 manual checklist with procedure and pass criteria, R10. |
| DR-9 | Resolved | Human decision implemented: `scripts/serve.js`, `npm start`, fallback paragraph (sections 2, 4, 5, 8, 10), server test. Gaps in the server are DR-24 and DR-25. |
| DR-10 | Resolved | Human decision implemented: `jsdom` sole pinned dev dependency, fake DOM removed, R9 (sections 2, 8, 9). |
| DR-11 | Resolved | Section 4 `index.html` row: CSP with `form-action` and `base-uri`; section 8 and `security.test.js` assert string, position, no external URLs, no `style=`, no `import(`. |
| DR-12 | Resolved | Section 4 `title.js` and section 10: no `maxlength`; `trim` semantics; U+200B test in section 9. |
| DR-13 | Resolved | `isValidStoredTitle` in section 4 and section 6 load validation; test in section 9. |
| DR-14 | Resolved | `src/domain/ids.js` with injected crypto/now/random; unit tests for both paths and 1,000 ids in one millisecond; R5 reworded. |
| DR-15 | Resolved | Section 12 FR-2 and FR-10 list `tasks.js`; section 4 `tasks.js` row states it receives a validated title. See DR-29 for a diagram inconsistency. |
| DR-16 | Resolved | Section 10 lists README, .gitignore, CHANGELOG, docs with owners; section 12 declared the design-time source; no `.env.example` explained. |
| DR-17 | Resolved | Section 4 controller row and section 5 failure table: unchanged title closes edit without `save`; test with failing storage. |
| DR-18 | Resolved | Section 7 "Error placement" records the `#list-status` deviation; "Message rules" state E3 and E4 coexist and what clears each. |
| DR-19 | Resolved | Section 10 "Keyboard events": Enter only on the edit input and `!isComposing`; tests in section 9. |
| DR-20 | Resolved | R4, R7, R8 in section 11 state consequences and are marked accepted. |
| DR-21 | Resolved | Section 9 rows now include double activation, Unicode round trip, memory-mode toggle/edit/delete, E3+E4 together, DR-1 to DR-5 cases. |
| DR-22 | Resolved | `TASKS_KEY` and `BACKUP_KEY` exported from `taskStore.js`; only `storage` injected; `MAX_TITLE_LENGTH` in `title.js`, `messages.js` texts only. |

Round 1 totals: 22 Resolved, 0 Partially resolved, 0 Still open.

### New findings (introduced by the revision)
| ID | Severity | Area | Finding | Evidence | Recommendation | Status |
|----|----------|------|---------|----------|----------------|--------|
| DR-23 | Medium | Correctness / requirement intent (FR-1 edge, FR-3, NFR-8) | The same-turn guard will almost never fire for a real double click. Two click events are separate tasks in the event loop and the gap is typically tens of milliseconds, while the flag is cleared by `setTimeout(fn, 0)`, which runs between them. In a real browser the second activation reaches the controller with an empty input and E1 is announced as an alert, the problem DR-6 meant to remove. In jsdom the guard passes only because the test dispatches both events synchronously. Violates the "design must meet the stated intent" principle and gives false test confidence. | architecture.md section 2 "Dedup", section 4 `view.js` row, section 7 "Double activation", R1 ("a genuine empty submit slightly later shows E1"). | Keep the human decision (ignore the second activation) but change the mechanism: suppress an empty submit for a short window after a successful add, using an injected clock (for example 500 ms, a constant owned by `view.js`), or until the input receives an `input` event, whichever comes first. Test with a fake clock: empty submit at +50 ms is ignored, at +1,000 ms shows E1, and after typing and clearing shows E1. Add a manual checklist step: real double click gives one task and no error. Update R1. Needs human confirmation of the window (see Questions). | Resolved (Round 3) |
| DR-24 | Medium | Correctness / Operability (NFR-5, NFR-10) | `tests/manual/perf.html` cannot be opened through `npm start`. The server allow-list is `index.html`, `styles.css`, `src/` only, yet the checklist says "run through `npm start`" and "Open `tests/manual/perf.html`". The page also needs its logic in an external script (if it carries the CSP) and the structure lists no such file. | architecture.md section 4 `scripts/serve.js` row, section 9 manual checklist NFR-5 row, section 10 tree. | Add `tests/manual/` to the allow-list (read-only, GET/HEAD) or move the page to a served location. State that `perf.html` loads `tests/manual/perf.js` (add to the tree) as a module with relative imports from `../../src/`. Cover the allow-list change in `serve.test.js`. | Resolved (Round 3) |
| DR-25 | Low | Security / Portability (NFR-10, security rule on paths) | `serve.js` details are incomplete. (a) No content-type mapping: module scripts are refused unless served as a JavaScript MIME type. (b) `decodeURIComponent` throws `URIError` on malformed input, which would crash the process unless handled (return 400). (c) Windows: backslash, `%5c`, NUL byte, drive letters and case-insensitive paths are not in the `serve.test.js` list. (d) No `X-Content-Type-Options: nosniff`. | architecture.md section 4 `scripts/serve.js` row, section 9 "Server test" row (`..`, encoded `..`, absolute paths, outside allow-list). | State a small MIME map (`.html`, `.css`, `.js`) and `nosniff`; return 400 for malformed URLs; add tests for `..\`, `%5c`, `%00`, `C:`, mixed case, and malformed percent-encoding. | Resolved (Round 3) |
| DR-26 | Low | Documentation sync / ID clarity | Status text ids `S1-S5` collide with source story items `S1-S6` in `docs/requirements.md` section 1 (`S1 add task`, `S6 distinguish completed/pending`). The same label would mean two things in traceability, tests and the README. IDs must never be renumbered, so the new ids must change, not the story items. | architecture.md section 4 "Messages"; requirements.md section 1 "Source functional requirements". | Rename the status texts to a distinct prefix (for example `ST-1` to `ST-5`) in architecture and in requirements v3, and update `messages.js` constants and tests. Tell the requirements analyst before v3 is final. (Superseded: the prefix actually adopted is `SM1`-`SM5`, taken from requirements v3; `ST-n` was only a suggestion and is not used anywhere.) | Resolved (Round 3) |
| DR-27 | Low | Documentation sync | Architecture header says "Based on: docs/requirements.md v2". Requirements v3 will add the status texts, the `file://` fallback, the empty-submit behaviour and the NFR-10 dev-dependency wording, which closes OI-3 and OI-4. Until the header, OI-3, OI-4 and the revision history are updated, the two documents drift. | architecture.md line 3, section 11 OI-3 and OI-4, section 13. | After requirements v3 lands, architect issues v3: bump the "Based on" reference, close OI-3 and OI-4, and record the trigger in section 13. Docs-sync then refreshes `docs/traceability.md`. | Resolved (Round 3) |
| DR-28 | Low | Failure modes (FR-14, NFR-3) | The unreadable-mode save re-reads the current raw value, but two cases are unspecified. (a) `getItem` returns `null` at save time (key removed by another tab): there is nothing to back up; writing `"null"` or failing both look wrong. (b) `getItem` throws at that point. | architecture.md section 4 `taskStore.js` row, section 5 add sequence (`getItem(TASKS_KEY)` then `setItem(BACKUP_KEY, current raw)`). | State: null means skip the backup and write the main key; a throw returns `{ok:false}` with nothing written. Add two cases to the `taskStore` integration row. | Resolved (Round 3) |
| DR-29 | Low | Maintainability (SRP, DRY) | The component diagram has an edge `TASKS --> TITLE`, but the `tasks.js` row says it receives an already validated title, so it need not import `title.js`. Also E2 text contains the literal 255 while `MAX_TITLE_LENGTH` is owned by `title.js`, so the limit has two owners. | architecture.md section 3 diagram, section 4 `tasks.js` and `messages.js` rows, section 2 requirements E2 text. | Remove the `TASKS --> TITLE` edge (or state what `tasks.js` uses from it). Add a test asserting the E2 text contains `String(MAX_TITLE_LENGTH)`, or build the text from the constant. | Resolved (Round 3) |
| DR-30 | Low | Operability / Portability | No minimum Node version is stated, and `jsdom` pins its own engine range. `node --test` behaviour and `replaceChildren`/`isComposing` support in jsdom depend on versions. | architecture.md section 8 "Dependencies", section 10 `package.json` line. | State the minimum Node version and an `engines` field in `package.json`; state the pinned `jsdom` version when implementation chooses it. | Resolved (Round 3) |

### Lenses, Round 2
| Lens | Result |
|------|--------|
| Requirement coverage | Every FR/NFR maps to a component in section 12. No gold-plating found; `serve.js` is justified by the human decision on DR-9. Status texts have no requirement text until v3 (DR-26, DR-27). |
| Correctness of data flow | Add, load and failure flows are consistent. Issues: DR-23 (guard mechanism), DR-28 (backup edge cases). |
| Failure modes | Strong: atomic commit, backup before overwrite, E3/E4 coexistence. Only DR-28. |
| Security | CSP, text-only rendering, id and title validation, explicit field copy are sound. Server hardening gaps: DR-25. `npm audit` and pinned dev dependency recorded. No secrets, no env vars. |
| Testability | Seams are good (injected storage, ids, document, defer, jsdom). DR-23 needs a clock seam. Manual checklist has pass criteria; DR-24 makes the perf page runnable. |
| Maintainability and simplicity | Right-sized. Minor: DR-29. |
| Operability and portability | `npm start` and fallback message defined. Gaps: DR-24, DR-25, DR-30. |
| Documentation sync | Owners and design-time matrix defined. Pending: DR-26, DR-27 once requirements v3 lands. |

### Counts by severity (new findings)
| Severity | Count | IDs |
|----------|-------|-----|
| Blocker | 0 | none |
| High | 0 | none |
| Medium | 2 | DR-23, DR-24 |
| Low | 6 | DR-25, DR-26, DR-27, DR-28, DR-29, DR-30 |

### Questions for the human
1. DR-23: confirm the mechanism for ignoring the second activation: a short suppression window after a successful add (for example 500 ms) instead of "same event-loop turn". Or accept the current behaviour and record that real double clicks still show E1.
2. DR-26: confirm renaming the status texts to `ST-1` to `ST-5` so they do not clash with story items `S1-S6`. (Superseded: requirements v3 already named them `SM1`-`SM5`, and architecture v3 adopted that; no human decision was needed.)

### Verdict: Approve with conditions
No Blocker or High remains. All 22 Round 1 findings are Resolved. Conditions: the architect folds DR-23 and DR-24 into architecture v3 (with the human answer to question 1), and batches DR-25 to DR-30 in the same revision, aligned with requirements v3. The orchestrator can check the v3 changes directly; a third design-review round is not needed unless DR-23 is redesigned beyond the suggestion.

## Round 3 (verification check)

Reviewed: docs/architecture.md v3 and v4 (section 13 history) against docs/requirements.md v4 (no v5 exists). This is a check of the Round 2 conditions, not a new full review. No Blocker, High or Medium was found, so no further review round is required.

### Round 2 findings: status
| ID | Status | Evidence in architecture v3/v4 |
|----|--------|--------------------------------|
| DR-23 | Resolved | Section 2 "Double activation" and section 4 `view.js` row: `SUPPRESS_EMPTY_SUBMIT_MS = 500`, `lastAddAt`, injected `now`; suppress when `now() - lastAddAt < 500`, E1 at 500 ms or later. Section 9 "View + fake clock" row covers +50, +499, +500, +1,000 ms, restart rules, and Enter plus click. Real double-click step in the section 9 manual checklist; R1 updated. Matches requirements FR-17 and A13. |
| DR-24 | Resolved | Section 4 `scripts/serve.js` row adds `tests/manual/` to the allow-list; `perf.html` and `perf.js` are in the section 3 diagram, section 4 table and section 10 tree; `perf.js` imports `../../src/...`; `serve.test.js` accepts `tests/manual/perf.html` and `perf.js`; R11 records the exposure. |
| DR-25 | Resolved | Section 4 `serve.js` row and section 8: fixed MIME map (`.js` as `text/javascript`), 400 on malformed percent-encoding, rejection of backslash, NUL, colon, `..`, drive forms, case-sensitive allow-list, `nosniff`, 405. Section 9 "Server test" lists `..\`, `%5c`, `%00`, `C:`, mixed case, `%zz`. |
| DR-26 | Resolved | Status ids are `SM1`-`SM5` throughout (section 2 "Status ids", section 4 Messages table, section 12 FR-15). Matches requirements v3 section 3. The `ST-n` suggestion in Round 2 is superseded. |
| DR-27 | Resolved | Header cites requirements v4; OI-3 and OI-4 closed citing requirements v3/v4; FR-15, FR-16, FR-17 mapped in section 12; v3 and v4 rows in section 13 record the triggers. |
| DR-28 | Resolved | Section 4 `taskStore.js` row, section 5 sequence and failure table, section 7, state diagram: `null` skips backup and writes main; a throwing `getItem` returns `{ok:false}` with nothing written. Both cases are in the section 9 `taskStore` row. |
| DR-29 | Resolved | `TASKS --> TITLE` edge removed from the section 3 diagram; `tasks.js` row says it imports nothing. `MAX_TITLE_LENGTH` is owned by `title.js`; `messages.js` holds no numeric limit; E2 text is `tooLongMessage(MAX_TITLE_LENGTH)`; section 9 `title.js` row asserts the exact E2 string and that it contains `String(MAX_TITLE_LENGTH)`. |
| DR-30 | Resolved | `"engines": {"node": ">=20"}` in section 8 and section 10; section 9 and R9 say the minimum is confirmed against the chosen `jsdom` at implementation. Not stating the exact `jsdom` version is acceptable at design stage. |

Round 2 totals: 8 Resolved, 0 Still open. Overall: DR-1 to DR-30 are Resolved.

### Specific checks requested
| Check | Result |
|-------|--------|
| New edge `VIEW --> TITLE` (section 3) | Acceptable. Direction is inward (UI to domain), no cycle: `TITLE` depends only on `MSG`, and neither imports `view`. It removes a duplicate trim rule in the view (DRY, single owner of "empty after trim") and `view.js` already imports no browser global beyond injected ones. `title.js` stays pure. Alternative (controller returns an "empty" flag) would add a call path for no gain. |
| `validateTitle` returns `reason` | Acceptable. Contract is `{ok, title}` or `{ok:false, error, reason}` with `reason` of `'empty'` or `'tooLong'`; section 9 unit row asserts both values, including whitespace-only. `error` and `reason` are redundant (the text is derivable from the reason), but keeping both is cheap and avoids a lookup in the controller. No finding. |
| `messages.js` `tooLongMessage(max)` template | Acceptable. It removes the second owner of 255 (DR-29). The module is now "texts plus one template function", still one responsibility. Output must equal requirements E2 `Task title must be 255 characters or fewer.`; the section 9 test asserts this. Minor wording nit only: section 4 Outputs column says "Frozen constants" although the module also exports a function (see DR-32). |
| Requirements v4 consistency | FR-17, A13, NFR-10 (one `jsdom` dev dependency) and NFR-9 (FR-1 to FR-17) agree with architecture v4. Two small wording drifts found (DR-31, DR-32). |

### New findings
| ID | Severity | Area | Finding | Evidence | Recommendation | Status |
|----|----------|------|---------|----------|----------------|--------|
| DR-31 | Low | Documentation sync | `docs/requirements.md` section 3, line before the SM list, still says "`docs/architecture.md` calls them S1-S5". Architecture v3 renamed them to SM1-SM5, so the sentence is false and points a reader to a non-existent id. | requirements.md section 3 "Status messages"; architecture.md section 4 Messages note. | Requirements-analyst removes that clause in the next requirements revision. Do not renumber ids. Not a blocker for planning. | Open |
| DR-32 | Low | Requirement wording / maintainability | (a) FR-17 says "empty submit" while architecture v4 (and A13) treat it as "empty after trimming, as FR-3". The acceptance criteria in requirements have no whitespace-only case, though architecture section 9 tests one. (b) `messages.js` Outputs cell says "Frozen constants" but also exports `tooLongMessage`. | requirements.md FR-17; architecture.md section 4 `messages.js` row and section 9 fake-clock row. | (a) Add one sentence to FR-17 (empty means empty after trimming) and one whitespace-only scenario in the next requirements revision. (b) In the next architecture touch, change Outputs to "Frozen constants and `tooLongMessage`". Neither blocks implementation: architecture is the stricter reading and the tests are defined. | Open |

### Counts by severity (Round 3 new findings)
| Severity | Count | IDs |
|----------|-------|-----|
| Blocker | 0 | none |
| High | 0 | none |
| Medium | 0 | none |
| Low | 2 | DR-31, DR-32 |

### Totals after Round 3
30 original findings (DR-1 to DR-30): 30 Resolved, 0 Open. New: 2 Low open (DR-31, DR-32). 0 Accepted risk status findings; accepted risks R1, R4, R7, R8 live in architecture section 11.

### Lenses, Round 3
| Lens | Result |
|------|--------|
| Requirement coverage | FR-1 to FR-17 and NFR-1 to NFR-12 each map to a component in section 12. No gold-plating. |
| Correctness of data flow | Add sequence shows suppression, validation failure, write failure and success as separate branches. No issues found. |
| Failure modes | No issues found. |
| Security | Server hardening, CSP, id and title validation are specified and tested. No issues found. |
| Testability | Fake clock and fake storage seams exist for every acceptance criterion; browser-only items are in the manual checklist. No issues found. |
| Maintainability and simplicity | No issues found beyond DR-32(b). |
| Operability and portability | `engines`, `npm start`, F1 fallback defined. No issues found. |
| Documentation sync | DR-31, DR-32(a). |

### Questions for the human
None new. The 500 ms window (DR-23) was confirmed by the human and is recorded in AD-11.

### Verdict: Approve
All Round 1 and Round 2 findings are Resolved. No Blocker, High or Medium remains. Two Low wording items (DR-31, DR-32) may be fixed in the next requirements or architecture touch and do not gate planning.

## Agreed Design Decisions
| ID | Decision | Rationale | Decided by (human / architect) | Round |
|----|----------|-----------|--------------------------------|-------|
| AD-1 | View ignores an empty submit that follows a successful add (mechanism to be refined, see DR-23) | Avoid an announced E1 after a successful add (DR-6) | human | 1 |
| AD-2 | Polite `role="status"` region with success texts in `messages.js` | WCAG 4.1.3 status messages (DR-7) | human | 1 |
| AD-3 | `jsdom` is the only dev dependency, exact pin, lockfile; axe, performance, forced-colors and 8-browser smoke are a manual checklist | Keep NFR-10 intent, prove focus and events (DR-8, DR-10) | human | 1 |
| AD-4 | `scripts/serve.js` with `npm start`, plus a visible fallback paragraph for `file://` | No way to run the app otherwise (DR-9) | human | 1 |
| AD-5 | Focus restoration by `{taskId, role}`; controller `updateDraft`; one edit at a time | Keep focus and draft across re-render (DR-1, DR-2) | architect | 2 |
| AD-6 | Id charset `^[A-Za-z0-9_-]{1,64}$`, explicit field copy, no selector from ids; `ids.js` extracted | Stored data is untrusted (DR-4, DR-14) | architect | 2 |
| AD-7 | Store owns "backup needed", re-reads raw value at save, leaves unreadable mode after a successful write; controller mode mirrors | One owner of state (DR-5) | architect | 2 |
| AD-8 | Actions return `{ok, snapshot}`; input cleared only on `ok`; unchanged edit skips save | DR-3, DR-17 | architect | 2 |
| AD-9 | CSP includes `form-action` and `base-uri`, meta first in `<head>`, asserted by tests | DR-11 | architect | 2 |
| AD-10 | `#list-status` below the list accepted as a recorded deviation; R4, R7, R8 accepted risks | DR-18, DR-20 | architect | 2 |
| AD-11 | Human chose a 500 ms suppression window for an empty (after trim) submit following a successful add, measured with an injected clock; ignored submits do not restart the window. Status messages are named `SM1`-`SM5` (the `ST-n` suggestion in DR-26 is superseded; no rename was needed) | Real double clicks are separate event-loop tasks, so a same-turn guard never fires (DR-23); `SM` ids avoid the clash with story items `S1-S6` (DR-26) | human (500 ms); architect (SM naming, from requirements v3) | 2, confirmed 3 |
| AD-12 | `view.js` imports `validateTitle` from `title.js` and uses `reason === 'empty'` for the suppression check; edge `VIEW --> TITLE` accepted | One owner of trim logic (DRY), inward dependency, no cycle | architect | 3 |
| AD-13 | `MAX_TITLE_LENGTH` owned by `title.js`; `messages.js` exports `tooLongMessage(max)`; `tasks.js` imports nothing | Single owner of 255 (DR-29) | architect | 3 |

## Architecture changes made as a result
| Finding | Change in architecture.md | Version |
|---------|---------------------------|---------|
| DR-1 | Focus restoration rule, view tests (sections 4, 9, 10) | 2 |
| DR-2 | `updateDraft`, one edit at a time, delete/toggle rules (section 4) | 2 |
| DR-3 | `{ok, snapshot}` results, diagram fixed (sections 4, 5) | 2 |
| DR-4 | Id charset, `ids.js`, explicit field copy, no id selectors (sections 4, 6, 8) | 2 |
| DR-5 | Store owns backup state, re-read at save, mode mirrors (sections 2, 4) | 2 |
| DR-6 | Same-turn empty-submit guard (sections 2, 4, 7, R1) | 2 |
| DR-7 | `#status` region, S1-S5 texts (section 4) | 2 |
| DR-8, DR-10 | `jsdom` sole dev dependency, manual checklist (sections 2, 8, 9) | 2 |
| DR-9 | `scripts/serve.js`, `npm start`, fallback paragraph (sections 2, 4, 10) | 2 |
| DR-11 to DR-22 | Changes as listed in architecture.md section 13, version 2 row | 2 |
| DR-23 | 500 ms suppression window with injected clock `now`, `lastAddAt`, fake-clock tests, manual double-click step, R1 (sections 2, 4, 5, 7, 9, 11) | 3 |
| DR-24 | `tests/manual/` in serve.js allow-list; `perf.html` and `perf.js` in diagram, table and tree; R11 (sections 3, 4, 10, 11) | 3 |
| DR-25 | MIME map, 400 on malformed encoding, Windows path rejections, `nosniff`, 405, extended server tests (sections 4, 8, 9) | 3 |
| DR-26 | Status ids renamed S1-S5 to SM1-SM5 (`ST-n` suggestion superseded) | 3 |
| DR-27 | Header cites requirements v4; OI-3 and OI-4 closed; FR-15 to FR-17 mapped (sections 11, 12, 13) | 3 |
| DR-28 | `getItem` null skips backup, throw returns `{ok:false}`; diagrams and tests updated (sections 4, 5, 7, 9) | 3 |
| DR-29 | `TASKS --> TITLE` edge removed; `MAX_TITLE_LENGTH` owned by `title.js`; `tooLongMessage(max)` (sections 3, 4, 9) | 3 |
| DR-30 | `engines` node `>=20` (sections 8, 9, 10, R9) | 3 |
| Human consistency request (not a review finding) | `validateTitle` returns `reason`; suppression uses "empty after trimming"; edge `VIEW --> TITLE` added (sections 2, 3, 4, 5, 7, 9, 11, 12); verified in Round 3 | 4 |
| DR-31, DR-32 | Open Low wording items; no architecture change required before planning | Not scheduled |
