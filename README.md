# Simple To-Do Application

A browser-only to-do app. Users add, view, complete, edit and delete tasks. Tasks are saved in the browser's `localStorage`. There is no server-side logic, no network call and no runtime dependency.

Source: Jira story EPMCDMETST-77147 ("Develop a Simple To-Do Application"). The app was built through a human-approved, agent-driven pipeline (see [How this was built](#how-this-was-built)).

## What the app does

| Area | Behaviour |
|------|-----------|
| Add | Enter a title and select Add Task, or press Enter in the title field. The title is trimmed and must be 1 to 255 Unicode code points. Duplicate titles are allowed. |
| View | Tasks show in creation order, oldest first. Completed tasks keep their position. An empty first run shows an empty list with no error. |
| Complete | A checkbox toggles a task between pending and completed. Completed tasks show a checked box, a struck-through title and the text `Completed` (pending tasks: `Pending`). |
| Edit | Inline, with Save and Cancel. Enter saves and Escape cancels. The same title rules apply. A completed task stays completed. |
| Delete | Immediate, with no confirmation and no undo. |
| Save | Every successful change is written to `localStorage` and restored on the next load. |
| Announcements | A polite live region announces `Task added`, `Task updated`, `Task marked completed`, `Task marked pending` and `Task deleted` after each success. |

Out of scope: due dates, priorities, categories, reminders, search, drag-and-drop, import/export, multiple lists, filters, sorting, task counts, undo, delete confirmation, authentication, multiple users, server or network calls, cross-device sync.

Full requirements: [docs/requirements.md](docs/requirements.md) (FR-1 to FR-17, NFR-1 to NFR-12).

## Prerequisites

- Node.js `^22.22.2 || ^24.15.0 || >=26.0.0` (the `engines` field in `package.json`). The minimum comes from the `jsdom` 31.2.0 test dependency.
- npm.
- A current web browser to use the app (see [Browser and accessibility targets](#browser-and-accessibility-targets)).

## Setup

```
npm install
```

This installs one dev-only package, `jsdom` (exact version `31.2.0`, no version range). The app itself has no dependencies.

## Run

```
npm start
```

Then open `http://127.0.0.1:8080/`.

| Setting | Detail |
|---------|--------|
| `PORT` (optional environment variable) | Port for the dev server. Default `8080`. A value that is not an integer from 1 to 65535 falls back to `8080` without a message. |
| Port already in use | The server prints `Port <n> is unavailable. Set PORT to another value.` (the same line for a permission error) and exits with code 1. Any other start-up error prints a generic one-line message and also sets exit code 1. |
| Example (PowerShell) | `$env:PORT = "9000"; npm start` |
| Example (bash) | `PORT=9000 npm start` |

The dev server is for local use only. It is not part of the app.

### Opening `index.html` from the file system

The app uses ES modules, which browsers block on `file://` addresses. `index.html` contains a static paragraph that reads `This app must be opened through a web server. Run npm start.` The app's `src/main.js` hides it once the script runs. When the module cannot load, the paragraph stays visible and no task data is read or written. Automated tests check the markup and the hiding step in jsdom. The behaviour in a real browser on `file://` is a manual step (checklist step 6.16) and has not been run.

## Test

```
npm test
```

This runs `node --test` (the built-in Node test runner). Current result: 263 tests, 263 pass, 0 fail, 0 skipped. `npm audit` reports 0 vulnerabilities.

- `jsdom` 31.2.0 is the only dev dependency. It supplies a DOM so the view, page and integration tests run under Node without a browser. It is pinned to an exact version so test runs are repeatable.
- Tests use injected fakes (storage, clock, ids). They need no network. The dev-server tests use the loopback address only, including one child process.
- Test files sit in `tests/`, shared fakes in `tests/helpers/`.

### Manual checks

Some criteria need a real browser and cannot run under jsdom. They are written as a checklist in [tests/manual/checklist.md](tests/manual/checklist.md): render time, axe and screen reader, keyboard-only use, real double click, forced colours, and a smoke run of FR-1 to FR-17 in eight browser versions.

- `npm start`, then open `http://127.0.0.1:8080/tests/manual/perf.html` and select Run to time 1,000 tasks (target: median under 100 ms). The page uses an in-memory store and never touches `localStorage`.
- Every result cell in the checklist currently reads `Not Found`. The steps have not been run. See [Known limitations](#known-limitations).

## Storage

| Item | Detail |
|------|--------|
| Key | `todoApp.tasks` |
| Format | JSON `{"version":1,"tasks":[{"id","title","completed"}]}`. Order in the array is the display order. |
| Backup key | `todoApp.tasks.backup`, used only when stored data was unreadable (see below). |
| Validation | Stored data is checked on load: valid JSON, `version` 1, every entry has a valid id (letters, digits, `_`, `-`, 1 to 64 characters), a title of 1 to 255 code points and a boolean `completed`, and ids are unique. |

User-facing messages (exact text):

| Code | Text | When |
|------|------|------|
| E1 | `Task title is required.` | Title empty after trimming. Shown next to the input. |
| E2 | `Task title must be 255 characters or fewer.` | Title longer than 255 code points. |
| E3 | `Unable to save the task. Please try again.` | A write to `localStorage` failed (for example quota exceeded). The list stays as stored. |
| E4 | `Saved tasks could not be read. Your stored data has not been changed.` | Stored data is invalid at load. The list starts empty. |
| E5 | `Storage is unavailable, so tasks cannot be saved in this browser.` | `localStorage` cannot be read at load. |

Behaviour:

- Storage unavailable (E5): the list starts empty and the app works in memory for the session. Tasks are not restored after a reload.
- Stored data unreadable (E4): the stored value is not changed at load. Before the first later write, the unreadable value is copied to `todoApp.tasks.backup`. If that copy fails, the write is refused with E3 and the original value stays.
- Write failure (E3): the screen reverts to match the stored data, and a later successful action removes the message.
- The empty-submit rule: an empty submit less than 500 ms after a successful add (a double click) is ignored, with no E1 and no announcement.

## Browser and accessibility targets

These are the targets in the requirements. The automated tests check what jsdom can check; the browser runs are not done (see [Known limitations](#known-limitations)).

- Browsers (NFR-9): the latest two versions of Chrome, Edge, Firefox and Safari.
- Accessibility (NFR-6, NFR-7, NFR-8): WCAG 2.1 Level AA; every function works by keyboard with a visible focus indicator; errors are text next to the input concerned and are announced.
- Forced-colours mode keeps completed and pending tasks distinguishable (FR-9).
- Performance (NFR-5): list render under 100 ms for 1,000 tasks.

## Security notes

- `index.html` sets a Content-Security-Policy: `default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'`. No inline script or style.
- The app makes no network call and holds no secret. Tests scan `src/` for network APIs and unsafe HTML APIs.
- User text is rendered with `textContent` only, never as HTML.
- The dev server (`scripts/serve.js`) binds `127.0.0.1` only, answers `GET` and `HEAD` only (405 otherwise), and serves a fixed allow-list: `index.html`, `styles.css`, `src/` and `tests/manual/`, for `.html`, `.css` and `.js` files. It rejects `..`, backslash and colon paths, and sends `X-Content-Type-Options: nosniff`.
- The app reads no secrets. `PORT` is the only environment variable the code reads. `.env` files are git-ignored.

## Project structure

```
index.html              Page, CSP meta, static file:// fallback message
styles.css              Styles (focus, forced-colors, strikethrough)
package.json            Scripts (test, start), engines, one dev dependency
package-lock.json       Pins the dev dependency tree
src/
  main.js               Composition root: wires store, controller and view
  messages.js           E1-E5, SM1-SM5, F1 texts, tooLongMessage(max)
  domain/               title.js, ids.js, tasks.js (pure rules)
  storage/              taskStore.js (versioned localStorage, backup)
  controller/           todoController.js (state, modes, announcements)
  ui/                   view.js (rendering, events, focus)
scripts/
  serve.js              Dev static server used by npm start
tests/
  *.test.js             Automated tests (node:test)
  helpers/              Fakes and fixtures (storage, clock, DOM, CSP)
  manual/               checklist.md, perf.html, perf.js
docs/                   Pipeline documents (see below)
.claude/, CLAUDE.md,
.mcp.json, .sdlc/       Delivery pipeline configuration and state
```

## Documentation

| Document | Content |
|----------|---------|
| [docs/requirements.md](docs/requirements.md) | Story, scope, FR-1 to FR-17, NFR-1 to NFR-12, assumptions |
| [docs/architecture.md](docs/architecture.md) | Components, flows, storage schema, test strategy |
| [docs/design-review.md](docs/design-review.md) | Design findings DR-1 to DR-32 |
| [docs/impl-plan.md](docs/impl-plan.md) | Implementation tasks T-01 to T-23 |
| [docs/code-review.md](docs/code-review.md) | Code review findings CR-1 to CR-11 |
| [docs/verification-report.md](docs/verification-report.md) | Test and audit results, manual residual |
| [docs/traceability.md](docs/traceability.md) | Requirement to component, task, code and test matrix |

## Known limitations

- Manual browser checks have not been run: render timing, axe, contrast, screen reader, keyboard-only run, real Enter key and double click, Safari IME, forced colours, `file://` fallback, blocked storage and the eight-browser smoke run. The human accepted this residual risk at the verification gate. Automated tests cover what jsdom can check.
- Open code-review findings (none Blocker or Major): CR-5 (the `model: sonnet` choice in `.claude/agents/implementer.md`, set by the human) and CR-7 to CR-11 (Suggestions: split `createView`, rename a variable in `rebuildTasks`, reuse `cancelEdit`, file-name convention, wider scans). See [docs/code-review.md](docs/code-review.md).
- `package.json` requires `^22.22.2 || ^24.15.0 || >=26.0.0`, but `docs/architecture.md` still says Node `>=20` (drift D-1). The `package.json` range is the one that applies.
- An invalid `PORT` falls back to 8080 without a message.
- `CHANGELOG.md` is created by the pull request stage and does not exist yet.

## How this was built

The repository also holds the delivery pipeline that produced the app: Claude Code subagents, skills, rules, commands, hooks and a read-only Jira MCP server. It runs user story, requirements, architecture, design review, plan, implementation, code review, verification and pull request, with a human approval gate at each stage (G0 to G8). `docs-sync` checks documents after every stage. No agent merges a pull request.

| Path | Purpose |
|------|---------|
| `CLAUDE.md` | Project-wide instructions |
| `.claude/agents/` | Orchestrator and nine specialist subagents |
| `.claude/skills/` | Domain skills preloaded by agents |
| `.claude/rules/` | Path-scoped rules (`security` always applies) |
| `.claude/commands/` | `/run-sdlc`, `/resume-sdlc`, `/sync-docs` |
| `.claude/hooks/`, `.claude/settings.json` | Secret scan, changed-path recorder, session hint, permissions |
| `.mcp.json` | Jira and Confluence MCP server, read-only; takes the token from the `JIRA_PERSONAL_TOKEN` environment variable (name only) |
| `.sdlc/` | Pipeline state and retry log |

To use it, open the folder in Claude Code and run `/run-sdlc` with a story file in `user-story/` (git-ignored), a pasted story, a Jira key or a Confluence URL. Run `/resume-sdlc` to continue an interrupted run. The runtime reference is `.claude/agents/sdlc-orchestrator.md`.
