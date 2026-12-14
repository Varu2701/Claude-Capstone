import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addTask, toggleTask, editTitle, deleteTask } from '../src/domain/tasks.js';

function idSource(...ids) {
  let index = 0;
  return () => ids[index++];
}

function deepFreeze(tasks) {
  tasks.forEach((task) => Object.freeze(task));
  return Object.freeze(tasks);
}

test('FR-2 FR-4 add appends a pending task to an empty list', () => {
  assert.deepEqual(addTask([], 'First', idSource('a')), [{ id: 'a', title: 'First', completed: false }]);
});

test('FR-5 add appends second item after the first', () => {
  const first = addTask([], 'One', idSource('a'));
  const second = addTask(first, 'Two', idSource('b'));
  assert.deepEqual(second.map((task) => task.id), ['a', 'b']);
});

test('FR-4 duplicate titles get distinct ids', () => {
  const ids = idSource('a', 'b');
  const tasks = addTask(addTask([], 'Same', ids), 'Same', ids);
  assert.equal(tasks.length, 2);
  assert.notEqual(tasks[0].id, tasks[1].id);
});

test('FR-8 toggle twice returns the original', () => {
  const original = [{ id: 'a', title: 'A', completed: false }, { id: 'b', title: 'B', completed: true }];
  const once = toggleTask(original, 'a');
  assert.equal(once[0].completed, true);
  assert.deepEqual(toggleTask(once, 'a'), original);
});

test('FR-10 FR-11 edit keeps position and completed', () => {
  const tasks = [
    { id: 'a', title: 'A', completed: false },
    { id: 'b', title: 'B', completed: true },
    { id: 'c', title: 'C', completed: false },
  ];
  assert.deepEqual(editTitle(tasks, 'b', 'B2'), [
    { id: 'a', title: 'A', completed: false },
    { id: 'b', title: 'B2', completed: true },
    { id: 'c', title: 'C', completed: false },
  ]);
});

test('FR-12 delete removes only the targeted id of two identical titles', () => {
  const tasks = [{ id: 'a', title: 'Same', completed: false }, { id: 'b', title: 'Same', completed: false }];
  assert.deepEqual(deleteTask(tasks, 'b'), [{ id: 'a', title: 'Same', completed: false }]);
});

test('FR-8 FR-12 unknown id returns an equal array without throwing', () => {
  const tasks = [{ id: 'a', title: 'A', completed: false }];
  for (const result of [toggleTask(tasks, 'zz'), editTitle(tasks, 'zz', 'X'), deleteTask(tasks, 'zz')]) {
    assert.deepEqual(result, tasks);
    assert.notEqual(result, tasks);
  }
});

test('FR-2 domain functions never mutate frozen input', () => {
  const tasks = deepFreeze([{ id: 'a', title: 'A', completed: false }]);
  const copy = structuredClone(tasks);
  addTask(tasks, 'B', idSource('b'));
  toggleTask(tasks, 'a');
  editTitle(tasks, 'a', 'Z');
  deleteTask(tasks, 'a');
  assert.deepEqual(tasks, copy);
});

test('FR-8 results do not share task objects with the input', () => {
  const tasks = [{ id: 'a', title: 'A', completed: false }];
  for (const result of [toggleTask(tasks, 'x'), editTitle(tasks, 'x', 'Q'), deleteTask(tasks, 'x')]) {
    assert.notEqual(result[0], tasks[0]);
  }
});
