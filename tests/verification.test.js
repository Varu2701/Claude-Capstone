import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDom } from './helpers/dom.js';
import { createFakeStorage } from './helpers/fakeStorage.js';
import { start } from '../src/main.js';
import { MESSAGES } from '../src/messages.js';
import { SUPPRESS_EMPTY_SUBMIT_MS } from '../src/ui/view.js';
import { TASKS_KEY } from '../src/storage/taskStore.js';

// Stage 7 gap-fill tests. Each one closes a gap found while tracing FR/NFR acceptance criteria to tests:
// full-stack reload of order, completed state, edits and deletes (FR-6), the clock wiring of the composition root
// (FR-17 through start), the in-session-only E5 reload edge (FR-13), view-level Cancel and unchanged Save (FR-10),
// completed state kept after an edit (FR-11) and no confirmation prompt on delete (FR-12).

function runApp({ storage, getStorage = () => storage, performanceNow }, run) {
  const dom = createDom();
  try {
    let tick = 0;
    start({
      document: dom.document,
      getStorage,
      crypto: undefined,
      dateNow: () => 1_700_000_000_000,
      random: () => 0.25,
      performanceNow: performanceNow ?? (() => (tick += 1000)),
      defer: (task) => task(),
    });
    run(page(dom), dom);
  } finally {
    dom.cleanup();
  }
}

function page(dom) {
  const { document, window } = dom;
  const rows = () => Array.from(document.querySelectorAll('#task-list li'));
  const role = (row, name) => Array.from(row.querySelectorAll('[data-role]')).find((c) => c.dataset.role === name);
  return {
    text: (id) => document.getElementById(id).textContent,
    clearStatus: () => {
      document.getElementById('status').textContent = '';
    },
    titles: () => Array.from(document.querySelectorAll('#task-list .task-title')).map((node) => node.textContent),
    states: () => rows().map((row) => ({
      checked: role(row, 'checkbox').checked,
      struck: row.querySelector('.task-title').classList.contains('completed'),
      label: row.querySelector('.visually-hidden').textContent,
    })),
    rows,
    role,
    add(value) {
      document.getElementById('title-input').value = value;
      document.getElementById('add-form').requestSubmit();
    },
    startEdit(index, value) {
      role(rows()[index], 'edit').click();
      const input = role(rows()[index], 'editInput');
      input.value = value;
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
    },
  };
}

test('FR-6 FR-9 FR-5 NFR-4 reload restores order, completed states, an edited title and a delete; one data key', () => {
  const storage = createFakeStorage();
  runApp({ storage }, (ui) => {
    ['A', 'B', 'C'].forEach((title) => ui.add(title));
    ui.role(ui.rows()[1], 'checkbox').click();
    ui.startEdit(2, 'C edited');
    ui.role(ui.rows()[2], 'save').click();
    ui.role(ui.rows()[0], 'delete').click();
    assert.deepEqual(ui.titles(), ['B', 'C edited']);
  });
  runApp({ storage }, (ui) => {
    assert.deepEqual(ui.titles(), ['B', 'C edited']);
    assert.deepEqual(ui.states(), [
      { checked: true, struck: true, label: 'Completed' },
      { checked: false, struck: false, label: 'Pending' },
    ]);
    for (const id of ['storage-status', 'add-error', 'list-status']) {
      assert.equal(ui.text(id), '');
    }
  });
  assert.deepEqual([...storage.raw.keys()], [TASKS_KEY]);
  assert.equal(JSON.parse(storage.raw.get(TASKS_KEY)).version, 1);
});

test('FR-17 through start: the injected clock decides the 499 ms and 500 ms boundary', () => {
  assert.equal(SUPPRESS_EMPTY_SUBMIT_MS, 500);
  const storage = createFakeStorage();
  let clock = 10_000;
  runApp({ storage, performanceNow: () => clock }, (ui) => {
    ui.add('first');
    const writesAfterAdd = storage.calls.filter((call) => call.method === 'setItem').length;
    assert.equal(writesAfterAdd, 1);
    clock += SUPPRESS_EMPTY_SUBMIT_MS - 1;
    ui.add('');
    assert.equal(ui.text('add-error'), '');
    assert.deepEqual(ui.titles(), ['first']);
    assert.equal(storage.calls.filter((call) => call.method === 'setItem').length, writesAfterAdd);
    clock += 1;
    ui.add('');
    assert.equal(ui.text('add-error'), MESSAGES.E1);
    assert.deepEqual(ui.titles(), ['first']);
  });
});

test('FR-13 edge: in-session tasks are not restored after a reload when storage is unavailable', () => {
  const unavailable = () => {
    throw new Error('SecurityError');
  };
  runApp({ getStorage: unavailable }, (ui) => {
    ui.add('session only');
    assert.deepEqual(ui.titles(), ['session only']);
    assert.equal(ui.text('storage-status'), MESSAGES.E5);
  });
  runApp({ getStorage: unavailable }, (ui) => {
    assert.deepEqual(ui.titles(), []);
    assert.equal(ui.text('storage-status'), MESSAGES.E5);
  });
});

test('FR-10 FR-11 FR-15 Cancel button keeps the title, unchanged Save closes edit with no write and no announcement', () => {
  const storage = createFakeStorage();
  runApp({ storage }, (ui) => {
    ui.add('keep');
    ui.role(ui.rows()[0], 'checkbox').click();
    const writes = () => storage.calls.filter((call) => call.method === 'setItem').length;
    const before = writes();
    // The view never clears #status without a new announcement, so reset it to see whether the next steps announce.
    ui.clearStatus();
    ui.startEdit(0, 'discarded draft');
    ui.role(ui.rows()[0], 'cancel').click();
    assert.deepEqual(ui.titles(), ['keep']);
    assert.equal(ui.role(ui.rows()[0], 'editInput'), undefined);
    assert.equal(writes(), before);
    ui.startEdit(0, '  keep  ');
    ui.role(ui.rows()[0], 'save').click();
    assert.equal(ui.role(ui.rows()[0], 'editInput'), undefined);
    assert.deepEqual(ui.titles(), ['keep']);
    assert.equal(writes(), before);
    assert.equal(ui.text('status'), '');
    assert.equal(ui.text('add-error'), '');
    assert.equal(ui.text('list-status'), '');
    ui.startEdit(0, 'changed');
    ui.role(ui.rows()[0], 'save').click();
    assert.deepEqual(ui.titles(), ['changed']);
    assert.deepEqual(ui.states(), [{ checked: true, struck: true, label: 'Completed' }]);
    assert.equal(ui.text('status'), MESSAGES.SM2);
  });
});

test('FR-12 delete is immediate for pending and completed tasks and asks for no confirmation', () => {
  const storage = createFakeStorage();
  runApp({ storage }, (ui, dom) => {
    const prompts = [];
    for (const name of ['confirm', 'prompt', 'alert']) {
      Object.defineProperty(dom.window, name, { configurable: true, value: (...args) => prompts.push([name, args]) });
    }
    ui.add('pending one');
    ui.add('done one');
    ui.role(ui.rows()[1], 'checkbox').click();
    ui.role(ui.rows()[1], 'delete').click();
    assert.deepEqual(ui.titles(), ['pending one']);
    ui.role(ui.rows()[0], 'delete').click();
    assert.deepEqual(ui.titles(), []);
    assert.deepEqual(prompts, []);
    assert.deepEqual(JSON.parse(storage.raw.get(TASKS_KEY)).tasks, []);
    assert.equal(ui.text('status'), MESSAGES.SM5);
  });
});
