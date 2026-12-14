import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDom } from './helpers/dom.js';
import { createFakeStorage } from './helpers/fakeStorage.js';
import { start } from '../src/main.js';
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

/** Replaces a property on a target and returns a function that restores (or removes) the original. */
function replaceProperty(target, name, value) {
  const original = Object.getOwnPropertyDescriptor(target, name);
  Object.defineProperty(target, name, { value, configurable: true, writable: true });
  return () => (original ? Object.defineProperty(target, name, original) : delete target[name]);
}

/** Spies on every network entry point (Node globals and the jsdom window); restores them in a finally block. */
function withNetworkSpies(dom, run) {
  const calls = [];
  const fetchSpy = (source) => (...args) => calls.push([`${source}.fetch`, args.length]);
  const xhrSpy = (source) =>
    function SpyRequest() {
      calls.push([`${source}.XMLHttpRequest`]);
    };
  const restorers = [
    replaceProperty(globalThis, 'fetch', fetchSpy('globalThis')),
    replaceProperty(globalThis, 'XMLHttpRequest', xhrSpy('globalThis')),
    replaceProperty(dom.window, 'fetch', fetchSpy('window')),
    replaceProperty(dom.window, 'XMLHttpRequest', xhrSpy('window')),
  ];
  try {
    run(calls);
  } finally {
    restorers.reverse().forEach((restore) => restore());
  }
}

test('FR-16 F1 is visible in the static HTML and hidden after start', () => {
  const storage = createFakeStorage();
  withApp({ getStorage: () => storage }, (dom, env) => {
    const fallback = dom.document.getElementById('file-fallback');
    assert.equal(fallback.hidden, false);
    start(env);
    assert.equal(fallback.hidden, true);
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
  const originalFetch = globalThis.fetch;
  withApp({ getStorage: () => storage }, (dom, env) => {
    withNetworkSpies(dom, (calls) => {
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
  assert.equal(globalThis.fetch, originalFetch);
  assert.equal(Object.hasOwn(globalThis, 'XMLHttpRequest'), false);
});
