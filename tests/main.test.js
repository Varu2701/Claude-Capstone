import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDom } from './helpers/dom.js';
import { createFakeStorage } from './helpers/fakeStorage.js';
import { start } from '../src/main.js';
import { MESSAGES } from '../src/messages.js';
import { TASKS_KEY } from '../src/storage/taskStore.js';

function environment(dom, { getStorage, crypto } = {}) {
  let tick = 0;
  return {
    document: dom.document,
    getStorage,
    crypto,
    dateNow: () => 1_700_000_000_000,
    random: () => 0.5,
    performanceNow: () => (tick += 1000),
    defer: (task) => task(),
  };
}

function withApp(options, run) {
  const dom = createDom();
  try {
    run(dom, environment(dom, options));
  } finally {
    dom.cleanup();
  }
}

function add(dom, text) {
  dom.document.getElementById('title-input').value = text;
  dom.document.getElementById('add-form').requestSubmit();
}

const titles = (dom) =>
  Array.from(dom.document.querySelectorAll('#task-list .task-title')).map((node) => node.textContent);

test('FR-16 F1 is visible in the static HTML and hidden after start', () => {
  const storage = createFakeStorage();
  withApp({ getStorage: () => storage }, (dom, env) => {
    const fallback = dom.document.getElementById('file-fallback');
    assert.equal(fallback.hidden, false);
    start(env);
    assert.equal(fallback.hidden, true);
  });
});

test('FR-13 a throwing localStorage getter gives E5, the app works in memory, nothing throws', () => {
  withApp(
    {
      getStorage: () => {
        throw new Error('SecurityError');
      },
    },
    (dom, env) => {
      assert.doesNotThrow(() => start(env));
      assert.equal(dom.document.getElementById('storage-status').textContent, MESSAGES.E5);
      add(dom, 'in memory');
      assert.deepEqual(titles(dom), ['in memory']);
    },
  );
});

test('FR-6 stored tasks are restored in order after a reload (second start on the same storage)', () => {
  const storage = createFakeStorage();
  withApp({ getStorage: () => storage }, (dom, env) => {
    start(env);
    add(dom, 'Zażółć gęślą');
    add(dom, 'e\u0301 combining');
    assert.deepEqual(titles(dom), ['Zażółć gęślą', 'e\u0301 combining']);
  });
  withApp({ getStorage: () => storage }, (dom, env) => {
    start(env);
    assert.deepEqual(titles(dom), ['Zażółć gęślą', 'e\u0301 combining']);
    assert.equal(dom.document.getElementById('storage-status').textContent, '');
  });
});

test('FR-7 empty storage shows an empty list and no error', () => {
  const storage = createFakeStorage();
  withApp({ getStorage: () => storage }, (dom, env) => {
    start(env);
    assert.deepEqual(titles(dom), []);
    assert.equal(dom.document.getElementById('storage-status').textContent, '');
    assert.equal(dom.document.getElementById('add-error').textContent, '');
  });
});

test('FR-14 unreadable data shows E4 and the stored value is unchanged', () => {
  const storage = createFakeStorage({ initial: { [TASKS_KEY]: '{not json' } });
  withApp({ getStorage: () => storage }, (dom, env) => {
    start(env);
    assert.equal(dom.document.getElementById('storage-status').textContent, MESSAGES.E4);
    assert.equal(storage.raw.get(TASKS_KEY), '{not json');
    assert.equal(storage.calls.filter((call) => call.method !== 'getItem').length, 0);
  });
});

test('NFR-9 FR-4 app works with crypto absent (fallback ids) and uses randomUUID when present', () => {
  const storage = createFakeStorage();
  const crypto = { randomUUID: () => 'uuid-from-crypto' };
  withApp({ getStorage: () => storage, crypto }, (dom, env) => {
    start(env);
    add(dom, 'one');
    assert.equal(JSON.parse(storage.raw.get(TASKS_KEY)).tasks[0].id, 'uuid-from-crypto');
  });
  const second = createFakeStorage();
  withApp({ getStorage: () => second }, (dom, env) => {
    start(env);
    add(dom, 'one');
    add(dom, 'two');
    const ids = JSON.parse(second.raw.get(TASKS_KEY)).tasks.map((task) => task.id);
    assert.equal(new Set(ids).size, 2);
  });
});

test('NFR-2 no fetch or XMLHttpRequest call during add, toggle, edit and delete', () => {
  const storage = createFakeStorage();
  withApp({ getStorage: () => storage }, (dom, env) => {
    const calls = [];
    dom.window.fetch = (...args) => calls.push(['fetch', args.length]);
    dom.window.XMLHttpRequest = function SpyRequest() {
      calls.push(['xhr']);
    };
    start(env);
    add(dom, 'flow');
    const row = () => dom.document.querySelector('#task-list li');
    const role = (name) => Array.from(row().querySelectorAll('[data-role]')).find((c) => c.dataset.role === name);
    role('checkbox').click();
    role('edit').click();
    const input = role('editInput');
    input.value = 'flow edited';
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    role('save').click();
    assert.deepEqual(titles(dom), ['flow edited']);
    role('delete').click();
    assert.deepEqual(titles(dom), []);
    assert.deepEqual(calls, []);
  });
});
