import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTodoController } from '../src/controller/todoController.js';
import { createTaskStore, TASKS_KEY, BACKUP_KEY } from '../src/storage/taskStore.js';
import { MESSAGES, tooLongMessage } from '../src/messages.js';
import { MAX_TITLE_LENGTH } from '../src/domain/title.js';
import { createFakeStorage } from './helpers/fakeStorage.js';

function counterIds() {
  let next = 0;
  return () => `id${(next += 1)}`;
}

function setup({ storage = createFakeStorage(), ids = counterIds() } = {}) {
  const realStore = createTaskStore({ storage });
  const saveCalls = [];
  const store = {
    load: () => realStore.load(),
    save(tasks) {
      saveCalls.push(tasks);
      return realStore.save(tasks);
    },
  };
  const controller = createTodoController({ store, newId: ids });
  return { controller, storage, saveCalls };
}

function storedTasks(storage) {
  return JSON.parse(storage.raw.get(TASKS_KEY)).tasks;
}

function seeded(titles, options = {}) {
  const tasks = titles.map((title, index) => ({ id: `s${index}`, title, completed: false }));
  const storage = createFakeStorage({
    initial: { [TASKS_KEY]: JSON.stringify({ version: 1, tasks }) },
    ...options,
  });
  return setup({ storage });
}

function failingSetup(titles) {
  const tasks = titles.map((title, index) => ({ id: `s${index}`, title, completed: false }));
  const raw = JSON.stringify({ version: 1, tasks });
  const storage = createFakeStorage({ initial: { [TASKS_KEY]: raw } });
  const context = setup({ storage });
  storage.setItem = () => {
    throw new Error('quota');
  };
  return { ...context, raw };
}

test('FR-7 empty storage starts with an empty normal list and no messages', () => {
  const { controller } = setup();
  const state = controller.getSnapshot();
  assert.deepEqual(state, {
    tasks: [],
    mode: 'normal',
    storageMessage: null,
    addError: null,
    listError: null,
    edit: null,
    announcement: null,
  });
});

test('FR-6 stored tasks load in stored order', () => {
  const { controller } = seeded(['one', 'two']);
  assert.deepEqual(controller.getSnapshot().tasks.map((task) => task.title), ['one', 'two']);
});

test('FR-1 FR-4 add success stores, clears errors and announces SM1', () => {
  const { controller, storage } = setup();
  const outcome = controller.add('  Buy milk  ');
  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.snapshot.tasks, [{ id: 'id1', title: 'Buy milk', completed: false }]);
  assert.equal(outcome.snapshot.addError, null);
  assert.deepEqual(outcome.snapshot.announcement, { seq: 1, text: MESSAGES.SM1 });
  assert.deepEqual(storedTasks(storage), outcome.snapshot.tasks);
});

test('FR-3 add rejects empty with E1 and does not save', () => {
  const { controller, saveCalls } = setup();
  const outcome = controller.add('   ');
  assert.equal(outcome.ok, false);
  assert.equal(outcome.snapshot.addError, MESSAGES.E1);
  assert.deepEqual(outcome.snapshot.tasks, []);
  assert.equal(outcome.snapshot.announcement, null);
  assert.equal(saveCalls.length, 0);
});

test('FR-3 add rejects 256 code points with E2 and accepts 255', () => {
  const { controller, saveCalls } = setup();
  const rejected = controller.add('a'.repeat(MAX_TITLE_LENGTH + 1));
  assert.equal(rejected.snapshot.addError, tooLongMessage(MAX_TITLE_LENGTH));
  assert.equal(saveCalls.length, 0);
  assert.equal(controller.add('a'.repeat(MAX_TITLE_LENGTH)).ok, true);
});

test('FR-13 NFR-3 failed add keeps tasks, shows E3 and writes nothing', () => {
  const storage = createFakeStorage({ failOn: { method: 'setItem' } });
  const { controller } = setup({ storage });
  const failed = controller.add('Buy milk');
  assert.equal(failed.ok, false);
  assert.equal(failed.snapshot.addError, MESSAGES.E3);
  assert.deepEqual(failed.snapshot.tasks, []);
  assert.equal(failed.snapshot.announcement, null);
  assert.equal(storage.raw.has(TASKS_KEY), false);
});

test('FR-13 retry after a failed add succeeds on the same controller', () => {
  const storage = createFakeStorage();
  const { controller } = setup({ storage });
  const originalSetItem = storage.setItem;
  storage.setItem = () => {
    throw new Error('quota');
  };
  assert.equal(controller.add('Buy milk').snapshot.addError, MESSAGES.E3);
  storage.setItem = originalSetItem;
  const retry = controller.add('Buy milk');
  assert.equal(retry.ok, true);
  assert.equal(retry.snapshot.addError, null);
  assert.equal(retry.snapshot.tasks.length, 1);
});

test('FR-5 FR-15 toggle announces SM3 then SM4 and stores the change', () => {
  const { controller, storage } = seeded(['one']);
  const done = controller.toggle('s0');
  assert.equal(done.snapshot.tasks[0].completed, true);
  assert.equal(done.snapshot.announcement.text, MESSAGES.SM3);
  assert.equal(storedTasks(storage)[0].completed, true);
  const pending = controller.toggle('s0');
  assert.equal(pending.snapshot.tasks[0].completed, false);
  assert.equal(pending.snapshot.announcement.text, MESSAGES.SM4);
});

test('FR-12 FR-13 failed toggle reverts, sets E3 in listError and keeps stored value', () => {
  const { controller, raw, storage } = failingSetup(['one']);
  const outcome = controller.toggle('s0');
  assert.equal(outcome.ok, false);
  assert.equal(outcome.snapshot.tasks[0].completed, false);
  assert.equal(outcome.snapshot.listError, MESSAGES.E3);
  assert.equal(outcome.snapshot.addError, null);
  assert.equal(outcome.snapshot.announcement, null);
  assert.equal(storage.raw.get(TASKS_KEY), raw);
});

test('FR-8 remove success deletes only the target and announces SM5', () => {
  const { controller, storage } = seeded(['same', 'same']);
  const outcome = controller.remove('s0');
  assert.deepEqual(outcome.snapshot.tasks.map((task) => task.id), ['s1']);
  assert.equal(outcome.snapshot.announcement.text, MESSAGES.SM5);
  assert.deepEqual(storedTasks(storage).map((task) => task.id), ['s1']);
});

test('FR-12 FR-13 failed remove keeps the task, sets E3 in listError', () => {
  const { controller, raw, storage } = failingSetup(['one']);
  const outcome = controller.remove('s0');
  assert.equal(outcome.ok, false);
  assert.equal(outcome.snapshot.tasks.length, 1);
  assert.equal(outcome.snapshot.listError, MESSAGES.E3);
  assert.equal(outcome.snapshot.announcement, null);
  assert.equal(storage.raw.get(TASKS_KEY), raw);
});

test('FR-13 a later successful action clears the list E3', () => {
  const storage = createFakeStorage({
    initial: { [TASKS_KEY]: JSON.stringify({ version: 1, tasks: [{ id: 's0', title: 'a', completed: false }] }) },
  });
  const { controller } = setup({ storage });
  const originalSetItem = storage.setItem;
  storage.setItem = () => {
    throw new Error('quota');
  };
  assert.equal(controller.toggle('s0').snapshot.listError, MESSAGES.E3);
  storage.setItem = originalSetItem;
  assert.equal(controller.toggle('s0').snapshot.listError, null);
});

test('FR-8 toggle or remove of an unknown id is a no-op without save', () => {
  const { controller, saveCalls } = seeded(['one']);
  assert.equal(controller.toggle('nope').ok, false);
  assert.equal(controller.remove('nope').ok, false);
  assert.equal(saveCalls.length, 0);
  assert.equal(controller.getSnapshot().tasks.length, 1);
});

test('FR-14 E4: unreadable load shows empty list and E4 and leaves the stored value untouched', () => {
  const storage = createFakeStorage({ initial: { [TASKS_KEY]: '{not json' } });
  const { controller } = setup({ storage });
  const state = controller.getSnapshot();
  assert.deepEqual(state.tasks, []);
  assert.equal(state.mode, 'unreadable');
  assert.equal(state.storageMessage, MESSAGES.E4);
  assert.equal(storage.raw.get(TASKS_KEY), '{not json');
  assert.deepEqual(storage.calls.map((call) => call.method), ['getItem']);
});

test('FR-14 first successful save from unreadable returns to normal, clears E4 and keeps a backup', () => {
  const storage = createFakeStorage({ initial: { [TASKS_KEY]: '{not json' } });
  const { controller } = setup({ storage });
  const outcome = controller.add('Fresh');
  assert.equal(outcome.ok, true);
  assert.equal(outcome.snapshot.mode, 'normal');
  assert.equal(outcome.snapshot.storageMessage, null);
  assert.equal(storage.raw.get(BACKUP_KEY), '{not json');
});

test('FR-14 failed backup shows E3 with E4, mode stays unreadable and nothing is written', () => {
  const storage = createFakeStorage({
    initial: { [TASKS_KEY]: '{not json' },
    failOn: { method: 'setItem', key: BACKUP_KEY },
  });
  const { controller } = setup({ storage });
  const outcome = controller.add('Fresh');
  assert.equal(outcome.ok, false);
  assert.equal(outcome.snapshot.addError, MESSAGES.E3);
  assert.equal(outcome.snapshot.storageMessage, MESSAGES.E4);
  assert.equal(outcome.snapshot.mode, 'unreadable');
  assert.equal(storage.raw.get(TASKS_KEY), '{not json');
});

test('FR-13 E5: unavailable storage runs in memory with no save call and E5 stays', () => {
  const { controller, saveCalls } = setup({ storage: null });
  assert.equal(controller.getSnapshot().mode, 'memory');
  assert.equal(controller.getSnapshot().storageMessage, MESSAGES.E5);
  const afterAdd = controller.add('one');
  assert.equal(afterAdd.ok, true);
  assert.deepEqual(afterAdd.snapshot.announcement, { seq: 1, text: MESSAGES.SM1 });
  assert.equal(afterAdd.snapshot.storageMessage, MESSAGES.E5);
  assert.equal(afterAdd.snapshot.mode, 'memory');
  controller.add('two');
  controller.toggle('id1');
  const afterRemove = controller.remove('id2');
  assert.deepEqual(afterRemove.snapshot.tasks, [{ id: 'id1', title: 'one', completed: true }]);
  assert.equal(afterRemove.snapshot.storageMessage, MESSAGES.E5);
  assert.equal(afterRemove.snapshot.mode, 'memory');
  assert.equal(saveCalls.length, 0);
});

test('NFR-3 mutating a snapshot does not change controller state', () => {
  const { controller } = seeded(['one']);
  const first = controller.getSnapshot();
  first.tasks[0].title = 'hacked';
  first.tasks.push({ id: 'x', title: 'x', completed: false });
  controller.startEdit('s0');
  const withEdit = controller.getSnapshot();
  withEdit.edit.draft = 'hacked';
  assert.deepEqual(controller.getSnapshot().tasks, [{ id: 's0', title: 'one', completed: false }]);
  assert.equal(controller.getSnapshot().edit.draft, 'one');
});

test('FR-8 FR-10 FR-11 edit success keeps position and completed, announces SM2', () => {
  const { controller, storage } = seeded(['one', 'two', 'three']);
  controller.toggle('s1');
  controller.startEdit('s1');
  controller.updateDraft('  second  ');
  const outcome = controller.saveEdit();
  assert.equal(outcome.ok, true);
  assert.deepEqual(outcome.snapshot.tasks[1], { id: 's1', title: 'second', completed: true });
  assert.deepEqual(outcome.snapshot.tasks.map((task) => task.id), ['s0', 's1', 's2']);
  assert.equal(outcome.snapshot.edit, null);
  assert.equal(outcome.snapshot.announcement.text, MESSAGES.SM2);
  assert.equal(storedTasks(storage)[1].title, 'second');
});

test('FR-10 invalid edit keeps draft, shows E1 or E2 in edit.error and keeps stored title', () => {
  const { controller, saveCalls } = seeded(['one']);
  controller.startEdit('s0');
  controller.updateDraft('   ');
  const empty = controller.saveEdit();
  assert.equal(empty.ok, false);
  assert.deepEqual(empty.snapshot.edit, { id: 's0', draft: '   ', error: MESSAGES.E1 });
  controller.updateDraft('a'.repeat(MAX_TITLE_LENGTH + 1));
  const tooLong = controller.saveEdit();
  assert.equal(tooLong.snapshot.edit.error, tooLongMessage(MAX_TITLE_LENGTH));
  assert.equal(tooLong.snapshot.edit.draft.length, MAX_TITLE_LENGTH + 1);
  assert.equal(tooLong.snapshot.tasks[0].title, 'one');
  assert.equal(tooLong.snapshot.announcement, null);
  assert.equal(saveCalls.length, 0);
  controller.updateDraft('a'.repeat(MAX_TITLE_LENGTH));
  assert.equal(controller.saveEdit().ok, true);
});

test('FR-13 edit write failure keeps edit open with E3 in edit.error and stored value', () => {
  const { controller, raw, storage } = failingSetup(['one']);
  controller.startEdit('s0');
  controller.updateDraft('changed');
  const outcome = controller.saveEdit();
  assert.equal(outcome.ok, false);
  assert.deepEqual(outcome.snapshot.edit, { id: 's0', draft: 'changed', error: MESSAGES.E3 });
  assert.equal(outcome.snapshot.tasks[0].title, 'one');
  assert.equal(outcome.snapshot.announcement, null);
  assert.equal(storage.raw.get(TASKS_KEY), raw);
});

test('FR-10 unchanged title after trim closes edit without save, announcement or E3, even with failing storage', () => {
  const { controller, saveCalls } = failingSetup(['one']);
  controller.startEdit('s0');
  controller.updateDraft('  one  ');
  const outcome = controller.saveEdit();
  assert.equal(outcome.ok, true);
  assert.equal(outcome.snapshot.edit, null);
  assert.equal(outcome.snapshot.announcement, null);
  assert.equal(outcome.snapshot.listError, null);
  assert.equal(outcome.snapshot.addError, null);
  assert.equal(saveCalls.length, 0);
});

test('FR-11 one edit at a time: second startEdit discards the first draft', () => {
  const { controller } = seeded(['one', 'two']);
  controller.startEdit('s0');
  controller.updateDraft('draft one');
  const outcome = controller.startEdit('s1');
  assert.deepEqual(outcome.snapshot.edit, { id: 's1', draft: 'two', error: null });
});

test('FR-11 remove of the edited row clears edit', () => {
  const { controller } = seeded(['one', 'two']);
  controller.startEdit('s0');
  const outcome = controller.remove('s0');
  assert.equal(outcome.snapshot.edit, null);
  assert.equal(outcome.snapshot.announcement.text, MESSAGES.SM5);
});

test('FR-11 toggle or remove of another row keeps the draft', () => {
  const { controller } = seeded(['one', 'two', 'three']);
  controller.startEdit('s0');
  controller.updateDraft('my draft');
  controller.toggle('s1');
  const outcome = controller.remove('s2');
  assert.deepEqual(outcome.snapshot.edit, { id: 's0', draft: 'my draft', error: null });
});

test('FR-11 cancelEdit restores state with no announcement and no save', () => {
  const { controller, saveCalls } = seeded(['one']);
  controller.startEdit('s0');
  controller.updateDraft('changed');
  const outcome = controller.cancelEdit();
  assert.equal(outcome.ok, true);
  assert.equal(outcome.snapshot.edit, null);
  assert.equal(outcome.snapshot.tasks[0].title, 'one');
  assert.equal(outcome.snapshot.announcement, null);
  assert.equal(saveCalls.length, 0);
});

test('FR-15 announcement seq increases so identical consecutive texts differ', () => {
  const { controller } = setup();
  const first = controller.add('a').snapshot.announcement;
  const second = controller.add('b').snapshot.announcement;
  assert.equal(first.text, second.text);
  assert.ok(second.seq > first.seq);
});

test('FR-15 announcement is absent after E1, E3 and cancel following a success', () => {
  const { controller } = setup();
  controller.add('a');
  assert.equal(controller.add('').snapshot.announcement, null);
  controller.startEdit('id1');
  assert.equal(controller.cancelEdit().snapshot.announcement, null);
});

test('FR-15 startEdit and updateDraft on missing targets return ok false', () => {
  const { controller } = seeded(['one']);
  assert.equal(controller.startEdit('nope').ok, false);
  assert.equal(controller.updateDraft('x').ok, false);
  assert.equal(controller.saveEdit().ok, false);
});
