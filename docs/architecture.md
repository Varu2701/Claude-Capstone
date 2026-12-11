# Architecture — Develop a Simple To-Do Application

Based on: docs/requirements.md v2   Version: 1   Status: Draft

## 1. Context & Goals
A browser-only single-page to-do app. Plain JavaScript ES modules, no server, no build step, no runtime dependencies. Tasks persist in `localStorage`. The design keeps UI, business rules and storage in separate modules. Browser objects (`document`, `localStorage`, id source) are injected at one composition root, so all logic runs under `node:test` without a browser.

Top drivers:
- FR-2, FR-3, FR-10: title validation (trim, 1-255 code points) with exact error texts E1/E2.
- FR-6, FR-13, FR-14, NFR-3, NFR-4: durable, versioned, never-lossy storage with explicit failure modes (E3, E4, E5).
- NFR-1, NFR-2, NFR-12: text-only rendering, no network, validate everything loaded.
- NFR-5: 1,000 tasks render in under 100 ms.
- NFR-6, NFR-7, NFR-8: WCAG 2.1 AA, keyboard-only, announced errors.
- NFR-10, NFR-11: no build, no runtime deps, every FR testable offline.

## 2. Technology Choices
| Concern | Options considered | Decision | Rationale (FR/NFR ids) |
|---------|--------------------|----------|------------------------|
| Language / modules | (a) Plain JS ES modules; (b) TypeScript + bundler; (c) framework (React/Vue) | (a) Plain ES modules, JSDoc comments for contracts | NFR-10 forbids build step and runtime deps; (b) and (c) need a build or runtime. App is small. |
| Rendering | (a) Direct DOM creation with `textContent`; (b) `innerHTML` templates; (c) virtual-DOM library | (a) | NFR-1 bans HTML injection of user text; (b) rejected for that reason; (c) breaks NFR-10. |
| List update strategy (NFR-5) | (a) Full re-render into a `DocumentFragment`, one `replaceChildren` call, one delegated listener on the list; (b) keyed DOM diffing; (c) windowing/virtualisation | (a) | 1,000 rows is about 5-6k nodes, well under 100 ms in modern engines. (b) and (c) add complexity not justified by the stated load. Fallback if measured over budget: (b). |
| Storage | (a) One localStorage key holding a JSON document `{version, tasks[]}`; (b) one key per task; (c) IndexedDB | (a) | NFR-4 requires one versioned key; FR-6 order is the array order; (c) is async and out of the constraint "persistence only via localStorage". |
| Storage access | (a) Inject a `Storage`-like object into a `taskStore` module; (b) call `localStorage` directly | (a) Dependency injection (Adapter seam) | Problem solved: tests need fake storages that throw (quota, unavailable, SecurityError) for FR-13/FR-14/NFR-3. |
| State ownership | (a) One controller owns state and mutates only after persistence succeeds; (b) state in the DOM; (c) event bus / observer | (a) | FR-8/12/13 require atomic "write first, then commit" behaviour (A7). (c) not needed: one view, one direct call. |
| Failure modes | (a) Explicit three-state mode (`normal`, `unreadable`, `memory`); (b) a pair of booleans | (a) State machine | Three interacting cases (E4 backup-before-write, E5 in-memory, normal) with different write rules; booleans would hide invalid combinations. |
| Id generation | (a) `crypto.randomUUID()` with fallback to time+random string; (b) incrementing counter | (a), injected as `newId` function | FR-4 unique ids that stay unique across reloads (a counter would need persisting). Injection makes tests deterministic. |
| View testing | (a) Tiny hand-written fake DOM in `tests/helpers/`; (b) jsdom dev dependency; (c) real browser only | (a) for logic tests, plus (c) manual/automated browser checks for axe, perf, cross-browser | NFR-10 / NFR-11: keeps `npm test` dependency-free. jsdom (b) is acceptable if the fake becomes costly. |
| Serving | (a) Any static file server; (b) opening `file://` | (a) | Browsers block module scripts on `file://`. Documented in README by docs-sync. NFR-10 is met: only static files. |

## 3. Component Diagram
Dependencies point inward: `main` -> `view` / `controller` -> `domain` / `store`. Domain has no browser API. The `store` receives a Storage-like object; the `view` receives a document.

```mermaid
flowchart LR
  subgraph Browser edge
    HTML[index.html + styles.css]
    MAIN[src/main.js<br/>composition root]
  end
  subgraph UI
    VIEW[src/ui/view.js]
  end
  subgraph Application
    CTRL[src/controller/todoController.js]
  end
  subgraph Domain
    TASKS[src/domain/tasks.js]
    TITLE[src/domain/title.js]
    MSG[src/messages.js]
  end
  subgraph Persistence
    STORE[src/storage/taskStore.js]
  end
  LS[(localStorage<br/>injected)]
  HTML --> MAIN
  MAIN --> VIEW
  MAIN --> CTRL
  MAIN --> STORE
  VIEW --> CTRL
  CTRL --> TASKS
  CTRL --> STORE
  CTRL --> MSG
  TASKS --> TITLE
  TITLE --> MSG
  STORE -. injected .-> LS
```

## 4. Components & Responsibilities
| Component (module) | Responsibility | Inputs | Outputs | Covers (FR/NFR) |
|--------------------|----------------|--------|---------|-----------------|
| `src/messages.js` | Single owner of error texts E1-E5 and `MAX_TITLE_LENGTH` (255). | none | Frozen constants | FR-3, FR-13, FR-14, NFR-8 |
| `src/domain/title.js` | `validateTitle(raw)`: trim, count code points via `Array.from`, return `{ok, title}` or `{ok:false, error}`. | raw string | result object | FR-2, FR-3, FR-10, NFR-12 |
| `src/domain/tasks.js` | Pure functions `addTask`, `toggleTask`, `editTitle`, `deleteTask`. Return a new array; never mutate input. Order is array order; new tasks are appended. | tasks array, args, `newId` | new tasks array | FR-4, FR-5, FR-8, FR-11, FR-12 |
| `src/storage/taskStore.js` | `createTaskStore({storage, key, backupKey})`: `load()`, `save(tasks)`. Schema-checks on load; backup-before-overwrite; catches every storage exception. Never throws. | Storage-like or `null`, tasks | load result, save result | FR-6, FR-7, FR-13, FR-14, NFR-3, NFR-4, NFR-12 |
| `src/controller/todoController.js` | `createTodoController({store, newId})`: owns state and mode; runs validation, domain op, then `store.save`; commits state only on success; exposes `getState()` and actions `add`, `toggle`, `startEdit`, `saveEdit`, `cancelEdit`, `remove`. | action calls | state snapshot (copy) | FR-1 to FR-5, FR-8 to FR-14, NFR-3 |
| `src/ui/view.js` | `createView({document, root, controller})`: builds DOM with `createElement` and `textContent`, renders a snapshot, delegates events, manages focus, ARIA and error regions. | state snapshot, DOM events | DOM, controller calls | FR-1, FR-3, FR-5, FR-7, FR-9, FR-10, NFR-1, NFR-5 to NFR-8 |
| `src/main.js` | Composition root: obtains `localStorage` in `try/catch` (null if access throws), builds store, controller, view; first render. Only file that touches globals. | `window` globals | running app | FR-6, FR-13, NFR-2, NFR-10 |
| `index.html`, `styles.css` | Static markup (form, label, regions), a `Content-Security-Policy` meta (`default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'`), visible focus, contrast, forced-colors rules. | none | page | NFR-2, NFR-6, NFR-7, NFR-9 |

### Contracts
- `store.load()` returns one of: `{status:'empty'}`, `{status:'ok', tasks}`, `{status:'unreadable'}`, `{status:'unavailable'}`.
- `store.save(tasks)` returns `{ok:true}` or `{ok:false}`. In `unreadable` mode its first successful call writes the saved raw value to the backup key, then the main key.
- Controller state snapshot: `{tasks, mode, storageMessage, addError, listError, edit}` where `edit` is `null` or `{id, draft, error}`.
- Controller actions return the new snapshot. The view re-renders from it.

### Controller mode (state machine)
```mermaid
stateDiagram-v2
  [*] --> normal: load empty or ok
  [*] --> unreadable: load unreadable (E4 shown, list empty)
  [*] --> memory: load unavailable (E5 shown, list empty)
  unreadable --> normal: save succeeds after backup (E4 cleared)
  unreadable --> unreadable: backup or write fails (E3 shown)
  normal --> normal: save fails (E3 shown, state unchanged)
  memory --> memory: all changes kept in memory only (E5 stays)
```

## 5. Data Flow
### Main flow: add task, with failure branches
```mermaid
sequenceDiagram
  actor U as User
  participant V as view
  participant C as controller
  participant D as domain (title, tasks)
  participant S as taskStore
  participant L as localStorage
  U->>V: Enter / Add Task
  V->>C: add(rawTitle)
  C->>D: validateTitle(rawTitle)
  alt invalid (E1 or E2)
    D-->>C: error
    C-->>V: snapshot with addError, tasks unchanged
    V-->>U: inline error, typed text kept
  else valid
    C->>D: addTask(tasks, title, newId)
    D-->>C: nextTasks (new array)
    alt mode is memory
      C-->>V: commit nextTasks (E5 stays)
    else
      C->>S: save(nextTasks)
      alt unreadable mode
        S->>L: setItem(backupKey, rawUnreadable)
      end
      S->>L: setItem(key, json)
      alt write or backup throws
        S-->>C: ok false
        C-->>V: snapshot unchanged + E3
      else success
        S-->>C: ok true
        C-->>V: commit nextTasks, clear errors
      end
    end
    V-->>U: list re-rendered, input cleared
  end
```

### Load flow
```mermaid
sequenceDiagram
  participant M as main
  participant S as taskStore
  participant C as controller
  participant V as view
  M->>S: load()
  alt storage null or getItem throws
    S-->>C: unavailable
    C->>V: empty list, E5 beside input, mode memory
  else key absent
    S-->>C: empty
    C->>V: empty list, no message (FR-7)
  else invalid JSON, wrong shape, bad version, bad entry
    S-->>C: unreadable (raw kept inside store, nothing written)
    C->>V: empty list, E4, mode unreadable
  else valid
    S-->>C: ok tasks
    C->>V: tasks in stored order
  end
```

### Failure flows
| Failure | Detection | User message | State after | Recovery |
|---------|-----------|--------------|-------------|----------|
| Empty/whitespace title | `validateTitle` | E1 next to the input (add or edit field) | No change; typed text kept | Enter a valid title; error removed on next success |
| Title over 255 code points | `validateTitle` | E2 | Same as above | Shorten the title |
| Write fails (quota, etc.) on add/edit/toggle/delete | `save` returns `{ok:false}` | E3 (add area for add, edit error for edit, list status for toggle/delete) | In-memory state not committed; checkbox reverts on re-render; stored value untouched (FR-8, FR-12, FR-13) | Retry; E3 cleared on success |
| Storage unavailable at load | `storage` null or `getItem` throws | E5 next to the task input, persistent | Empty list, mode `memory`; changes live only in session; lost on reload (A10) | None in this browser |
| Unreadable stored data | Schema check fails | E4 | Empty list, stored value untouched, mode `unreadable` | Next successful save backs up raw value to backup key first; if backup fails, E3 and nothing is written |
| Partial data (some entries invalid) | Schema check is all-or-nothing | E4 | Whole value treated as unreadable (no partial load) | As above |
| Missing data | App has no displayed fields that can be missing | `Not Found` rule not applicable | Not applicable | Not applicable |

## 6. Data Model / File Formats (resolves OI-1)
- Main key: `todoApp.tasks`
- Backup key: `todoApp.tasks.backup` (holds the raw unreadable string exactly as found)
- The key name carries no version; the `version` field inside the value detects format change (NFR-4).

```json
{
  "version": 1,
  "tasks": [
    { "id": "string, non-empty, unique", "title": "string, 1-255 code points", "completed": false }
  ]
}
```
- Creation order = array order (no timestamp field; FR-5). Edit and toggle replace the entry in place.
- Load validation (NFR-12, FR-14): value parses as JSON; is an object; `version === 1`; `tasks` is an array; each entry is an object with a non-empty string `id`, a string `title` of 1-255 code points, and boolean `completed`; ids are unique. Any failure means `unreadable`. Extra properties are ignored and dropped on next save.
- Ids are never shown (A5).
- Backup semantics: only one backup slot. A later unreadable value (for example edited by hand after a successful save) overwrites the earlier backup. Accepted for this scope.

## 7. Error Handling Strategy
- Every `localStorage` call (`getItem`, `setItem`) sits inside `try/catch` in `taskStore`; nothing else catches storage errors. `store` never throws and never logs raw data.
- Atomic commit: the controller computes `nextTasks` from the domain function, calls `save`, and replaces its state only on `{ok:true}`. This implements A7 and FR-8/12/13. `setItem` either fully writes or throws, so the prior stored value is kept (NFR-3).
- Block-until-recovered: in `unreadable` mode the backup write must succeed before the main write. Failure returns E3 and writes nothing (FR-14).
- Messages are constants from `src/messages.js`; no stack traces, paths or storage contents reach the UI.
- Error placement (NFR-8): `#add-error` (validation/E3 for add), `#storage-status` (E4/E5, persistent, next to the input), `#list-status` (E3 for toggle/delete), and a per-row edit error. Each is a `role="alert"` element and is referenced by `aria-describedby` from its input where one exists.
- Double activation (FR-1 edge): the input is cleared synchronously after a successful add, so a second activation sees an empty title and creates no task. It shows E1 (see Risks).

## 8. Security Considerations
- NFR-1: `view.js` uses only `createElement`, `textContent`, `setAttribute`, `append`/`replaceChildren`. No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`. A test greps `src/` for these tokens, and another renders `<img src=x onerror=alert(1)>` and asserts it is a text node.
- NFR-2: no `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon` or external URLs. CSP meta with `connect-src 'none'` enforces it in the browser. No secrets exist; `.env.example` is not needed by the app (docs-sync decides).
- NFR-12: titles are validated by `validateTitle` before use; stored data is schema-checked on load because storage is user-editable.
- Dependencies: zero runtime. `package.json` has `"type":"module"` and a `test` script (`node --test`) only. Any dev tool (for example axe) is version-pinned and recorded with a reason.
- Least privilege: the app touches only `localStorage` keys `todoApp.tasks` and `todoApp.tasks.backup`.

## 9. Testing Strategy
Runner: `node --test`, no network, no browser (NFR-11). Fakes: `createFakeStorage({failOn})` (honours the same contract as `Storage`, throws like a real quota error), `createFakeDom()`.

| Level | What | Requirements |
|-------|------|--------------|
| Unit: `title.js` | 0, 1, 254, 255, 256 code points; whitespace-only; 255/256 emoji (surrogate pairs); `<script>` text accepted; combining characters | FR-2, FR-3, FR-10, NFR-12 |
| Unit: `tasks.js` | add appends in order, duplicates get distinct ids, toggle twice, edit keeps position and completed, delete one of two identical titles, input not mutated | FR-4, FR-5, FR-8, FR-11, FR-12 |
| Integration: `taskStore` + fake storage | empty, ok round trip, invalid JSON, wrong version, entry with missing id or non-string title, duplicate ids, unavailable (null and throwing), quota error leaves stored value identical, backup written before overwrite, backup failure blocks write, single key with `version` | FR-6, FR-7, FR-13, FR-14, NFR-3, NFR-4, NFR-12 |
| Integration: controller + store + fakes | each action success and write-failure revert with E3, E4 mode flow, E5 in-memory session, retry clears E3, edit invalid keeps draft and original | FR-1 to FR-5, FR-8 to FR-14 |
| View with fake DOM | text-only rendering, completed shows checked + strike class + "Completed" text, pending shows "Pending", errors are `role="alert"` and described-by linked, buttons and checkbox are native controls, Enter adds, Escape cancels edit, grep for banned APIs and network calls | FR-3, FR-9, FR-10, NFR-1, NFR-2, NFR-7, NFR-8 |
| Browser checks (documented in test plan) | axe scan and manual keyboard/screen-reader checklist; forced-colors check; `tests/manual/perf.html` renders 1,000 tasks and reports median of 5 `performance.now()` runs; smoke of FR-1 to FR-14 in 8 browser versions (method decided in test plan, OI-2) | NFR-5, NFR-6, NFR-7, NFR-9, FR-9 |

## 10. Project Structure
```
index.html
styles.css
package.json                 # "type":"module", scripts.test only, no dependencies
src/
  main.js                    # composition root
  messages.js
  domain/
    title.js
    tasks.js
  storage/
    taskStore.js
  controller/
    todoController.js
  ui/
    view.js
tests/
  helpers/
    fakeStorage.js
    fakeDom.js
  title.test.js
  tasks.test.js
  taskStore.test.js
  todoController.test.js
  view.test.js
  security.test.js           # banned-API and network grep
  manual/
    perf.html                # NFR-5 measurement page
docs/
  requirements.md
  architecture.md
  traceability.md
```

### UI and accessibility approach (NFR-5, NFR-6, NFR-7, NFR-8, FR-9)
- Markup: a `<form>` with a visible `<label>` for the title input and a submit `<button>`; Enter submits natively. List is `<ul>`; each `<li>` has a native `<input type="checkbox">`, the title in a `<span>` (strikethrough via `text-decoration: line-through` when completed), a visually hidden text "Completed" or "Pending", and native `<button>` elements for Edit and Delete. Accessible names include the task title (for example "Delete: Buy milk") through `aria-label`.
- Forced colours: state is also given by checkbox checked state and visible/hidden status text, not colour. Focus uses `outline` (kept in forced-colors mode), 3:1 or better; text contrast 4.5:1 or better.
- Edit mode: the row swaps to a text input with Save and Cancel buttons. Enter saves, Escape cancels. Focus moves to the edit input on start, and back to that row's Edit button after Save or Cancel. After Delete, focus moves to the add input.
- Performance: one delegated `click`/`change`/`keydown` listener on the `<ul>`; rows built into a `DocumentFragment`; a single `replaceChildren`. No per-row listeners.
- Only real controls are used, so ARIA is limited to `aria-label`, `aria-describedby`, `aria-invalid` on a rejected input, and `role="alert"`.

## 11. Risks & Open Questions
| # | Risk / question | Impact | Mitigation |
|---|-----------------|--------|------------|
| R1 | Double activation of Add Task: the second activation shows E1 because the input is already empty. | FR-1 edge is met (one task) but a brief error may appear. | Accepted; error clears on next valid add. Raise with product owner if undesired. |
| R2 | Full re-render may exceed 100 ms on slow devices. | NFR-5 | Measure with `tests/manual/perf.html`; fall back to keyed diffing. |
| R3 | Module scripts do not load from `file://`. | Usage | Document use of a static server in README. |
| R4 | One backup slot can be overwritten by a later unreadable value. | Data in backup lost | Accepted; documented in section 6. |
| R5 | `crypto.randomUUID` missing in old or insecure contexts. | FR-4 | Fallback id generator in `main.js`; tested via injected `newId`. |
| R6 | Full re-render on edit-mode changes may drop focus or text. | NFR-7 | Draft and focus target kept in controller/view state and restored after render. |
| R7 | Cross-tab changes are not synchronised. | Stale view | Out of scope (single user, no sync); not designed for. |
| OI-1 | Key names, backup key, JSON schema | Resolved in section 6 | Closed. |
| OI-2 | NFR-9 test method | Open | Test plan stage. |

No blocking open questions.

## 12. Requirement Coverage
| Requirement | Component(s) |
|-------------|--------------|
| FR-1 | `view.js`, `todoController.js`, `tasks.js` |
| FR-2 | `title.js`, `messages.js` |
| FR-3 | `title.js`, `todoController.js`, `view.js`, `messages.js` |
| FR-4 | `tasks.js`, `main.js` (id source), `todoController.js` |
| FR-5 | `tasks.js` (array order), `view.js` |
| FR-6 | `taskStore.js`, `todoController.js` |
| FR-7 | `taskStore.js`, `todoController.js`, `view.js` |
| FR-8 | `tasks.js`, `todoController.js`, `view.js` |
| FR-9 | `view.js`, `styles.css` |
| FR-10 | `title.js`, `todoController.js`, `view.js` |
| FR-11 | `tasks.js`, `todoController.js` |
| FR-12 | `tasks.js`, `todoController.js`, `view.js` |
| FR-13 | `taskStore.js`, `todoController.js` (modes), `main.js`, `messages.js` |
| FR-14 | `taskStore.js`, `todoController.js`, `messages.js` |
| NFR-1 | `view.js`, `security.test.js` |
| NFR-2 | `index.html` (CSP), all modules (no network APIs), `security.test.js` |
| NFR-3 | `taskStore.js`, `todoController.js` (commit after save) |
| NFR-4 | `taskStore.js`, section 6 schema |
| NFR-5 | `view.js` (fragment, delegation), `tests/manual/perf.html` |
| NFR-6 | `view.js`, `index.html`, `styles.css` |
| NFR-7 | `view.js`, `styles.css` |
| NFR-8 | `view.js`, `index.html` (alert regions), `todoController.js` (message placement) |
| NFR-9 | `index.html`, `main.js` (standard APIs only, id fallback) |
| NFR-10 | `package.json` (no dependencies), project structure, `main.js` |
| NFR-11 | `tests/` with injected fakes; all modules use dependency injection |
| NFR-12 | `title.js`, `taskStore.js` (load schema check) |

## 13. Revision History
| Version | Date | Change | Trigger (review finding / human request) |
|---------|------|--------|------------------------------------------|
| 1 | 2026-12-11 | Initial architecture from requirements v2; resolves OI-1. | Stage 2 brief |
