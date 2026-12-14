# Manual browser checklist

Based on: `docs/architecture.md` section 9 (Manual browser checklist), `docs/requirements.md` v5
Version: 1
Status: Draft

Start the app with `npm start` and open `http://127.0.0.1:8080/` (set `PORT` to use another port). Every step passes only if its criterion is met. The verification stage fills the result tables. `Not Found` means the step has not been run; do not replace it with a guess.

## 1. NFR-5 Render time for 1,000 tasks

| Step | Procedure | Pass criterion |
|------|-----------|----------------|
| 1.1 | Open `http://127.0.0.1:8080/tests/manual/perf.html` in the latest Chrome. | The page loads and shows `Not run`. |
| 1.2 | Select Run. The page renders 1,000 tasks five times and prints the median. | The median shown is under 100 ms. |
| 1.3 | Repeat 1.1 and 1.2 in one other browser engine (Firefox or Safari). | The median shown is under 100 ms. |
| 1.4 | If any median is 100 ms or more, record it and report it. | A keyed-diff fallback task is raised and this section is run again. |

| Browser | Version | Date | Median (ms) | Result |
|---------|---------|------|-------------|--------|
| Not Found | Not Found | Not Found | Not Found | Not Found |

## 2. NFR-6 Accessibility (WCAG 2.1 AA)

| Step | Procedure | Pass criterion |
|------|-----------|----------------|
| 2.1 | Run the axe browser extension (no project dependency) on the empty list. | Zero violations. |
| 2.2 | Run axe with several tasks, some completed. | Zero violations. |
| 2.3 | Run axe with one row in edit mode. | Zero violations. |
| 2.4 | Run axe while an error is visible (submit an empty title). | Zero violations. |
| 2.5 | Check text contrast with a contrast tool. | Text contrast is at least 4.5:1. |
| 2.6 | Check focus indicator and control outline contrast. | Contrast is at least 3:1. |
| 2.7 | With a screen reader (NVDA with Firefox, or Narrator with Edge): add, toggle, edit, delete a task, and submit an empty title. | Every control has an accessible name; each error and each of SM1 to SM5 is announced once; the completed or pending state is announced. |

| Browser and screen reader | Version | Date | Result |
|---------------------------|---------|------|--------|
| Not Found | Not Found | Not Found | Not Found |

## 3. NFR-7 Keyboard operation

| Step | Procedure | Pass criterion |
|------|-----------|----------------|
| 3.1 | Without a pointer, add a task with the title input and Enter. | The task appears; focus stays in the add input. |
| 3.2 | Tab to a checkbox and press Space. | The task toggles; focus stays on that checkbox. |
| 3.3 | Tab to Edit and press Enter, change the title, press Enter in the input. | The title is saved; focus returns to that row's Edit button. |
| 3.4 | Start an edit and press Escape. | The edit is cancelled; the original title is kept; focus returns to Edit. |
| 3.5 | Tab to Delete and press Enter. | The task is removed; focus moves to the add input. |
| 3.6 | Tab through the whole page forwards and backwards. | Focus is always visible; the tab order matches the visual order; there is no focus trap. |
| 3.7 | In Safari (and one other browser), start an edit, type with an IME (for example Japanese or Chinese), and press Enter to confirm the composition. | The composition is confirmed and the edit is not saved; the edit input stays open. A second Enter, outside composition, saves. |

| Browser | Version | Date | Result |
|---------|---------|------|--------|
| Not Found | Not Found | Not Found | Not Found |

## 4. FR-17 Real double click

| Step | Procedure | Pass criterion |
|------|-----------|----------------|
| 4.1 | Type a valid title. With a real mouse, double-click Add Task. | Exactly one task is created; no E1 is shown. |
| 4.2 | Repeat 4.1 with a screen reader running. | SM1 is announced once; E1 is not announced. |
| 4.3 | Wait one second, then click Add Task with the input empty after trimming (nothing typed, or only spaces). | E1 `Task title is required.` is shown (an empty-after-trimming submit 500 ms or later after a successful add is not suppressed). |

| Browser | Version | Date | Result |
|---------|---------|------|--------|
| Not Found | Not Found | Not Found | Not Found |

## 5. FR-9 and NFR-9 Forced colours and smoke test

Emulate `forced-colors: active` (browser developer tools or a Windows contrast theme), then run section 6 in each of the eight browser versions below.

| Step | Procedure | Pass criterion |
|------|-----------|----------------|
| 5.1 | With forced colours on, view one completed and one pending task. | Completed and pending are distinguishable without colour (checkbox state, strikethrough, state text). |
| 5.2 | Tab through the controls. | The focus ring is visible. |
| 5.3 | Run section 6 in all eight browser versions. | Every smoke step passes in all eight. |

| Browser | Version | Date | Forced colours (5.1, 5.2) | Smoke (section 6) |
|---------|---------|------|---------------------------|-------------------|
| Chrome, latest | Not Found | Not Found | Not Found | Not Found |
| Chrome, previous | Not Found | Not Found | Not Found | Not Found |
| Edge, latest | Not Found | Not Found | Not Found | Not Found |
| Edge, previous | Not Found | Not Found | Not Found | Not Found |
| Firefox, latest | Not Found | Not Found | Not Found | Not Found |
| Firefox, previous | Not Found | Not Found | Not Found | Not Found |
| Safari, latest | Not Found | Not Found | Not Found | Not Found |
| Safari, previous | Not Found | Not Found | Not Found | Not Found |

## 6. Smoke steps FR-1 to FR-17

Each step has a numbered procedure and an expected result. Record the result per browser in section 5.

| Step | Req | Procedure | Expected result |
|------|-----|-----------|-----------------|
| 6.1 | FR-1 | Type `Buy milk`, select Add Task. Then type `Buy tea`, press Enter. | Both tasks appear. |
| 6.2 | FR-2 | Add `  padded  `. | Shown as `padded`. |
| 6.3 | FR-3 | Submit an empty input, then 256 characters. | E1, then E2 is shown next to the input; typed text is kept; no task is created. |
| 6.4 | FR-4 | Add `Buy milk` twice. | Two separate pending tasks exist; the input is cleared after each add. |
| 6.5 | FR-5 | Add A, B, C and complete B. | Order stays A, B, C. |
| 6.6 | FR-6 | Add tasks, complete one, reload the page. | Same tasks, order and states. |
| 6.7 | FR-7 | Clear the site storage and reload; then delete all tasks and reload. | Empty list and no error in both cases. |
| 6.8 | FR-8 | Toggle a task twice. | Completed, then pending again; title and position unchanged. |
| 6.9 | FR-9 | Compare a completed and a pending task. | Completed has a checked box, struck-through title and the text `Completed`; pending has `Pending`. |
| 6.10 | FR-10 | Edit a task, Save; edit again, Cancel; edit with an empty title and Save. | New title kept; Cancel keeps the original; E1 shown next to the edit field. |
| 6.11 | FR-11 | Edit a completed task. | It stays completed. |
| 6.12 | FR-12 | Delete a pending and a completed task. | Both are removed at once, without a prompt. |
| 6.13 | FR-13 | Open the page with site storage blocked in the browser settings. | E5 is shown next to the input; the app works until reload. |
| 6.14 | FR-14 | In developer tools set `todoApp.tasks` to `{not json`, reload, add a task. | E4 is shown at load and the value is unchanged; after the add, `todoApp.tasks.backup` holds `{not json`. |
| 6.15 | FR-15 | Add, edit, complete, uncomplete, delete a task. | The live region shows `Task added`, `Task updated`, `Task marked completed`, `Task marked pending`, `Task deleted`. |
| 6.16 | FR-16 | Open `index.html` from the file system, then through `npm start`. | From the file system the message `This app must be opened through a web server. Run npm start.` is visible; over HTTP it is hidden and the app works. |
| 6.17 | FR-17 | Run section 4. | One task, no E1 after the double click; E1 after one second. |
