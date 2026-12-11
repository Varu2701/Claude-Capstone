# Traceability Matrix

Based on: docs/requirements.md (Version 2), docs/architecture.md (Version 1)   Version: 3   Status: Draft

Later stages extend the Plan task, Code and Test columns. Architecture component names come from docs/architecture.md section 12 (source paths are in section 10). A cell reads `Not Found` until the downstream artifact exists.

## 1. Story item to requirements
| Source item (user-story/_extracted.md) | Requirements |
|----------------------------------------|--------------|
| S1 Add new tasks with a title | FR-1, FR-2, FR-3, FR-4, FR-6 |
| S2 View all added tasks | FR-5, FR-6, FR-7 |
| S3 Mark tasks as completed | FR-8, FR-6 |
| S4 Edit existing tasks | FR-10, FR-11, FR-2, FR-6 |
| S5 Delete tasks | FR-12, FR-6 |
| S6 Distinguish completed and pending | FR-9, NFR-6 |
| Implied: storage failure, corrupt data | FR-13, FR-14, NFR-3, NFR-4 |
| Implied: quality attributes | NFR-1 to NFR-12 |
| Acceptance criteria / NFRs in story | Not Found (derived in requirements.md, assumption A1) |

## 1a. Error texts and assumptions (docs/requirements.md sections 3 and 6)
| ID | Meaning | Referenced by | Architecture component | Code / Test |
|----|---------|---------------|------------------------|-------------|
| E1 | Title required | FR-2, FR-10 | `messages.js` (text), `title.js` (raised); shown in `#add-error` and the per-row edit error | Not Found |
| E2 | Title over 255 characters | FR-2, FR-10 | `messages.js`, `title.js`; same placement as E1 | Not Found |
| E3 | Save failed | FR-8, FR-12, FR-13, FR-14 | `messages.js`, `todoController.js`; `#add-error`, per-row edit error, `#list-status` | Not Found |
| E4 | Stored data unreadable | FR-14 | `messages.js`, `taskStore.js` (unreadable), `todoController.js` (mode `unreadable`); `#storage-status` | Not Found |
| E5 | Storage unavailable at load (new in version 2) | FR-13, A9, A10 | `messages.js`, `taskStore.js` (unavailable), `main.js`, `todoController.js` (mode `memory`); `#storage-status` | Not Found |
| A1-A10 | Assumptions awaiting product owner confirmation (OI-3) | A3 covers E1-E4, A9 covers E5, A10 covers in-memory fallback in FR-13 | A5 ids: `main.js`, `tasks.js`. A7 display follows stored state: `todoController.js` commit-after-save. A10: mode `memory`. Others have no component | Not Found |

## 2. Requirement to downstream artifacts
| Requirement | Source item | Architecture component | Plan task(s) | Code file(s) | Test(s) | Status |
|-------------|-------------|------------------------|--------------|--------------|---------|--------|
| FR-1 | S1 | `view.js`, `todoController.js`, `tasks.js` | Not Found | Not Found | Not Found | Designed |
| FR-2 | S1, S4 | `title.js`, `messages.js` | Not Found | Not Found | Not Found | Designed |
| FR-3 | S1 | `title.js`, `todoController.js`, `view.js`, `messages.js` | Not Found | Not Found | Not Found | Designed |
| FR-4 | S1 | `tasks.js`, `main.js` (id source), `todoController.js` | Not Found | Not Found | Not Found | Designed |
| FR-5 | S2 | `tasks.js` (array order), `view.js` | Not Found | Not Found | Not Found | Designed |
| FR-6 | S1-S5 | `taskStore.js`, `todoController.js` | Not Found | Not Found | Not Found | Designed |
| FR-7 | S2 | `taskStore.js`, `todoController.js`, `view.js` | Not Found | Not Found | Not Found | Designed |
| FR-8 | S3 | `tasks.js`, `todoController.js`, `view.js` | Not Found | Not Found | Not Found | Designed |
| FR-9 | S6 | `view.js`, `styles.css` | Not Found | Not Found | Not Found | Designed |
| FR-10 | S4 | `title.js`, `todoController.js`, `view.js` | Not Found | Not Found | Not Found | Designed |
| FR-11 | S4 | `tasks.js`, `todoController.js` | Not Found | Not Found | Not Found | Designed |
| FR-12 | S5 | `tasks.js`, `todoController.js`, `view.js` | Not Found | Not Found | Not Found | Designed |
| FR-13 | Implied (uses E3, E5; assumptions A7, A10) | `taskStore.js`, `todoController.js` (modes), `main.js`, `messages.js` | Not Found | Not Found | Not Found | Designed |
| FR-14 | Implied | `taskStore.js`, `todoController.js`, `messages.js` | Not Found | Not Found | Not Found | Designed |
| NFR-1 | Implied | `view.js`, `security.test.js` | Not Found | Not Found | Not Found | Designed |
| NFR-2 | Implied | `index.html` (CSP), all modules (no network APIs), `security.test.js` | Not Found | Not Found | Not Found | Designed |
| NFR-3 | Implied | `taskStore.js`, `todoController.js` (commit after save) | Not Found | Not Found | Not Found | Designed |
| NFR-4 | Implied | `taskStore.js`, architecture section 6 schema | Not Found | Not Found | Not Found | Designed |
| NFR-5 | Implied | `view.js` (fragment, delegation), `tests/manual/perf.html` | Not Found | Not Found | Not Found | Designed |
| NFR-6 | S6 | `view.js`, `index.html`, `styles.css` | Not Found | Not Found | Not Found | Designed |
| NFR-7 | Implied | `view.js`, `styles.css` | Not Found | Not Found | Not Found | Designed |
| NFR-8 | Implied | `view.js`, `index.html` (alert regions), `todoController.js` (message placement) | Not Found | Not Found | Not Found | Designed |
| NFR-9 | Implied | `index.html`, `main.js` (standard APIs only, id fallback) | Not Found | Not Found | Not Found | Designed |
| NFR-10 | Implied | `package.json` (no dependencies), project structure, `main.js` | Not Found | Not Found | Not Found | Designed |
| NFR-11 | Implied | `tests/` with injected fakes; all modules use dependency injection | Not Found | Not Found | Not Found | Designed |
| NFR-12 | Implied | `title.js`, `taskStore.js` (load schema check) | Not Found | Not Found | Not Found | Designed |
