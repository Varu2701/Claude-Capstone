# Changelog

All notable changes to this project are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). The package version in `package.json` is `1.0.0`; this release is not yet tagged, so entries stay under `[Unreleased]`.

## [Unreleased]

### Added
- To-do page: add a task with the Add Task button or the Enter key; the title is trimmed and must be 1 to 255 characters, with inline error messages E1 and E2 that keep the typed text.
- Complete and uncomplete a task with a checkbox; completed tasks show a strikethrough and the text `Completed`, pending tasks show `Pending`.
- Edit a task title inline with Save, Cancel and Escape; completed state and list position are kept. Enter that confirms an IME composition (including Safari) does not save.
- Delete a task at once, with no confirmation prompt.
- Tasks persist in `localStorage` under one versioned key and return in creation order after a reload.
- Storage error handling: E3 when a write fails (the change is reverted and the stored data is kept), E4 when stored data is unreadable (the raw value is backed up before the next write), E5 when storage is unavailable (the app works in memory for the session).
- Accessibility: labelled controls, errors beside the input announced as alerts, a polite status region for confirmations, focus returned to a sensible control after each action, visible focus, and forced-colours support.
- Ignore a second empty submit within 500 ms of a successful add, so a double click does not show an error.
- A fallback message when the page is opened from `file://` instead of a web server.
- Dev static server: `npm start` serves the app on `http://127.0.0.1:8080/` (`PORT` is optional); a busy port prints one line and exits with code 1.
- Test suite run with `npm test` (`node --test`): 263 tests using jsdom 31.2.0 as the only, exact-pinned dev dependency.
- Manual test aids: `tests/manual/checklist.md` (browser steps; results not yet recorded) and `tests/manual/perf.html` (1,000-task render benchmark).
- Project documents: requirements, architecture, design review, implementation plan, code review, traceability matrix, verification report and a rewritten `README.md`.

### Changed
- Pipeline configuration: `.claude/agents/implementer.md` now sets `model: sonnet` (CR-5). The change was chosen by the human and is outside the to-do app tasks T-01 to T-23.
- `README.md` now describes the to-do app (setup, `PORT`, usage, tests, structure) instead of the SDLC starter.

### Fixed
- Dev server: a busy port now prints a one-line message instead of a stack trace (CR-1).
- Enter that confirms an IME composition in Safari no longer saves the edit early (CR-6).

### Security
- Content Security Policy on the page: no inline script, no external requests (`default-src 'none'`, `script-src 'self'`, `connect-src 'none'`).
- Task titles are rendered as text only (`textContent`); markup in a title is never interpreted. Tests ban `innerHTML`, `eval` and similar tokens in `src/`.
- The app makes no network calls and holds no secrets.
- Stored data is validated on load (schema, version, id format, title length); invalid data is not used and is backed up first.
- Dev server binds to `127.0.0.1` only, serves an allow-list of files, rejects path traversal (plain, percent-encoded and backslash forms) with 404, rejects bad encoding with 400, accepts only GET and HEAD, and sends `X-Content-Type-Options: nosniff`.
- `npm audit` reports 0 vulnerabilities.
