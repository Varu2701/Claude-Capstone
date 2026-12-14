import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTaskStore, TASKS_KEY, BACKUP_KEY } from '../src/storage/taskStore.js';
import { createFakeStorage } from './helpers/fakeStorage.js';

function storedDocument(tasks, version = 1) {
  return JSON.stringify({ version, tasks });
}

function loadFrom(raw) {
  const storage = createFakeStorage({ initial: { [TASKS_KEY]: raw } });
  return { storage, result: createTaskStore({ storage }).load() };
}

function task(overrides = {}) {
  return { id: 'a1', title: 'Buy milk', completed: false, ...overrides };
}

test('FR-13 NFR-12 key names are the documented constants', () => {
  assert.equal(TASKS_KEY, 'todoApp.tasks');
  assert.equal(BACKUP_KEY, 'todoApp.tasks.backup');
});

test('FR-13 load with null storage returns unavailable', () => {
  assert.deepEqual(createTaskStore({ storage: null }).load(), { status: 'unavailable' });
});

test('FR-13 load returns unavailable when getItem throws', () => {
  const storage = createFakeStorage({ failOn: { method: 'getItem' } });
  assert.deepEqual(createTaskStore({ storage }).load(), { status: 'unavailable' });
});

test('FR-13 load returns unavailable when the injected storage throws a SecurityError', () => {
  const storage = {
    getItem() {
      throw new DOMException('denied', 'SecurityError');
    },
  };
  assert.deepEqual(createTaskStore({ storage }).load(), { status: 'unavailable' });
});

test('FR-7 load returns empty when the key is absent', () => {
  const storage = createFakeStorage();
  assert.deepEqual(createTaskStore({ storage }).load(), { status: 'empty' });
});

test('FR-6 load round trips Unicode and combining characters in order', () => {
  const tasks = [
    task({ id: 'a1', title: 'Café 😀' }),
    task({ id: 'b2', title: 'é combining', completed: true }),
  ];
  const { result } = loadFrom(storedDocument(tasks));
  assert.deepEqual(result, { status: 'ok', tasks });
});

test('FR-7 load of an empty tasks array is ok with no tasks', () => {
  assert.deepEqual(loadFrom(storedDocument([])).result, { status: 'ok', tasks: [] });
});

const unreadableCases = [
  ['invalid JSON', '{not json'],
  ['JSON null', 'null'],
  ['JSON number', '42'],
  ['JSON array', '[]'],
  ['wrong version', storedDocument([], 2)],
  ['missing version', JSON.stringify({ tasks: [] })],
  ['tasks not an array', JSON.stringify({ version: 1, tasks: {} })],
  ['entry not an object', storedDocument(['x'])],
  ['entry missing id', storedDocument([{ title: 'a', completed: false }])],
  ['non-string title', storedDocument([task({ title: 5 })])],
  ['non-boolean completed', storedDocument([task({ completed: 'yes' })])],
  ['whitespace-only title', storedDocument([task({ title: '   ' })])],
  ['256 code point title', storedDocument([task({ title: '😀'.repeat(256) })])],
  ['duplicate ids', storedDocument([task(), task({ title: 'other' })])],
  ['id with quote', storedDocument([task({ id: 'a"b' })])],
  ['id with bracket', storedDocument([task({ id: 'a]b' })])],
  ['id with space', storedDocument([task({ id: 'a b' })])],
  ['one bad entry among good ones', storedDocument([task(), task({ id: 'b2', title: '' })])],
];

for (const [name, raw] of unreadableCases) {
  test(`FR-14 NFR-12 load treats ${name} as unreadable and writes nothing`, () => {
    const { storage, result } = loadFrom(raw);
    assert.deepEqual(result, { status: 'unreadable' });
    assert.equal(storage.raw.get(TASKS_KEY), raw);
    assert.deepEqual(storage.calls.map((call) => call.method), ['getItem']);
  });
}

test('NFR-12 load accepts a 255 code point title', () => {
  const title = '😀'.repeat(255);
  assert.deepEqual(loadFrom(storedDocument([task({ title })])).result.tasks[0].title, title);
});

test('NFR-12 load treats __proto__ as a plain string id', () => {
  const { result } = loadFrom(storedDocument([task({ id: '__proto__' }), task({ id: 'b2' })]));
  assert.equal(result.status, 'ok');
  assert.equal(result.tasks[0].id, '__proto__');
  assert.equal(Object.getPrototypeOf(result.tasks[0]), Object.prototype);
});

test('NFR-12 load drops extra properties from tasks', () => {
  const raw = storedDocument([{ ...task(), extra: 'x', note: 1 }]);
  const { result } = loadFrom(raw);
  assert.deepEqual(Object.keys(result.tasks[0]), ['id', 'title', 'completed']);
});

test('FR-6 NFR-4 normal save then load round trips through one data key', () => {
  const storage = createFakeStorage();
  const store = createTaskStore({ storage });
  const tasks = [task(), task({ id: 'b2', title: 'Walk', completed: true })];
  assert.deepEqual(store.save(tasks), { ok: true });
  assert.deepEqual(store.load(), { status: 'ok', tasks });
  assert.deepEqual([...storage.raw.keys()], [TASKS_KEY]);
  assert.equal(JSON.parse(storage.raw.get(TASKS_KEY)).version, 1);
});

test('NFR-3 quota error on save leaves the stored value identical', () => {
  const before = storedDocument([task()]);
  const storage = createFakeStorage({
    initial: { [TASKS_KEY]: before },
    failOn: { method: 'setItem' },
  });
  const store = createTaskStore({ storage });
  assert.deepEqual(store.save([task(), task({ id: 'b2' })]), { ok: false });
  assert.equal(storage.raw.get(TASKS_KEY), before);
});

test('FR-13 save with null storage returns ok false without throwing', () => {
  assert.deepEqual(createTaskStore({ storage: null }).save([task()]), { ok: false });
});

function unreadableStore(raw = '{not json', options = {}) {
  const storage = createFakeStorage({ initial: { [TASKS_KEY]: raw }, ...options });
  const store = createTaskStore({ storage });
  assert.equal(store.load().status, 'unreadable');
  storage.calls.length = 0;
  return { storage, store };
}

test('FR-14 NFR-4 unreadable save backs up the raw value before the main write', () => {
  const { storage, store } = unreadableStore();
  assert.deepEqual(store.save([task()]), { ok: true });
  assert.deepEqual(
    storage.calls.map((call) => `${call.method}:${call.key}`),
    [`getItem:${TASKS_KEY}`, `setItem:${BACKUP_KEY}`, `setItem:${TASKS_KEY}`],
  );
  assert.equal(storage.raw.get(BACKUP_KEY), '{not json');
  assert.equal(JSON.parse(storage.raw.get(TASKS_KEY)).tasks.length, 1);
});

test('FR-14 storage changed between load and save: backup holds the current value', () => {
  const { storage, store } = unreadableStore();
  storage.raw.set(TASKS_KEY, 'changed meanwhile');
  store.save([task()]);
  assert.equal(storage.raw.get(BACKUP_KEY), 'changed meanwhile');
});

test('FR-14 backup failure blocks the main write', () => {
  const { storage, store } = unreadableStore('{not json', {
    failOn: { method: 'setItem', key: BACKUP_KEY },
  });
  assert.deepEqual(store.save([task()]), { ok: false });
  assert.equal(storage.raw.get(TASKS_KEY), '{not json');
  assert.equal(storage.raw.has(BACKUP_KEY), false);
  assert.equal(storage.calls.some((call) => call.method === 'setItem' && call.key === TASKS_KEY), false);
});

test('FR-14 getItem null at save time skips the backup, writes main and leaves unreadable mode', () => {
  const { storage, store } = unreadableStore();
  storage.raw.delete(TASKS_KEY);
  assert.deepEqual(store.save([task()]), { ok: true });
  assert.equal(storage.raw.has(BACKUP_KEY), false);
  storage.calls.length = 0;
  store.save([task(), task({ id: 'b2' })]);
  assert.deepEqual(storage.calls.map((call) => call.method), ['setItem']);
});

test('FR-14 getItem throwing at save time returns ok false and writes nothing', () => {
  const { storage, store } = unreadableStore('{not json', {
    failOn: { method: 'getItem', fromCall: 2 },
  });
  assert.deepEqual(store.save([task()]), { ok: false });
  assert.equal(storage.calls.some((call) => call.method === 'setItem'), false);
  assert.equal(storage.raw.get(TASKS_KEY), '{not json');
});

test('FR-14 main write failure after backup keeps the store unreadable and the value intact', () => {
  const { storage, store } = unreadableStore('{not json', {
    failOn: { method: 'setItem', key: TASKS_KEY },
  });
  assert.deepEqual(store.save([task()]), { ok: false });
  assert.equal(storage.raw.get(TASKS_KEY), '{not json');
  assert.equal(storage.raw.get(BACKUP_KEY), '{not json');
});

test('NFR-4 after a successful write a second save does not write the backup again', () => {
  const { storage, store } = unreadableStore();
  store.save([task()]);
  storage.calls.length = 0;
  store.save([task(), task({ id: 'b2' })]);
  assert.deepEqual(storage.calls.map((call) => `${call.method}:${call.key}`), [`setItem:${TASKS_KEY}`]);
});

test('NFR-4 normal save never touches the backup key', () => {
  const storage = createFakeStorage();
  createTaskStore({ storage }).save([task()]);
  assert.equal(storage.raw.has(BACKUP_KEY), false);
  assert.deepEqual(storage.calls.map((call) => call.method), ['setItem']);
});
