# Architecture — Develop a Simple To-Do Application

Based on: docs/requirements.md v4   Version: 4   Status: Approved

## 1. Context & Goals
A browser-only single-page to-do app. Plain JavaScript ES modules, no build step, no runtime dependencies. Tasks persist in `localStorage`. The design keeps UI, business rules and storage in separate modules. Browser objects (`document`, `localStorage`, id source, clock) are injected at one composition root, so logic runs under `node:test` (view tests run on `jsdom`, the only dev dependency, NFR-10). A tiny stdlib static server (`scripts/serve.js`, `npm start`) lets users run the app, because module scripts do not load from `file://` (FR-16).

Top drivers:
- FR-2, FR-3, FR-10: title validation (trim, 1-255 code points) with exact error texts E1/E2.
- FR-6, FR-13, FR-14, NFR-3, NFR-4: durable, versioned, never-lossy storage with explicit failure modes (E3, E4, E5).
- NFR-1, NFR-2, NFR-12: text-only rendering, no network, validate everything loaded.
- NFR-5: 1,000 tasks render in under 100 ms.
- NFR-6, NFR-7, NFR-8, FR-15: WCAG 2.1 AA, keyboard-only, announced errors and polite status messages SM1-SM5, focus never lost.
- FR-16, FR-17: `file://` fallback message F1; no announced E1 after a double activation of a successful add.
- NFR-10, NFR-11: no build, no runtime deps, exactly one pinned dev dependency, every FR testable offline.

## 2. Technology Choices
| Concern | Options considered | Decision | Rationale (FR/NFR ids) |
|---------|--------------------|----------|------------------------|
| Language / modules | (a) Plain JS ES modules; (b) TypeScript + bundler; (c) framework (React/Vue) | (a) Plain ES modules, JSDoc comments for contracts | NFR-10 forbids build step and runtime deps; (b) and (c) need a build or runtime. App is small. |
| Rendering | (a) Direct DOM creation with `textContent`; (b) `innerHTML` templates; (c) virtual-DOM library | (a) | NFR-1 bans HTML injection of user text; (b) rejected for that reason; (c) breaks NFR-10. |
| List update strategy (NFR-5) | (a) Full re-render into a `DocumentFragment`, one `replaceChildren`, one delegated listener, then restore focus (section 10); (b) keyed DOM diffing; (c) windowing | (a) | 1,000 rows is about 5-6k nodes, well under 100 ms in modern engines. (b) and (c) add complexity not justified by the stated load. Fallback if measured over budget: (b). |
| Storage | (a) One localStorage key holding a JSON document `{version, tasks[]}`; (b) one key per task; (c) IndexedDB | (a) | NFR-4 requires one versioned key; FR-6 order is the array order; (c) is async and outside "persistence only via localStorage". |
| Storage access | (a) Inject a `Storage`-like object into `taskStore`; (b) call `localStorage` directly | (a) Dependency injection (Adapter seam) | Problem solved: tests need fake storages that throw (quota, unavailable, SecurityError) for FR-13/FR-14/NFR-3. |
| State ownership | (a) One controller owns state and mutates only after persistence succeeds; (b) state in the DOM; (c) event bus / observer | (a) | FR-8/12/13 require atomic "write first, then commit" (A7). (c) not needed: one view, one direct call. |
| Failure modes | (a) Explicit three-state mode (`normal`, `unreadable`, `memory`); (b) a pair of booleans | (a) State machine | Three interacting cases with different write rules; booleans would hide invalid combinations. The controller mode mirrors the store results (DR-5); the store alone decides when backup is still needed. |
| Id generation | (a) `createIdGenerator` in `src/domain/ids.js`: `crypto.randomUUID()` when present, else time + counter + random; (b) incrementing counter only | (a), crypto/now/random injected | FR-4 unique ids across reloads; fallback is needed in insecure contexts (plain `http://` on a LAN address) and old browsers (NFR-9). Module is unit-tested (DR-14). All ids match `^[A-Za-z0-9_-]{1,64}$` (DR-4). |
| View testing | (a) Hand-written fake DOM; (b) `jsdom` as the only dev dependency; (c) real browser only | (b) for view, focus and event tests, plus a documented manual browser checklist (section 9) | Human decision on DR-8/DR-10. Focus and event behaviour (DR-1, DR-19) cannot be proved with a hand-written fake. NFR-10 (v3/v4) allows exactly one pinned dev dependency. (a) rejected: maintenance cost and divergence from real DOM. (c) alone is not automatable offline (NFR-11). |
| Browser-only NFRs (NFR-5/6/7/9, FR-9) | (a) Automated axe plus browser driver (more dev deps); (b) documented manual checklist with procedure and pass criteria | (b) | Human decision on DR-8: `jsdom` stays the only dev dependency. axe, perf, forced-colors, real double click and 8-browser smoke are manual (section 9). |
| Serving | (a) Document any static server; (b) `scripts/serve.js` (Node `http`, `path`, `fs`), `npm start`; (c) open `file://` | (b), plus a visible fallback message on `file://` | Human decision on DR-9; FR-16. Stdlib only, so NFR-10 holds. (c) fails because browsers block module scripts on `file://`; the static fallback paragraph (F1) in `index.html` is shown when `main.js` never runs. |
| Double activation of Add (FR-17) | (a) Ignore an empty submit (empty after trimming, as FR-3) for 500 ms after a successful add, using an injected clock; emptiness comes from `validateTitle` in `title.js`, so trim logic has one owner; (b) ignore only in the same event-loop turn (v2 design); (c) accept E1 | (a) | Human decision on DR-23. Real double clicks are separate event-loop tasks tens of ms apart, so (b) never fires in a browser and passes jsdom only because both events are dispatched synchronously. (a) is testable with a fake clock and needs no timer. (c) announces an error after a success (FR-3, NFR-8). |
| Status ids | (a) `SM1`-`SM5` (as in requirements); (b) `S1`-`S5`; (c) `ST-n` | (a) | FR-15 uses SM1-SM5; `S1`-`S6` are story items (DR-26). |

## 3. Component Diagram
Dependencies point inward: `main` -> `view` / `controller` -> `domain` / `store`. Domain has no browser API. The `store` receives a Storage-like object; the `view` receives a document, a `defer` function and a clock `now`. `tasks.js` receives an already validated title and imports nothing (DR-29).

```mermaid
flowchart LR
  subgraph Browser edge
    HTML[index.html + styles.css]
    MAIN[src/main.js<br/>composition root]
    SERVE[scripts/serve.js<br/>npm start, dev server]
    PERF[tests/manual/perf.html + perf.js<br/>dev only]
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
    IDS[src/domain/ids.js]
    MSG[src/messages.js]
  end
  subgraph Persistence
    STORE[src/storage/taskStore.js]
  end
  LS[(localStorage<br/>injected)]
  SERVE -. serves .-> HTML
  SERVE -. serves .-> PERF
  HTML --> MAIN
  PERF --> VIEW
  PERF --> CTRL
  MAIN --> VIEW
  MAIN --> CTRL
  MAIN --> STORE
  MAIN --> IDS
  VIEW --> CTRL
  VIEW --> TITLE
  CTRL --> TASKS
  CTRL --> TITLE
  CTRL --> STORE
  CTRL --> MSG
  TITLE --> MSG
  STORE --> TITLE
  STORE --> IDS
  STORE -. injected .-> LS
```

## 4. Components & Responsibilities
| Component (module) | Responsibility | Inputs | Outputs | Covers (FR/NFR) |
|--------------------|----------------|--------|---------|-----------------|
| `src/messages.js` | Single owner of user-visible texts: errors E1, E3, E4, E5, the E2 text template `tooLongMessage(max)`, status texts SM1-SM5 and fallback text F1 (below). Text constants and one template, no other logic. Contains no numeric limit (DR-29). | none | Frozen constants | FR-3, FR-13, FR-14, FR-15, FR-16, NFR-6, NFR-8 |
| `src/domain/title.js` | Single owner of `MAX_TITLE_LENGTH` (255) (DR-29). `validateTitle(raw)`: trim (`String.prototype.trim`), count code points via `Array.from`, return `{ok, title}` or `{ok:false, error, reason}` where `reason` is `'empty'` (empty after trim, E1) or `'tooLong'` (E2); the view reuses `reason === 'empty'` for FR-17 so trim logic is not duplicated; the E2 text is `tooLongMessage(MAX_TITLE_LENGTH)`. `isValidStoredTitle(raw)`: non-empty after trim, at most 255 code points of the raw value; used by the store on load (DR-13). No `maxlength` attribute is used in the UI. | raw string | result object / boolean | FR-2, FR-3, FR-10, NFR-12 |
| `src/domain/ids.js` | `createIdGenerator({crypto, now, random})` returns `newId()`. `isValidId(id)` tests `^[A-Za-z0-9_-]{1,64}$`. Fallback id = time + session counter + random, all base-36, so ids are unique within a session. | injected globals | `newId`, `isValidId` | FR-4, NFR-9, NFR-12 |
| `src/domain/tasks.js` | Pure functions `addTask`, `toggleTask`, `editTitle`, `deleteTask`. They receive an already validated, trimmed title (from `validateTitle`) and apply it; no imports. Return a new array; never mutate input. Order is array order; new tasks append. | tasks array, args, `newId` | new tasks array | FR-2, FR-4, FR-5, FR-8, FR-10, FR-11, FR-12 |
| `src/storage/taskStore.js` | `createTaskStore({storage})`; key names are exported constants `TASKS_KEY` and `BACKUP_KEY` (DR-22). `load()`, `save(tasks)`. Owns the "unreadable, backup still needed" fact. Schema-checks on load and rebuilds each entry as `{id, title, completed}` from explicit fields (DR-4). In unreadable mode `save` re-reads the current raw value with `getItem`: a string is written to the backup key, then the main key is written; `null` (key removed meanwhile) means nothing to back up, so the backup is skipped and the main key is written; a throw from `getItem` returns `{ok:false}` with nothing written (DR-28). After a successful main write the store leaves unreadable mode (DR-5). Catches every storage exception; never throws. | Storage-like or `null`, tasks | load result, save result | FR-6, FR-7, FR-13, FR-14, NFR-3, NFR-4, NFR-12 |
| `src/controller/todoController.js` | `createTodoController({store, newId})`: owns state and mode (mode mirrors store results, it is not a second source of truth). Runs validate, domain op, then `store.save`; commits only on success. Actions: `add`, `toggle`, `startEdit`, `updateDraft`, `saveEdit`, `cancelEdit`, `remove`; each returns `{ok, snapshot}`. One row edits at a time: `startEdit` on another row discards the first draft; `remove` of the edited row clears `edit`; toggle or remove of other rows keeps the draft. `saveEdit` with an unchanged title closes edit without calling `save` (DR-17). Sets `announcement` (SM1-SM5) after each successful action only, never after a rejected, failed or cancelled one. | action calls | state snapshot (copy) | FR-1 to FR-5, FR-8 to FR-15, NFR-3, NFR-6 |
| `src/ui/view.js` | `createView({document, root, controller, defer, now})`: builds DOM with `createElement` and `textContent`, renders a snapshot, delegates events, restores focus after every render, writes error and status regions. Clears the add input only when `add` returned `ok` (DR-3). Owns `SUPPRESS_EMPTY_SUBMIT_MS = 500` and `lastAddAt` (set from `now()` after each successful add). An add submit whose input value is empty after trimming (`validateTitle(value).reason === 'empty'`, imported from `title.js`; the view has no trim code of its own) is ignored (no controller call, no E1, no announcement) when `lastAddAt` is set and `now() - lastAddAt < 500`; at 500 ms or later it goes to the controller and E1 shows (FR-17, DR-23). A failed or rejected add does not set `lastAddAt`. `defer` (default `setTimeout(fn, 0)`) is used only to re-set the status region. | state snapshot, DOM events | DOM, controller calls | FR-1, FR-3, FR-5, FR-7, FR-9, FR-10, FR-15, FR-17, NFR-1, NFR-5 to NFR-8 |
| `src/main.js` | Composition root: obtains `localStorage` in `try/catch` (null if access throws), builds id generator, store, controller, view (passes `now = () => performance.now()` and `defer`); hides the F1 fallback paragraph; first render. Only file that touches globals. | `window` globals | running app | FR-6, FR-13, FR-16, FR-17, NFR-2, NFR-10 |
| `index.html`, `styles.css` | Static markup (form, label, regions incl. polite `#status`, F1 fallback paragraph visible without JavaScript), a `Content-Security-Policy` meta as the first child of `<head>`: `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'` (DR-11). No `style` attributes (CSS classes only). Visible focus, contrast, forced-colors rules. | none | page | FR-15, FR-16, NFR-2, NFR-6, NFR-7, NFR-9 |
| `scripts/serve.js` | Dev-only static server, stdlib only. `npm start` runs it on `127.0.0.1`, port 8080 (optional `PORT` env var). GET/HEAD only (405 otherwise). `resolveRequestPath(urlPath)` is exported for tests and returns `{ok:true, file}` or `{ok:false, status}`. Rules (DR-24, DR-25): decode with `decodeURIComponent` in `try/catch`, malformed percent-encoding returns 400; reject (404) any decoded path containing a backslash, a NUL byte, a colon (drive letter), a `..` segment, or a leading drive or absolute form; `/` maps to `index.html`; allow-list, compared case-sensitively after normalisation: `index.html`, `styles.css`, anything under `src/`, anything under `tests/manual/` (read-only, so `perf.html` is reachable); final `path.resolve` result must stay inside the project root. Content types from a fixed map: `.html` `text/html; charset=utf-8`, `.css` `text/css; charset=utf-8`, `.js` `text/javascript; charset=utf-8` (required for module scripts); any other extension is not served. Every response carries `X-Content-Type-Options: nosniff`. No directory listing. Error responses carry no paths. | HTTP requests | static files | FR-16, NFR-10, NFR-2 (security rule on path traversal) |
| `tests/manual/perf.html`, `tests/manual/perf.js` | Dev-only NFR-5 measurement page. `perf.html` has no inline script and loads `perf.js` as a module; `perf.js` imports `../../src/ui/view.js` and `../../src/controller/todoController.js` by relative path, renders 1,000 tasks five times with `performance.now()` and prints the median. Served by `npm start` through the `tests/manual/` allow-list entry. Not part of the app and not linked from `index.html`. | none | median render time | NFR-5 |

### Messages
E1-E5 keep their texts and ids from requirements. Status texts SM1-SM5 and F1 are defined in requirements v3 section 3 (FR-15, FR-16). The ids `S1`-`S5` used in architecture v2 are replaced by `SM1`-`SM5` (DR-26).

| ID | Text | When announced |
|----|------|----------------|
| SM1 | `Task added` | after a successful add |
| SM2 | `Task updated` | after a successful edit save (title changed) |
| SM3 | `Task marked completed` | after a toggle to completed |
| SM4 | `Task marked pending` | after a toggle to pending |
| SM5 | `Task deleted` | after a successful delete |
| F1 | `This app must be opened through a web server. Run npm start.` | static paragraph, visible until `main.js` hides it |

Status texts go to a visually hidden `role="status"` (`aria-live="polite"`) region `#status`, present in the page at load. The view clears the region and sets the new text after `defer`, so two identical consecutive messages are both announced. Status texts never contain the task title.

### Contracts
- `store.load()` returns one of: `{status:'empty'}`, `{status:'ok', tasks}`, `{status:'unreadable'}`, `{status:'unavailable'}`.
- `store.save(tasks)` returns `{ok:true}` or `{ok:false}`. In unreadable mode it re-reads the current raw value; string: back up then write main; `null`: skip backup, write main; `getItem` throws: `{ok:false}`, nothing written. On a successful main write the store is no longer unreadable. The controller sets `mode` to `normal` when a save made from `unreadable` returns `{ok:true}`.
- Controller snapshot: `{tasks, mode, storageMessage, addError, listError, edit, announcement}`. `edit` is `null` or `{id, draft, error}`. `announcement` is `null` or `{seq, text}`.
- Controller actions return `{ok, snapshot}`. The view re-renders from the snapshot. `updateDraft(text)` is called on the edit input's `input` event so the draft survives re-renders (DR-2).
- View clock: `now()` returns a number of milliseconds from a monotonic source; tests pass a fake that they advance by hand.

### Controller mode (state machine)
```mermaid
stateDiagram-v2
  [*] --> normal: load empty or ok
  [*] --> unreadable: load unreadable (E4 shown, list empty)
  [*] --> memory: load unavailable (E5 shown, list empty)
  unreadable --> normal: save returns ok (E4 cleared)
  unreadable --> unreadable: backup or write fails, or getItem throws (E3 shown, E4 stays)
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
  alt validateTitle(input) reason is empty (empty after trim) and now() - lastAddAt is under 500 ms
    V-->>U: ignored, no controller call, no E1, no announcement
  else
    V->>C: add(rawTitle)
    C->>D: validateTitle(rawTitle)
    alt invalid (E1 or E2)
      D-->>C: error
      C-->>V: ok false, snapshot with addError, tasks unchanged
      V-->>U: inline error, typed text kept, lastAddAt unchanged
    else valid
      C->>D: addTask(tasks, title, newId)
      D-->>C: nextTasks (new array)
      alt mode is memory
        C-->>V: ok true, commit nextTasks (E5 stays), SM1
      else
        C->>S: save(nextTasks)
        alt unreadable mode
          S->>L: getItem(TASKS_KEY)
          alt getItem throws
            S-->>C: ok false (nothing written)
          else returns a string
            S->>L: setItem(BACKUP_KEY, current raw)
          else returns null
            Note over S: nothing to back up, skip backup
          end
        end
        S->>L: setItem(TASKS_KEY, json)
        alt write or backup throws
          S-->>C: ok false
          C-->>V: ok false, snapshot unchanged + E3
          V-->>U: E3 shown, typed text kept, retry possible
        else success
          S-->>C: ok true
          C-->>V: ok true, commit nextTasks, clear E3, SM1
          V-->>U: list re-rendered, input cleared, focus stays in input, "Task added" announced
          Note over V: lastAddAt = now()
        end
      end
    end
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
  else invalid JSON, wrong shape, bad version, bad entry, bad id, bad title
    S-->>C: unreadable (store remembers backup is needed, nothing written)
    C->>V: empty list, E4, mode unreadable
  else valid
    S-->>C: ok tasks (entries rebuilt from explicit fields)
    C->>V: tasks in stored order
  end
```

### Failure flows
| Failure | Detection | User message | State after | Recovery |
|---------|-----------|--------------|-------------|----------|
| Empty/whitespace title | `validateTitle` | E1 next to the input (add or edit field) | No change; typed text kept | Enter a valid title; error removed on next success |
| Title over 255 code points | `validateTitle` | E2 | Same as above | Shorten the title |
| Empty or whitespace-only submit within 500 ms after a successful add (double activation) | View: `validateTitle(input).reason` is `'empty'` (empty after trim) and `now() - lastAddAt < 500` | none, no announcement | One task exists; nothing sent to controller | None needed; an empty or whitespace-only submit at 500 ms or later shows E1 (FR-17, FR-3) |
| Write fails (quota, etc.) on add/edit/toggle/delete | `save` returns `{ok:false}` | E3 (add area for add, per-row edit error for edit, `#list-status` for toggle/delete) | In-memory state not committed; checkbox reverts on re-render; typed text kept; stored value untouched; no SM announcement (FR-8, FR-12, FR-13, FR-15) | Retry; E3 cleared on next successful action |
| Storage unavailable at load | `storage` null or `getItem` throws | E5 next to the task input, persistent | Empty list, mode `memory`; all actions work in memory only; lost on reload (A10) | None in this browser |
| Unreadable stored data | Schema check fails | E4 | Empty list, stored value untouched, mode `unreadable` | Next successful save backs up the current raw value first; if backup fails, E3 is shown together with E4 and nothing is written |
| Unreadable mode, key removed before save (`getItem` returns `null`) | `save` | none extra | Backup skipped (nothing to preserve); main key written; store leaves unreadable mode | Normal (DR-28) |
| Unreadable mode, `getItem` throws at save | `save` | E3 with E4 | Nothing written; still unreadable | Retry (DR-28) |
| Partial data (some entries invalid) | Schema check is all-or-nothing | E4 | Whole value treated as unreadable (no partial load) | As above |
| Unchanged title on edit Save | Controller compares titles | none | Edit closes, no `save` call, no announcement | None needed |
| Missing data | App has no displayed fields that can be missing | `Not Found` rule not applicable | Not applicable | Not applicable |
| Opened from `file://` | `main.js` never runs, module blocked | Static paragraph F1 stays visible | No app; no data read or written | Run `npm start` |
| Malformed or unsafe request to dev server | `resolveRequestPath` | 400 (malformed percent-encoding) or 404 (unsafe or not allow-listed), no path in body | Nothing served | Fix the URL |

Message rules: E3 and E4 can show together (E4 is persistent in `#storage-status`; E3 is local to the action). E3 clears on the next successful action. E4 clears only when a save from unreadable mode succeeds. E5 never clears.

## 6. Data Model / File Formats (resolves OI-1)
- Main key: `todoApp.tasks` (exported constant `TASKS_KEY`)
- Backup key: `todoApp.tasks.backup` (exported constant `BACKUP_KEY`; holds the raw unreadable string exactly as found at save time)
- The key name carries no version; the `version` field inside the value detects format change (NFR-4).

```json
{
  "version": 1,
  "tasks": [
    { "id": "string matching ^[A-Za-z0-9_-]{1,64}$, unique", "title": "string, 1-255 code points, not only whitespace", "completed": false }
  ]
}
```
- Creation order = array order (no timestamp field; FR-5). Edit and toggle replace the entry in place.
- Load validation (NFR-12, FR-14): value parses as JSON; is an object; `version === 1`; `tasks` is an array; each entry is an object with an id passing `isValidId`, a `title` passing `isValidStoredTitle`, and boolean `completed`; ids are unique (compare with a `Set`, not object keys, so `__proto__` is just a string). Any failure means `unreadable`. The store builds each entry as `{id, title, completed}` from explicit fields; extra properties are dropped, the parsed object is never reused.
- Ids are never shown (A5) and never used in selector strings (section 10).
- Backup semantics: one backup slot. A later unreadable value overwrites the earlier backup (accepted risk R4).

## 7. Error Handling Strategy
- Every `localStorage` call (`getItem`, `setItem`) sits inside `try/catch` in `taskStore`; nothing else catches storage errors. `store` never throws and never logs raw data.
- Atomic commit: the controller computes `nextTasks`, calls `save`, and replaces its state only on `{ok:true}` (A7, FR-8/12/13). `setItem` either fully writes or throws, so the prior stored value is kept (NFR-3).
- Block-until-recovered: in unreadable mode the backup write (of the freshly re-read current value) must succeed before the main write. Failure, or a throwing re-read, returns `{ok:false}` and writes nothing (FR-14). A `null` re-read means the value is gone, so there is nothing to lose and the main write goes ahead (DR-28). Consequence with full storage: the user may be unable to add tasks until space is freed (accepted risk R8).
- Messages are constants from `src/messages.js`; no stack traces, paths or storage contents reach the UI. The dev server returns bare status codes without paths.
- Error placement (NFR-8): `#add-error` (validation and E3 for add), `#storage-status` (E4/E5, persistent, next to the input), `#list-status` (E3 for toggle/delete, placed directly below the list; recorded deviation from "next to the input concerned"), and a per-row edit error. Each is a `role="alert"` element and is referenced by `aria-describedby` from its input where one exists. Status texts use the separate polite `#status` region.
- Double activation (FR-1 edge, FR-17): the first activation clears the input synchronously, creates one task and records `lastAddAt`. An empty submit (empty after trimming, decided by `validateTitle(...).reason === 'empty'`, not by a second trim in the view) with `now() - lastAddAt < 500` is ignored by the view with no E1 and no announcement. At 500 ms or later an empty or whitespace-only submit shows E1 as normal. Typing does not shorten the window; a non-empty submit inside the window is a normal add.

## 8. Security Considerations
- NFR-1: `view.js` uses only `createElement`, `textContent`, `setAttribute`, `append`/`replaceChildren`. No `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval`, `new Function`. A test greps `src/` for these tokens; another renders `<img src=x onerror=alert(1)>` and asserts it is a text node.
- NFR-2: no `fetch`, `XMLHttpRequest`, `WebSocket`, `sendBeacon`, dynamic `import(` or external URLs. The CSP meta (section 4) enforces it in the browser. `security.test.js` asserts the exact CSP string, that the meta is the first child of `<head>`, that `index.html` has no `http://`, `https://` or `//` URLs and no `style=` attribute, and that `src/` has none of the banned tokens. No secrets exist. No `.env.example` is created because the app has no environment variables the app reads; `scripts/serve.js` reads only an optional `PORT`, documented in README.
- NFR-12: titles are validated by `validateTitle` before use; stored data is schema-checked on load (title, id charset, uniqueness). Rows are found by iterating children and comparing `dataset.id` or via a `Map`, never by a selector built from an id (DR-4).
- Static server (DR-24, DR-25): binds to `127.0.0.1`, GET/HEAD only, malformed percent-encoding returns 400, traversal and Windows path forms (`..`, backslash, `%5c`, NUL, drive letters) are rejected, case-sensitive allow-list (`index.html`, `styles.css`, `src/`, `tests/manual/`), fixed MIME map, `X-Content-Type-Options: nosniff`, no directory listing. No shell commands are built from input. The `tests/manual/` entry exposes only the dev measurement page and script, read-only, on the loopback interface.
- Dependencies: zero runtime. One dev dependency: `jsdom`, exact pinned version (no `^`/`~`) in `package.json`, lockfile committed. The exact version number is chosen and recorded at implementation; this document does not state one. Reason: DOM, focus and event tests (DR-1, DR-19) that a hand-written fake cannot prove. `npm audit` runs during review and verification. Scripts: `test` (`node --test`) and `start` (`node scripts/serve.js`). `package.json` has `"type":"module"` and `"engines": {"node": ">=20"}` (DR-30).
- Least privilege: the app touches only `localStorage` keys `todoApp.tasks` and `todoApp.tasks.backup`.

## 9. Testing Strategy
Runner: `node --test`, no network, no browser (NFR-11). Minimum Node version is 20 (`engines`); the implementation stage confirms it against the engine range of the chosen `jsdom` version and raises the minimum if `jsdom` needs more (DR-30). Fakes: `createFakeStorage({failOn})` (honours the same contract as `Storage`, throws like a real quota error) and a fake clock `createFakeClock()` with `now()` and `advance(ms)`. View tests use `jsdom` via `tests/helpers/dom.js`. jsdom does not enforce CSP and does no layout, so CSP is tested by string assertions and performance by the manual page.

| Level | What | Requirements |
|-------|------|--------------|
| Unit: `title.js` | `reason` is `'empty'` for `''` and whitespace-only, `'tooLong'` for 256 code points; 0, 1, 254, 255, 256 code points; whitespace-only; 255/256 emoji (surrogate pairs); `<script>` text accepted; combining characters; U+200B-only title accepted (documented `trim` semantics); `isValidStoredTitle` rejects whitespace-only and over-255; E2 text equals the exact requirements string and contains `String(MAX_TITLE_LENGTH)` (single owner of 255, DR-29) | FR-2, FR-3, FR-10, NFR-12 |
| Unit: `ids.js` | `randomUUID` path and fallback path (both match the id charset); 1,000 fallback ids in one millisecond are unique; `isValidId` rejects `"`, `]`, spaces, empty, 65 chars | FR-4, NFR-9, NFR-12 |
| Unit: `tasks.js` | add appends in order, duplicates get distinct ids, toggle twice, edit keeps position and completed, delete one of two identical titles, input not mutated | FR-2, FR-4, FR-5, FR-8, FR-10, FR-11, FR-12 |
| Integration: `taskStore` + fake storage | empty, ok round trip incl. Unicode and combining characters, invalid JSON, wrong version, entry with missing id or non-string title, whitespace-only stored title, duplicate ids, ids containing `"`, `]`, `__proto__`, extra properties dropped, unavailable (null and throwing), quota error leaves stored value identical, backup written before overwrite, storage changed between load and save (backup holds the current value), unreadable-mode save when `getItem` returns `null` at save time (backup skipped, main written, leaves unreadable mode), unreadable-mode save when `getItem` throws at save time (`{ok:false}`, nothing written), store leaves unreadable mode after a successful write, backup failure blocks write, single key with `version` | FR-6, FR-7, FR-13, FR-14, NFR-3, NFR-4, NFR-12 |
| Integration: controller + store + fakes | each action success and write-failure revert with E3; E4 mode flow; E3 and E4 shown together; E5 in-memory session including toggle, edit and delete; retry after failed add succeeds; unchanged-title edit with failing storage closes without E3; one edit at a time; second `startEdit` discards first draft; remove of edited row clears `edit`; toggle or remove of another row keeps the draft; SM1-SM5 set after success and not after E1/E2, E3 or cancel | FR-1 to FR-5, FR-8 to FR-15, NFR-3, NFR-6 |
| View with jsdom | text-only rendering; completed shows checked + strike class + "Completed" text, pending "Pending"; errors are `role="alert"` and described-by linked; native controls; Enter in edit input saves, Escape cancels, Enter on Save/Cancel button does not double-save, Enter with `isComposing` does not save; no `maxlength` on title inputs; failed add keeps typed text and retry works; focus returns to the same control after toggle, failed toggle and any re-render (falls back to add input if the row is gone); focus after Save/Cancel on that row's Edit button, after Delete on the add input; `#status` has `aria-live="polite"` at load, receives SM1-SM5 and re-announces identical texts; `main.js` hides the F1 paragraph and `index.html` contains F1 text statically | FR-1, FR-3, FR-9, FR-10, FR-15, FR-16, NFR-1, NFR-6, NFR-7, NFR-8 |
| View + fake clock (FR-17, DR-23) | After a successful add at t=0: empty submit at +50 ms creates no task, no E1, no announcement, no controller call; at +499 ms same; at +500 ms E1 shows; a whitespace-only submit (for example three spaces) at +499 ms is suppressed the same way and at +500 ms shows E1; at +1,000 ms E1 shows; a non-empty submit at +50 ms is a normal add and restarts the window; a failed add (E3) or rejected add (E1/E2) does not start a window; Enter plus click dispatched synchronously after a successful add create one task and no E1; first-ever empty submit (no prior add) shows E1 | FR-1, FR-3, FR-17, NFR-8 |
| Security tests | banned APIs, network calls, dynamic `import(`, CSP string and position, no external URLs or `style=` in `index.html` | NFR-1, NFR-2 |
| Server test (`serve.test.js`) | `resolveRequestPath` rejects `..`, `../`, `..\`, encoded `%2e%2e`, `%5c` and `%5C`, `%00`, drive letters (`C:`, `C%3A`), absolute paths, mixed-case (`SRC/main.js`, `/Index.html`), files outside the allow-list (`package.json`, `scripts/serve.js`, `.git/config`, `tests/title.test.js`), extensions outside the MIME map; returns status 400 for malformed percent-encoding (`%zz`, `%E0%A4%A`); accepts `/`, `index.html`, `styles.css`, `src/main.js`, `tests/manual/perf.html`, `tests/manual/perf.js`; MIME type for `.js` is `text/javascript; charset=utf-8`; responses carry `X-Content-Type-Options: nosniff`; non-GET/HEAD returns 405 | FR-16, NFR-10, security rule |

### Manual browser checklist (NFR-5, NFR-6, NFR-7, NFR-9, FR-9, FR-17)
Documented in `tests/manual/checklist.md`; run through `npm start`; results recorded by the verification stage with browser, version and date. Each item passes only if its criterion is met.

| Req | Procedure | Pass criterion |
|-----|-----------|----------------|
| NFR-5 | Start `npm start`, open `http://127.0.0.1:8080/tests/manual/perf.html` in the latest Chrome and one other engine. Click Run. The page renders 1,000 tasks five times with `performance.now()` and reports the median. | Median under 100 ms in each browser. If not, apply the keyed-diff fallback and re-run. |
| NFR-6 | Run the axe browser extension (no project dependency) on four states: empty list, list with tasks, a row in edit mode, an error visible. Check text contrast 4.5:1 and focus/UI contrast 3:1. Run a screen reader (NVDA with Firefox or Narrator with Edge): add, toggle, edit, delete, trigger E1, read the live regions. | Zero axe violations in all four states; every control has an accessible name; errors and SM1-SM5 are announced once each; completion state is announced. |
| NFR-7 | Use the keyboard only (no pointer) for FR-1 to FR-12. | Every function is reachable and operable; focus is always visible; tab order matches visual order; no focus trap; focus lands where section 10 says after each action. |
| FR-17 (real double click) | Type a valid title. With a real mouse, double-click Add Task. Repeat with a screen reader running. Then wait one second and click Add Task with the empty input. | Exactly one task is created; no E1 is shown or announced after the double click; SM1 is announced once; the empty click after one second shows E1. |
| FR-9 / NFR-9 | Emulate `forced-colors: active` (browser devtools or Windows contrast theme). Run `tests/manual/checklist.md` steps for FR-1 to FR-17 in each of the eight browser versions listed in NFR-9 of `docs/requirements.md`. | Completed and pending are distinguishable without colour; focus ring visible; every smoke step passes in all eight browsers. This closes OI-2. |

## 10. Project Structure
```
index.html
styles.css
package.json                 # "type":"module"; "engines": node >=20; scripts: test, start; devDependencies: jsdom (exact version chosen at implementation); no dependencies
package-lock.json            # committed, pins the dev dependency tree
README.md                    # owner: docs-sync
.gitignore                   # owner: docs-sync (node_modules, .env, local files)
CHANGELOG.md                 # owner: pr-creator
src/
  main.js                    # composition root
  messages.js                # E1-E5, SM1-SM5, F1 texts, tooLongMessage(max)
  domain/
    title.js
    ids.js
    tasks.js
  storage/
    taskStore.js
  controller/
    todoController.js
  ui/
    view.js
scripts/
  serve.js                   # dev static server, npm start
tests/
  helpers/
    fakeStorage.js
    fakeClock.js             # now(), advance(ms)
    dom.js                   # jsdom setup
  title.test.js
  ids.test.js
  tasks.test.js
  taskStore.test.js
  todoController.test.js
  view.test.js
  security.test.js           # banned-API, CSP and network grep
  serve.test.js
  manual/
    perf.html                # NFR-5 measurement page (no inline script)
    perf.js                  # NFR-5 measurement logic, module with relative imports from ../../src/
    checklist.md             # NFR-5/6/7/9, FR-9, FR-17 procedure and pass criteria
docs/
  requirements.md
  architecture.md
  design-review.md
  traceability.md            # owner: docs-sync; the single maintained requirement matrix
  pr-description.md          # owner: pr-creator
```
No `.env.example` is created: the app reads no environment variables (`PORT` for the dev server is optional and documented in README).

### UI and accessibility approach (NFR-5, NFR-6, NFR-7, NFR-8, FR-9, FR-15, FR-16)
- Markup: a `<form>` with a visible `<label>` for the title input and a submit `<button>`; Enter submits natively. No `maxlength` on any title input (the browser counts UTF-16 units; validation is only in `validateTitle`). List is `<ul>`; each `<li>` has a native `<input type="checkbox">`, the title in a `<span>` (strikethrough via `text-decoration: line-through` when completed), a visually hidden text "Completed" or "Pending", and native `<button>` elements for Edit and Delete. Accessible names include the task title (for example "Delete: Buy milk") through `aria-label`. A static paragraph with text F1 is in the page and hidden by `main.js` at start.
- Forced colours: state is also given by checkbox checked state and visible/hidden status text, not colour. Focus uses `outline` (kept in forced-colors mode), 3:1 or better; text contrast 4.5:1 or better.
- Edit mode: the row swaps to a text input with Save and Cancel buttons. Focus moves to the edit input on start, and back to that row's Edit button after Save or Cancel. After Delete, focus moves to the add input. After Add, focus stays in the add input.
- Focus restoration (DR-1): before each render the view records the focused control as `{taskId, role}` where role is `checkbox`, `edit`, `delete`, `editInput`, `save`, `cancel` or `addInput`. After `replaceChildren` it finds the row by iterating the list children and comparing `dataset.id` (no selector built from ids), then focuses the control with that role; if the row or control is gone it focuses the add input. The same pass restores the edit input caret and draft from `snapshot.edit.draft`.
- Keyboard events: one delegated `keydown` handler on the `<ul>`. Enter acts only when `event.target` is the edit text input and `!event.isComposing`; buttons are left to their native click. Escape on the edit input cancels edit.
- Performance: one delegated `click`/`change`/`keydown`/`input` listener on the `<ul>`; rows built into a `DocumentFragment`; a single `replaceChildren`. No per-row listeners.
- ARIA is limited to `aria-label`, `aria-describedby`, `aria-invalid` on a rejected input, `role="alert"` and the polite `role="status"` region.

## 11. Risks & Open Questions
| # | Risk / question | Impact | Mitigation |
|---|-----------------|--------|------------|
| R1 | Double activation: an empty (after trim) submit within 500 ms after a successful add is ignored (FR-17, DR-23, human decision). A user who deliberately submits an empty input within 500 ms of adding gets no E1 feedback. 500 ms is a fixed constant in `view.js`; slower double clicks are not covered. | Rare, harmless: no data change, and E1 shows on any later empty submit. | Accepted. Fake-clock tests and the manual real double-click step cover it. |
| R2 | Full re-render may exceed 100 ms on slow devices. | NFR-5 | Manual `tests/manual/perf.html` (served by `npm start`, DR-24); fall back to keyed diffing. |
| R3 | Module scripts do not load from `file://`. | Usability | `npm start` and the visible F1 fallback paragraph (FR-16, DR-9). |
| R4 | One backup slot: a later unreadable value replaces an earlier backup, so the earlier unreadable data is lost. | Loss of older backup | Accepted for this scope. |
| R5 | `crypto.randomUUID` missing in old browsers and insecure contexts (plain `http://` on a LAN address). | FR-4 | `ids.js` fallback, unit-tested; ids unique within a session by counter. |
| R6 | Full re-render drops focus or edit text. | NFR-7 | Focus restoration rule and `updateDraft` (section 10, DR-1, DR-2); jsdom tests. |
| R7 | Two tabs: last writer wins and tasks may be dropped silently; no sync. | Stale or lost data across tabs | Accepted. Single-user scope. |
| R8 | Full storage in unreadable mode: backup plus main write fails, E3 shown until space is freed; user cannot add tasks meanwhile. | FR-14 usability | Accepted; data is never lost. |
| R9 | `jsdom` is a dev dependency; supply-chain exposure and Node version coupling. The minimum Node version (20) is a design choice that may need to rise to match the chosen `jsdom` version. | NFR-10 intent | Exact pin chosen at implementation, lockfile, `npm audit` in review and verification, no runtime use; dev-only; `engines` kept in step with `jsdom` (DR-30). |
| R10 | NFR-5/6/7/9, FR-9 and the real-double-click step rely on a manual checklist, so they are not regression-protected. | Quality drift | Checklist with pass criteria; verification stage records results. |
| R11 | The dev server allow-list now includes `tests/manual/`. | Small extra exposure on loopback | Read-only, fixed MIME map, only `.html`/`.css`/`.js` served; tested in `serve.test.js`. |
| OI-1 | Key names, backup key, JSON schema | Resolved in section 6 | Closed. |
| OI-2 | NFR-9 test method | Resolved in section 9 (manual checklist) | Closed. |
| OI-3 | Status texts, the F1 fallback text and the empty-submit behaviour had no requirement wording. | Resolved: FR-15 (SM1-SM5), FR-16 (F1) and FR-17 exist in `docs/requirements.md` v3, with FR-17 refined in v4 (DR-23, DR-27). Product-owner confirmation of the proposed wording stays with requirements OI-3, not this document. | Closed here. |
| OI-4 | NFR-10 wording on the dev dependency. | Resolved: NFR-10 in requirements v3 allows exactly one pinned dev dependency, `jsdom` (DR-27). | Closed. |

No blocking open questions.

## 12. Requirement Coverage
`docs/traceability.md` section 2 is the single maintained matrix. This table is the design-time source; docs-sync regenerates the traceability rows from it.

| Requirement | Component(s) |
|-------------|--------------|
| FR-1 | `view.js` (add form, 500 ms empty-submit suppression), `todoController.js`, `tasks.js` |
| FR-2 | `title.js`, `tasks.js`, `messages.js` |
| FR-3 | `title.js`, `todoController.js`, `view.js`, `messages.js` |
| FR-4 | `tasks.js`, `ids.js`, `main.js` (id source wiring), `todoController.js` |
| FR-5 | `tasks.js` (array order), `view.js` |
| FR-6 | `taskStore.js`, `todoController.js` |
| FR-7 | `taskStore.js`, `todoController.js`, `view.js` |
| FR-8 | `tasks.js`, `todoController.js`, `view.js` |
| FR-9 | `view.js`, `styles.css`, `tests/manual/checklist.md` |
| FR-10 | `title.js`, `tasks.js`, `todoController.js`, `view.js` |
| FR-11 | `tasks.js`, `todoController.js` |
| FR-12 | `tasks.js`, `todoController.js`, `view.js` |
| FR-13 | `taskStore.js`, `todoController.js` (modes), `main.js`, `messages.js` |
| FR-14 | `taskStore.js`, `todoController.js`, `messages.js` |
| FR-15 | `messages.js` (SM1-SM5), `todoController.js` (announcement after success only), `view.js` (`#status` re-announce), `index.html` (polite `#status` at load) |
| FR-16 | `index.html` (static F1 paragraph), `messages.js` (F1), `main.js` (hides F1), `scripts/serve.js`, `package.json` (`start` script) |
| FR-17 | `view.js` (`SUPPRESS_EMPTY_SUBMIT_MS`, `lastAddAt`, injected `now`), `title.js` (`reason: 'empty'`), `main.js` (clock wiring), `tests/helpers/fakeClock.js`, `tests/manual/checklist.md` |
| NFR-1 | `view.js`, `security.test.js` |
| NFR-2 | `index.html` (CSP), all modules (no network APIs), `scripts/serve.js` (local only), `security.test.js` |
| NFR-3 | `taskStore.js`, `todoController.js` (commit after save) |
| NFR-4 | `taskStore.js`, section 6 schema |
| NFR-5 | `view.js` (fragment, delegation), `tests/manual/perf.html`, `tests/manual/perf.js`, `scripts/serve.js` (serves `tests/manual/`), `tests/manual/checklist.md` |
| NFR-6 | `view.js`, `index.html`, `styles.css`, `messages.js` (SM1-SM5), `todoController.js` (announcement), `tests/manual/checklist.md` |
| NFR-7 | `view.js` (focus restoration, keyboard handling), `styles.css`, `tests/manual/checklist.md` |
| NFR-8 | `view.js`, `index.html` (alert and status regions), `todoController.js` (message placement) |
| NFR-9 | `index.html`, `main.js`, `ids.js` (standard APIs only, id fallback), `tests/manual/checklist.md` |
| NFR-10 | `package.json` (no dependencies, exactly one dev dependency `jsdom`, `engines`), `scripts/serve.js`, project structure, `main.js` |
| NFR-11 | `tests/` with injected fakes (storage, clock) and jsdom; all modules use dependency injection |
| NFR-12 | `title.js`, `ids.js`, `taskStore.js` (load schema check) |

## 13. Revision History
| Version | Date | Change | Trigger (review finding / human request) |
|---------|------|--------|------------------------------------------|
| 1 | 2026-12-11 | Initial architecture from requirements v2; resolves OI-1. | Stage 2 brief |
| 2 | 2026-12-11 | DR-1: focus restoration rule and tests (sections 4, 9, 10). DR-2: one edit at a time, `updateDraft`, rules for delete/toggle during edit. DR-3: actions return `{ok, snapshot}`, input cleared only on ok, diagram fixed. DR-4: id charset, `ids.js`, no selector from ids, explicit field copy. DR-5: store owns backup-needed state, backup re-reads current raw value, store leaves unreadable after write, controller mode mirrors. DR-6 (human): view ignores same-turn empty submit. DR-7 (human): `#status` polite region, status texts (named S1-S5 in this version, renamed SM1-SM5 in v3) in `messages.js`. DR-8, DR-10 (human): `jsdom` sole pinned dev dependency, fake DOM removed, manual checklist with procedure and pass criteria (section 9), OI-2 closed. DR-9 (human): `scripts/serve.js`, `npm start`, file:// fallback paragraph. DR-11: CSP adds `form-action`, `base-uri`, meta first, extra security assertions. DR-12: no `maxlength`, `trim` semantics, tests. DR-13: `isValidStoredTitle`. DR-14: `ids.js` extracted and tested, R5 reworded. DR-15: `tasks.js` added to FR-2/FR-10, receives validated title. DR-16: section 10 lists README, .gitignore, package.json, scripts, CHANGELOG, docs; section 12 declared design-time source for traceability; no `.env.example`. DR-17: unchanged edit skips save. DR-18: `#list-status` below list accepted as deviation; E3/E4 coexist, clearing rules stated. DR-19: Enter only on edit input and not composing. DR-20: R4, R7, R8 marked accepted with consequences. DR-21: test rows added. DR-22: key names are exported constants in `taskStore.js` and only `storage` is injected; `MAX_TITLE_LENGTH` moved to `title.js` so `messages.js` holds texts only. No finding declined. | Design review Round 1 (`docs/design-review.md`) and human decisions |
| 3 | 2026-12-11 | Based on requirements v4. DR-23 (human decision): same-turn guard replaced by suppression of an empty submit for 500 ms after a successful add (suppress when elapsed < 500), injected clock `now`, `SUPPRESS_EMPTY_SUBMIT_MS` and `lastAddAt` owned by `view.js`, no E1, no announcement; empty submit at 500 ms or later shows E1; sections 2, 4, 5 (sequence), 7, 9 (fake-clock row, `fakeClock.js`), 11 (R1) updated; real-double-click step added to `tests/manual/checklist.md` (section 9); implements FR-17. DR-24: `tests/manual/` added to the serve.js allow-list so `perf.html` runs under `npm start`; `tests/manual/perf.js` added to the component table, diagram and tree; R11 added. DR-25: serve.js MIME map (`.js` as `text/javascript`), 400 on malformed percent-encoding, rejection of backslash, `%5c`, NUL, drive letters and mixed-case paths, `X-Content-Type-Options: nosniff`, 405 for other methods; test list extended. DR-26: status ids renamed S1-S5 to SM1-SM5 throughout; F1 added to messages. DR-27: header now cites requirements v4; OI-3 and OI-4 closed citing requirements v3/v4; FR-15, FR-16, FR-17 mapped in section 12; NFR-10 text updated to exactly one pinned dev dependency; manual smoke range FR-1 to FR-17. DR-28: unreadable-mode save with `getItem` returning `null` skips backup and writes main; a throwing `getItem` returns `{ok:false}` with nothing written; state diagram, sequence, failure table and store tests updated. DR-29: edge `TASKS --> TITLE` removed (tasks.js imports nothing); `MAX_TITLE_LENGTH` single owner is `title.js`, E2 text built by `tooLongMessage(max)` in `messages.js` called with the constant, test asserts the exact E2 text. DR-30: `engines` node `>=20` stated; exact `jsdom` version not stated here, pinned at implementation; R9 updated. No finding declined. | Design review Round 2 (`docs/design-review.md`, DR-23 to DR-30), human decision on DR-23, requirements v3/v4 |
| 4 | 2026-12-11 | Consistency fix with requirements v4 FR-17/A13: "empty submit" means empty after trimming (as FR-3), not exactly `''`. `validateTitle` now also returns `reason` (`'empty'` or `'tooLong'`); `view.js` uses `reason === 'empty'` for the suppression check (no trim code in the view); edge `VIEW --> TITLE` added. Updated: section 2 (double activation row), section 4 (`title.js`, `view.js`), section 3 diagram, section 5 (sequence, failure table), section 7, section 9 (title unit row, whitespace-only submit at +499 ms suppressed and +500 ms E1), section 11 (R1), section 12 (FR-17). Nothing else changed. | Human request (consistency with requirements v4) |
