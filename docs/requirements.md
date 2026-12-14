# Requirements — Develop a Simple To-Do Application

Based on: user-story/_extracted.md (Jira EPMCDMETST-77147)   Version: 5   Status: Approved

## 1. User Story
As a user, I want to create and manage my daily to-do tasks so that I can organize my activities and track my work efficiently.

Source functional requirements (verbatim):
- S1. Users should be able to add new tasks with a task title.
- S2. Users should be able to view all their added tasks.
- S3. Users should be able to mark tasks as completed.
- S4. Users should be able to edit existing tasks.
- S5. Users should be able to delete tasks.
- S6. Users should be able to distinguish completed and pending tasks.

Source acceptance criteria / NFRs: Not Found (derived below from the story and the clarification answers in section 9).

### Story-to-requirement traceability
| Source item | Requirements |
|-------------|--------------|
| S1 add task | FR-1, FR-2, FR-3, FR-4, FR-6, FR-15, FR-17 |
| S2 view tasks | FR-5, FR-6, FR-7, FR-16 |
| S3 mark completed | FR-8, FR-6, FR-15 |
| S4 edit task | FR-10, FR-11, FR-2, FR-6, FR-15 |
| S5 delete task | FR-12, FR-6, FR-15 |
| S6 distinguish completed/pending | FR-9, NFR-6 |
| Implied: storage failure / corrupt data | FR-13, FR-14, NFR-3, NFR-4 |
| Implied: accessibility of status changes (WCAG 4.1.3) | FR-15, NFR-6, NFR-8 |
| Implied: app must be served over HTTP to run | FR-16, NFR-10 |
| Implied: double activation of Add Task (empty submit within 500 ms of a successful add is ignored) | FR-1, FR-17 |
| Implied: quality attributes | NFR-1 to NFR-12 |

## 2. Scope
In scope: browser-only single-page web app (plain JavaScript ES modules, no server); add, view, complete/uncomplete, edit, delete tasks; persistence in browser localStorage; error handling for invalid input and storage failures; keyboard and screen-reader accessibility.

Out of scope: due dates, priorities, categories, reminders, search, drag-and-drop, import/export, multiple lists, filters, sorting, task counts, undo, delete confirmation, authentication, multiple users, server or network calls, cross-device sync.

Glossary: "task" is the only term for a to-do item. "Title" is the task text. "Pending" = not completed.

## 3. Functional Requirements
Error texts (exact): 
- E1 `Task title is required.`
- E2 `Task title must be 255 characters or fewer.`
- E3 `Unable to save the task. Please try again.`
- E4 `Saved tasks could not be read. Your stored data has not been changed.`
- E5 `Storage is unavailable, so tasks cannot be saved in this browser.`

Status messages (exact, polite screen-reader announcements; proposals for human confirmation). They are named SM1-SM5 in this document and in `docs/architecture.md` (DR-26), so they do not clash with source items S1-S6 in section 1:
- SM1 `Task added`
- SM2 `Task updated`
- SM3 `Task marked completed`
- SM4 `Task marked pending`
- SM5 `Task deleted`

Fallback message (exact, proposal for human confirmation):
- F1 `This app must be opened through a web server. Run npm start.`

| ID | Requirement | Priority | Acceptance criteria (Given/When/Then) |
|----|-------------|----------|----------------------------------------|
| FR-1 | The system shall let the user add a task by entering a title and selecting Add Task. | Must | **Positive:** Given an empty list and the title `Buy milk`, When the user selects Add Task, Then a task titled `Buy milk` appears in the list. **Positive (keyboard):** Given focus in the title input with `Buy milk`, When the user presses Enter, Then the task is added. **Edge (double click):** Given a valid title, When Add Task is activated twice rapidly, Then exactly one task is created. |
| FR-2 | The system shall trim leading and trailing whitespace from a title and accept it only if the trimmed title is 1 to 255 Unicode code points. This applies to add and edit. | Must | **Positive:** Given `  Buy milk  `, When added, Then the stored title is `Buy milk`. **Negative:** Given an empty string, When added, Then the task is rejected (see FR-3). **Negative:** Given `   ` (whitespace only), When added, Then the task is rejected. **Boundary:** Given a title of 1 code point, Then it is accepted. Given 254 code points, Then it is accepted. Given 255 code points, Then it is accepted. Given 256 code points, Then it is rejected. **Edge:** Given a title of 255 emoji (each one code point, including a surrogate pair in UTF-16), Then it is accepted; given 256, Then it is rejected. **Edge:** Given a title containing `<script>alert(1)</script>`, When added, Then it is accepted as plain text and displayed literally. |
| FR-3 | The system shall, when a title is rejected, show an inline error next to the input (E1 for empty after trimming, E2 for over 255 code points), keep the typed text in the input, and create no task. | Must | **Negative:** Given an empty input, When the user selects Add Task, Then `Task title is required.` is shown next to the input. **Negative:** Given 256 code points, When the user selects Add Task, Then `Task title must be 255 characters or fewer.` is shown. **Negative:** Given a rejected title `   `, Then the input still contains the typed text and the list is unchanged. **Positive:** Given an error is shown, When the user next adds a valid title, Then the error is removed. |
| FR-4 | The system shall, after a successful add, create the task as pending, clear the input, and give the task a unique id, allowing duplicate titles. | Must | **Positive:** Given a valid add, Then the new task is shown as pending and the input is empty. **Positive (duplicate):** Given a task `Buy milk` exists, When the user adds `Buy milk` again, Then two tasks titled `Buy milk` exist with different ids. **Boundary:** Given an empty list, When the first task is added, Then the list has 1 task; When a second is added, Then it has 2. |
| FR-5 | The system shall display all tasks in creation order, oldest first, with completed tasks remaining in their position. | Must | **Positive:** Given tasks A, B, C added in that order, Then they are shown A, B, C. **Positive:** Given B is completed, Then the order stays A, B, C. **Boundary:** Given 0, 1 and 1,000 tasks, Then all are displayed. **Negative:** Given a task is edited, Then its position is unchanged. |
| FR-6 | The system shall persist every successful add, edit, completion change and delete to browser localStorage and restore the tasks, with their order, titles and completed state, on the next load. | Must | **Positive:** Given tasks were added, When the page is reloaded, Then the same tasks appear in the same order with the same completed states. **Positive:** Given a task was deleted, When the page is reloaded, Then it does not reappear. **Edge:** Given a title with Unicode and combining characters, When reloaded, Then it is shown unchanged. |
| FR-7 | The system shall show an empty list with no error on first run, when nothing is stored. | Must | **Positive:** Given no stored data, When the app loads, Then an empty list is shown and no error message is displayed. **Boundary:** Given all tasks were deleted, When reloaded, Then the empty list is shown without error. |
| FR-8 | The system shall let the user mark a pending task as completed and a completed task as pending again, without changing its title or position. | Must | **Positive:** Given a pending task, When the user activates its checkbox, Then it becomes completed. **Positive:** Given a completed task, When the user activates its checkbox, Then it becomes pending. **Edge (repeat):** Given a task, When toggled twice, Then it is in its original state. **Negative:** Given a storage write failure, When toggling, Then the displayed state reverts to the stored state and E3 is shown. |
| FR-9 | The system shall present completed and pending tasks differently using a checked checkbox, strikethrough title text, and a text or ARIA label stating the state, so state is not conveyed by colour alone. | Must | **Positive:** Given a completed task, Then its checkbox is checked, its title is struck through, and its accessible name or state states "completed". **Positive:** Given a pending task, Then its checkbox is unchecked, the title has no strikethrough, and the state is "pending". **Negative:** Given colours are disabled (forced-colours mode), Then completed and pending remain distinguishable. |
| FR-10 | The system shall let the user edit a task title inline, with Save and Cancel actions, applying the validation of FR-2. | Must | **Positive:** Given task `Buy milk`, When the user selects edit, changes the title to `Buy oat milk` and selects Save, Then the title is `Buy oat milk`. **Positive:** Given an edit in progress, When the user selects Cancel, Then the original title is kept. **Negative:** Given an edit title of empty or `   `, When Save is selected, Then E1 is shown next to the edit field and the stored title is unchanged. **Negative:** Given 256 code points, When Save is selected, Then E2 is shown and the stored title is unchanged. **Boundary:** Given 255 code points, When Save is selected, Then it is saved. **Edge (unchanged title):** Given a task being edited, When Save is selected with the title unchanged after trimming, Then edit mode closes, nothing is saved (no write to storage) and no announcement is made (SM2 is not announced; see FR-15, A14). |
| FR-11 | The system shall keep a task's completed state unchanged when its title is edited, and shall keep the original title if the edit is invalid or cancelled. | Must | **Positive:** Given a completed task, When its title is edited and saved, Then it remains completed. **Positive:** Given a pending task, When edited, Then it remains pending. **Negative:** Given an invalid edit, Then the stored title equals the original and the edit field keeps the typed text with the inline error. |
| FR-12 | The system shall delete a task immediately when the user selects Delete, for both pending and completed tasks, without confirmation and without undo. | Must | **Positive:** Given a pending task, When Delete is selected, Then it is removed at once with no prompt. **Positive:** Given a completed task, When Delete is selected, Then it is removed. **Boundary:** Given exactly one task, When deleted, Then the empty list is shown. **Boundary:** Given two tasks with identical titles, When one is deleted, Then only that one is removed. **Negative:** Given a storage write failure, When Delete is selected, Then the task remains in the list and E3 is shown. |
| FR-13 | The system shall, when a write to localStorage fails (for example quota exceeded), show E3, leave the previously stored data intact, and keep the on-screen list consistent with the stored data. | Must | **Negative:** Given a write that throws a quota error, When the user adds a valid task, Then E3 is displayed, the stored data is identical to before, and the task is not shown as saved. **Negative:** Given localStorage is unavailable (access throws), When the app loads, Then E5 `Storage is unavailable, so tasks cannot be saved in this browser.` is displayed next to the task input. **Negative:** Given the same condition, Then an empty list is shown and the app does not crash. **Edge:** Given the same condition, When the user adds a valid task, Then the task appears in the in-memory list for the current session, and E5 remains displayed. **Edge:** Given the same condition, When the page is reloaded, Then the in-session tasks are not restored. **Positive:** Given a failure then a successful retry, Then E3 is removed and the task is saved. |
| FR-14 | The system shall, when stored data is unreadable (invalid JSON, wrong structure, or unsupported version), show E4, display an empty list, and not overwrite or delete the stored data; before any later write replaces it, the system shall preserve the unreadable value under a separate backup key, and refuse the write with E3 if the backup fails. | Must | **Negative:** Given the stored value is `{not json`, When the app loads, Then E4 is shown and the stored value is unchanged. **Negative:** Given a stored value with an unsupported version, Then E4 is shown. **Negative:** Given a stored array containing an entry with a missing id or non-string title, Then E4 is shown. **Positive:** Given unreadable data and the user adds a valid task, Then the original unreadable value is available under the backup key and the new task is saved. **Negative:** Given the backup write fails, When adding a task, Then E3 is shown and the original value is unchanged. |
| FR-15 | The system shall, after each successful add, edit save, completion change to completed, completion change to pending, and delete, announce a status message through a polite live region (not assertive, no focus move): SM1, SM2, SM3, SM4 and SM5 respectively. Basis: WCAG 2.1 SC 4.1.3, NFR-6. | Must | **Positive:** Given a valid title, When Add Task succeeds, Then the live region contains `Task added`. **Positive:** Given a saved valid edit, Then it contains `Task updated`. **Positive:** Given a pending task, When it is completed, Then it contains `Task marked completed`. **Positive:** Given a completed task, When it is made pending, Then it contains `Task marked pending`. **Positive:** Given a task, When it is deleted, Then it contains `Task deleted`. **Negative:** Given a rejected title (E1/E2) or a storage write failure (E3), Then no status message is announced for that action. **Negative:** Given an edit that is cancelled, Then no status message is announced. **Negative:** Given a task being edited, When Save is selected with the title unchanged after trimming, Then no status message is announced (see FR-10). **Edge (repeat):** Given two identical actions in a row (two adds), Then the second still results in an announcement (the region is cleared and re-set). **Check:** the live region has `aria-live="polite"` and is present in the page at load. |
| FR-16 | The system shall, when the page is opened from a `file://` address where ES modules cannot load, show the visible fallback message F1 instead of a blank page, and shall be runnable locally by `npm start` which serves the app over HTTP. | Must | **Positive:** Given the page is opened from `file://` and module scripts are blocked, When the page loads, Then `This app must be opened through a web server. Run npm start.` is visible. **Positive:** Given the app is served over HTTP (via `npm start`), When the page loads, Then F1 is not visible and the app works. **Negative:** Given the page is opened from `file://`, Then no task data is read or written. **Check:** the fallback is visible in the static HTML without running JavaScript modules, and is hidden once the app starts. |
| FR-17 | The system shall ignore an empty submit that occurs less than 500 ms after a successful add (double activation), shall not show E1 for it, and shall not make a status announcement for it. Elapsed time is measured from the successful add with a clock that tests can inject. An empty submit 500 ms or more after the successful add shall show E1 (FR-3). | Must | **Positive:** Given a valid title, When Add Task is activated twice within 500 ms, Then exactly one task is created, E1 is not shown, and no announcement is made for the second activation. **Negative:** Given an empty input and no successful add yet, When Add Task is activated, Then E1 is shown (FR-3 unchanged). **Negative:** Given a successful add, When an empty submit occurs 1,000 ms later, Then E1 is shown. **Negative:** Given an add that failed (E1, E2 or E3), When an empty submit follows within 500 ms, Then E1 is shown (only a successful add starts the window). **Boundary (injected clock):** Given a successful add at time t, When an empty submit occurs at t+499 ms (elapsed < 500 ms), Then it is ignored with no E1 and no announcement. When it occurs at t+500 ms, Then E1 is shown. When it occurs at t+501 ms, Then E1 is shown. **Edge:** Given a successful add followed by Enter and click within 500 ms, Then one task is created, E1 is not shown, and no second announcement is made. **Edge:** Given a successful add, When a second valid non-empty title is submitted within 500 ms, Then it is added normally (only empty submits are ignored). **Edge:** Given an ignored empty submit at t+100 ms, When an empty submit occurs at t+500 ms, Then E1 is shown (an ignored submit does not restart the window). |

## 4. Non-Functional Requirements
| ID | Category | Requirement | Measurable target |
|----|----------|-------------|-------------------|
| NFR-1 | Security | User-entered text shall be rendered as text only, never as HTML. | 0 uses of `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, or `eval` with user text; verified by static search and a test that renders `<img src=x onerror=alert(1)>` as literal text. |
| NFR-2 | Security | The app shall make no network requests and contain no secrets. | 0 network requests during any FR scenario (verified by test/browser network log); 0 secrets in repository, output, or logs. |
| NFR-3 | Reliability | A storage failure or unreadable stored data shall never cause loss of previously stored tasks. | In 100% of the FR-13 and FR-14 scenarios, the stored value after the failure equals the value before (or is preserved under the backup key). |
| NFR-4 | Reliability | Storage shall use a single versioned localStorage key holding a version number, so future format changes can be detected. | 1 key for task data; stored data contains a version field; verified by test. |
| NFR-5 | Performance | The task list shall render in under 100 ms for 1,000 tasks. | Measured render time < 100 ms for 1,000 tasks in the latest Chrome (median of 5 runs); the method is defined in the test plan. |
| NFR-6 | Usability / Accessibility | The app shall conform to WCAG 2.1 Level AA for its implemented functionality. | 0 AA violations reported by an automated checker (for example axe) and a manual checklist pass; text contrast at least 4.5:1. |
| NFR-7 | Usability / Accessibility | Every function shall be operable by keyboard alone, with a visible focus indicator. | Add, complete, edit, Save, Cancel and Delete are all completed using only the keyboard; focus indicator contrast at least 3:1. |
| NFR-8 | Usability | Validation and storage errors shall be shown next to the input concerned, in text that is announced to assistive technology. | Each error is in an element associated with its input (aria-describedby or live region); verified by test. |
| NFR-9 | Portability | The app shall work in the latest two versions of Chrome, Edge, Firefox and Safari. | Manual or automated smoke test of FR-1 to FR-17 passes in each of the 8 browser versions. |
| NFR-10 | Maintainability | The code shall use plain JavaScript ES modules with no build step and no runtime dependencies. Exactly one dev-only dependency, `jsdom`, is allowed. | 0 runtime dependencies; 0 build steps; exactly 1 dev dependency (`jsdom`), version-pinned (exact version, no range) and its reason recorded; app runs from static files served over HTTP (FR-16). |
| NFR-11 | Testability | Every FR shall be verifiable without network access or a server, with automated tests. | 100% of FRs have at least 1 automated test; tests pass with the network disabled. |
| NFR-12 | Security | External input (stored data and user text) shall be validated before use. | Stored data is schema-checked on load (FR-14); titles validated per FR-2; 0 unvalidated writes in tests. |

## 5. Data & Interfaces
- Input: task title typed into a text field; user actions (add, toggle, edit, save, cancel, delete).
- Task record: id (unique), title (string, 1-255 code points after trim), completed (boolean), creation order. Field encoding is a design decision.
- Storage: one versioned localStorage key (the key name: decided in design). A separate backup key is used only as per FR-14.
- Output: rendered task list and inline messages in the browser. No files, no APIs, no network.
- Missing-data rule: any value that cannot be provided is shown as `Not Found`; the app itself has no displayed data fields that can be missing.

## 6. Assumptions
| # | Assumption | Owner to confirm |
|---|------------|------------------|
| A1 | The Jira story contains no acceptance criteria; the criteria here are derived from the story and the human answers. | Product owner |
| A2 | "Code points" are counted using Unicode code points (not UTF-16 units, not grapheme clusters). | Product owner |
| A3 | The text of E1-E4 is proposed by the analyst, since none was given. | Product owner |
| A4 | The backup-key behaviour in FR-14 is the analyst's choice to meet "never lose existing data" while still letting the user continue. | Product owner / architect |
| A5 | Ids are generated by the app and never shown to the user. | Architect |
| A6 | Edit is available for completed tasks too. | Product owner |
| A7 | In-page state follows the stored state: when a write fails the display reverts. | Architect |
| A8 | "Latest two versions" means the two most recent stable releases at test time. | QA |
| A9 | The wording of E5 is the analyst's proposal, for human confirmation. | Product owner |
| A11 | The wording of SM1-SM5 (status messages) and F1 (file:// fallback) comes from `docs/architecture.md` and is a proposal, for human confirmation. | Product owner |
| A12 | Announcements use a polite live region and are not sent for rejected, failed or cancelled actions. | Product owner / architect |
| A13 | The 500 ms suppression window in FR-17 is the human-approved value (design review DR-23). It replaces the same-event-loop-turn rule. Elapsed time is measured by an injectable clock; the window starts only at a successful add; an ignored submit does not restart it. | Product owner (approved) |
| A14 | A Save with a title unchanged after trimming is a no-op: edit mode closes, nothing is written and SM2 is not announced, because nothing was updated. Matches `docs/architecture.md`. | Product owner (via OI-3) |
| A10 | When storage is unavailable at load, the app stays usable in-session with an in-memory list; this is the analyst's choice, for human confirmation. It is an exception to A7 (display follows stored state), because no stored state exists. | Product owner / architect |

## 7. Constraints
- Browser-only, no server, no network calls, no authentication, single user.
- Plain JavaScript ES modules; persistence only via localStorage.
- Work on `feature/<slug>` branches; IDs never renumbered.

## 8. Open Items
- OI-1: The localStorage key name, backup key name and stored JSON schema are for design to decide (non-blocking).
- OI-2: The cross-browser test method for NFR-9 is for the test plan to decide (non-blocking).
- OI-3: Product owner to confirm assumptions A1-A14 (A13 already approved), including the proposed texts SM1-SM5 and F1 (non-blocking).
- OI-4: Closed in v3. NFR-10 now allows exactly one pinned dev dependency (`jsdom`).

## 9. Clarification Log
| # | Question | Answer | Answered by | Date |
|---|----------|--------|-------------|------|
| 1-3 | Platform, technology, storage, error behaviour, first run, users | Browser-only single-page web app, plain JavaScript ES modules, no server; tasks persist in localStorage under one versioned key; storage failures (quota/corrupt) show an error and never lose existing data; empty first run shows an empty list; single user, no authentication, no network calls. | Human | 2026-12-11 |
| 4-7 | Title validation, duplicates, edit, delete | Trim title, reject empty result, 1-255 code points, inline error next to input keeping typed text; duplicates allowed (unique id per task); inline edit with Save/Cancel, same validation, invalid edit keeps original title, edit never changes completed state; delete immediate, no confirmation, no undo, for pending and completed tasks. | Human | 2026-12-11 |
| 8-10 | Order, display, accessibility, browsers, performance, out of scope | Creation order oldest first, completed tasks stay in place, no filters/sorting/counts; checkbox + strikethrough + text/ARIA label, WCAG 2.1 AA, keyboard operable, visible focus; latest two versions of Chrome/Edge/Firefox/Safari; list renders under 100 ms for 1,000 tasks. Out of scope: due dates, priorities, categories, reminders, search, drag-and-drop, import/export, multiple lists. | Human | 2026-12-11 |

## 10. Revision History
| Version | Date | Change |
|---------|------|--------|
| 1 | 2026-12-11 | Initial draft from story and clarification answers. |
| 2 | 2026-12-11 | Docs-sync findings. Section 1 traceability: corrected NFR range to NFR-1 to NFR-12. Added error text E5 (storage unavailable at load). FR-13: removed "storage unavailable" from the write-failure example, and replaced the vague load scenario with E5 scenarios stating the list shows empty, the app stays usable in-session, and in-session tasks are not restored after reload. Added assumptions A9 and A10, and updated OI-3 to A1-A10. No IDs renumbered. |
| 3 | 2026-12-11 | Design-review revision (human-approved: architecture OI-3/OI-4, DR-6 to DR-10). Added FR-15 (polite status announcements SM1-SM5, WCAG 4.1.3), FR-16 (file:// fallback F1 and `npm start`), FR-17 (empty submit after a successful add in the same turn is ignored, no E1). Changed NFR-10 (exactly one pinned dev dependency, `jsdom`) and NFR-9 (smoke test now FR-1 to FR-17). Updated section 1 traceability, section 3 text lists, assumptions A11-A12, open items OI-3/OI-4. No IDs renumbered. |
| 4 | 2026-12-11 | Design-review revision (DR-23, human decision). FR-17 changed from "same event-loop turn" to a 500 ms window: an empty submit less than 500 ms after a successful add (injectable clock) is ignored with no E1 and no announcement; at 500 ms or later E1 is shown. Added boundary scenarios at 499, 500 and 501 ms. Updated section 1 traceability row, added assumption A13, updated OI-3. NFR-9 and other references do not quote the old wording and are unchanged. No IDs renumbered. |
| 5 | 2026-12-11 | Docs-sync fixes. Removed the blank line that broke the FR table before FR-15 (NFR table checked, no break). Reworded the status-message note: architecture now uses SM1-SM5 (DR-26). FR-10 edge and FR-15 negative now state that Save with an unchanged title closes edit mode, writes nothing and announces nothing. Added assumption A14 and updated OI-3 to A1-A14. No IDs renumbered. |
