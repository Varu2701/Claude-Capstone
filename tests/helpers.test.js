import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFakeStorage } from './helpers/fakeStorage.js';
import { createFakeClock } from './helpers/fakeClock.js';
import { createDom } from './helpers/dom.js';

test('NFR-11 fake storage behaves like Storage and logs calls', () => {
  const storage = createFakeStorage({ initial: { a: '1' } });
  assert.equal(storage.getItem('a'), '1');
  assert.equal(storage.getItem('missing'), null);
  storage.setItem('b', 2);
  assert.equal(storage.getItem('b'), '2');
  storage.removeItem('a');
  assert.equal(storage.getItem('a'), null);
  assert.deepEqual(storage.calls.map((c) => c.method), [
    'getItem', 'getItem', 'setItem', 'getItem', 'removeItem', 'getItem',
  ]);
  assert.deepEqual([...storage.raw.entries()], [['b', '2']]);
});

test('NFR-3 fake storage setItem failure throws quota error and writes nothing', () => {
  const storage = createFakeStorage({ initial: { k: 'old' }, failOn: { method: 'setItem' } });
  assert.throws(() => storage.setItem('k', 'new'), { name: 'QuotaExceededError' });
  assert.equal(storage.raw.get('k'), 'old');
});

test('NFR-3 fake storage getItem failure throws', () => {
  const storage = createFakeStorage({ failOn: { method: 'getItem' } });
  assert.throws(() => storage.getItem('k'), { name: 'QuotaExceededError' });
});

test('NFR-3 fake storage failure can target one key only', () => {
  const storage = createFakeStorage({ failOn: { method: 'setItem', key: 'bad' } });
  storage.setItem('good', 'x');
  assert.throws(() => storage.setItem('bad', 'y'));
  assert.deepEqual([...storage.raw.keys()], ['good']);
});

test('NFR-3 fake storage can fail from the Nth call', () => {
  const storage = createFakeStorage({ failOn: { method: 'setItem', fromCall: 2 } });
  storage.setItem('k', '1');
  assert.throws(() => storage.setItem('k', '2'));
  assert.equal(storage.raw.get('k'), '1');
});

test('NFR-11 fake clock advance moves now', () => {
  const clock = createFakeClock();
  assert.equal(clock.now(), 0);
  clock.advance(499);
  clock.advance(1);
  assert.equal(clock.now(), 500);
  assert.equal(createFakeClock(10).now(), 10);
});

test('NFR-11 dom helper builds isolated documents from HTML', () => {
  const first = createDom('<p id="x">one</p>');
  const second = createDom('<p id="x">two</p>');
  first.document.getElementById('x').textContent = 'changed';
  assert.equal(second.document.getElementById('x').textContent, 'two');
  assert.notEqual(first.window, second.window);
  first.cleanup();
  second.cleanup();
});
