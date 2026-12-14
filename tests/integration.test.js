import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDom } from './helpers/dom.js';
import { createFakeStorage } from './helpers/fakeStorage.js';
import { start } from '../src/main.js';
import { MESSAGES } from '../src/messages.js';
import { BACKUP_KEY, TASKS_KEY } from '../src/storage/taskStore.js';

const SEEDED = JSON.stringify({ version: 1, tasks: [{ id: 'a1', title: 'Seeded task', completed: false }] });
const QUOTA_ON_WRITE = { method: 'setItem' };

function runApp({ storage, getStorage = () => storage }, run) {
  const dom = createDom();
  try {
    let tick = 0;
    const app = start({
      document: dom.document,
      getStorage,
      crypto: undefined,
      dateNow: () => 1_700_000_000_000,
      random: () => 0.25,
      performanceNow: () => (tick += 1000),
      defer: (task) => task(),
    });
    run(page(dom), app);
  } finally {
    dom.cleanup();
  }
}

function page(dom) {
  const { document, window } = dom;
  const text = (id) => document.getElementById(id).textContent;
  const role = (name) =>
    Array.from(document.querySelector('#task-list li').querySelectorAll('[data-role]')).find((c) => c.dataset.role === name);
  return {
    titles: () => Array.from(document.querySelectorAll('#task-list .task-title')).map((node) => node.textContent),
    text,
    add(value) {
      document.getElementById('title-input').value = value;
      document.getElementById('add-form').requestSubmit();
    },
    toggle: () => role('checkbox').click(),
    remove: () => role('delete').click(),
    edit(value) {
      role('edit').click();
      const input = role('editInput');
      input.value = value;
      input.dispatchEvent(new window.Event('input', { bubbles: true }));
      role('save').click();
    },
  };
}

const storedTitles = (storage) => JSON.parse(storage.raw.get(TASKS_KEY)).tasks.map((task) => task.title);

const WRITE_ACTIONS = {
  add: { act: (ui) => ui.add('New task'), errorRegion: 'add-error' },
  toggle: { act: (ui) => ui.toggle(), errorRegion: 'list-status' },
  remove: { act: (ui) => ui.remove(), errorRegion: 'list-status' },
};

for (const [name, { act, errorRegion }] of Object.entries(WRITE_ACTIONS)) {
  test(`NFR-3 FR-13 quota error on ${name} keeps the stored value, the list matches it, E3 shown, no announcement`, () => {
    const storage = createFakeStorage({ initial: { [TASKS_KEY]: SEEDED }, failOn: QUOTA_ON_WRITE });
    runApp({ storage }, (ui) => {
      act(ui);
      assert.equal(storage.raw.get(TASKS_KEY), SEEDED);
      assert.deepEqual(ui.titles(), ['Seeded task']);
      assert.deepEqual(storedTitles(storage), ui.titles());
      assert.equal(ui.text(errorRegion), MESSAGES.E3);
      assert.equal(ui.text('status'), '');
    });
  });
}

test('FR-13 failed edit save keeps edit open with E3 in the row and the stored value untouched', () => {
  const storage = createFakeStorage({ initial: { [TASKS_KEY]: SEEDED }, failOn: QUOTA_ON_WRITE });
  runApp({ storage }, (ui) => {
    ui.edit('Changed title');
    assert.equal(storage.raw.get(TASKS_KEY), SEEDED);
    assert.equal(ui.text('edit-error'), MESSAGES.E3);
    assert.equal(ui.text('status'), '');
  });
});

test('FR-13 FR-15 storage unavailable at load shows E5, works in memory only, announces SM1 and never writes', () => {
  const storage = createFakeStorage();
  const getStorage = () => {
    throw new Error('SecurityError');
  };
  runApp({ storage, getStorage }, (ui) => {
    assert.equal(ui.text('storage-status'), MESSAGES.E5);
    assert.equal(ui.text('status'), '');
    ui.add('memory only');
    assert.deepEqual(ui.titles(), ['memory only']);
    assert.equal(ui.text('status'), MESSAGES.SM1);
    assert.equal(ui.text('storage-status'), MESSAGES.E5);
    assert.deepEqual(storage.calls, []);
  });
});

const UNREADABLE_VALUES = {
  'invalid JSON': '{not json',
  'unsupported version': JSON.stringify({ version: 2, tasks: [] }),
  'entry missing id': JSON.stringify({ version: 1, tasks: [{ title: 'No id', completed: false }] }),
};

for (const [label, raw] of Object.entries(UNREADABLE_VALUES)) {
  test(`FR-14 ${label}: E4 shown, list empty, nothing written at load, first save backs up the raw value`, () => {
    const storage = createFakeStorage({ initial: { [TASKS_KEY]: raw } });
    runApp({ storage }, (ui) => {
      assert.equal(ui.text('storage-status'), MESSAGES.E4);
      assert.deepEqual(ui.titles(), []);
      assert.equal(storage.raw.get(TASKS_KEY), raw);
      assert.equal(storage.calls.filter((call) => call.method !== 'getItem').length, 0);
      assert.equal(ui.text('status'), '');
      ui.add('Recovered');
      assert.equal(storage.raw.get(BACKUP_KEY), raw);
      assert.deepEqual(storedTitles(storage), ['Recovered']);
      assert.equal(ui.text('storage-status'), '');
    });
  });
}

test('FR-14 backup write fails: E3 with E4, main value unchanged, no backup, no announcement', () => {
  const raw = '{not json';
  const storage = createFakeStorage({
    initial: { [TASKS_KEY]: raw },
    failOn: { method: 'setItem', key: BACKUP_KEY },
  });
  runApp({ storage }, (ui) => {
    ui.add('Blocked');
    assert.equal(storage.raw.get(TASKS_KEY), raw);
    assert.equal(storage.raw.has(BACKUP_KEY), false);
    assert.equal(ui.text('add-error'), MESSAGES.E3);
    assert.equal(ui.text('storage-status'), MESSAGES.E4);
    assert.deepEqual(ui.titles(), []);
    assert.equal(ui.text('status'), '');
  });
});

test('FR-14 getItem returns null at save time: backup skipped, main written, E4 cleared', () => {
  const storage = createFakeStorage({ initial: { [TASKS_KEY]: '{not json' } });
  runApp({ storage }, (ui) => {
    storage.raw.delete(TASKS_KEY);
    ui.add('After removal');
    assert.equal(storage.raw.has(BACKUP_KEY), false);
    assert.deepEqual(storedTitles(storage), ['After removal']);
    assert.equal(ui.text('storage-status'), '');
  });
});

test('FR-14 getItem throws at save time: E3, nothing written, stored value preserved', () => {
  const storage = createFakeStorage({
    initial: { [TASKS_KEY]: '{not json' },
    failOn: { method: 'getItem', fromCall: 2 },
  });
  runApp({ storage }, (ui) => {
    ui.add('Blocked');
    assert.equal(storage.raw.get(TASKS_KEY), '{not json');
    assert.equal(storage.raw.has(BACKUP_KEY), false);
    assert.equal(ui.text('add-error'), MESSAGES.E3);
    assert.equal(ui.text('storage-status'), MESSAGES.E4);
    assert.equal(ui.text('status'), '');
  });
});

test('FR-6 NFR-11 Unicode and combining characters survive a reload round trip', () => {
  const storage = createFakeStorage();
  const titles = ['Zażółć gęślą jaźń', 'e\u0301 combining', '日本語のタスク', 'emoji \u{1F600}\u{1F468}\u200D\u{1F469}'];
  runApp({ storage }, (ui) => titles.forEach((title) => ui.add(title)));
  runApp({ storage }, (ui) => {
    assert.deepEqual(ui.titles(), titles);
    assert.equal(ui.text('storage-status'), '');
  });
});

test('FR-7 empty storage and deleting all tasks then reloading show an empty list with no error', () => {
  const storage = createFakeStorage();
  runApp({ storage }, (ui) => {
    assert.deepEqual(ui.titles(), []);
    for (const id of ['storage-status', 'add-error', 'list-status']) {
      assert.equal(ui.text(id), '');
    }
    ui.add('one');
    ui.add('two');
    ui.remove();
    ui.remove();
    assert.deepEqual(ui.titles(), []);
  });
  runApp({ storage }, (ui) => {
    assert.deepEqual(ui.titles(), []);
    for (const id of ['storage-status', 'add-error', 'list-status']) {
      assert.equal(ui.text(id), '');
    }
  });
});
