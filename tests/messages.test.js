import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MESSAGES, tooLongMessage } from '../src/messages.js';

test('FR-3 FR-13 FR-14 FR-15 FR-16 message texts match requirements exactly', () => {
  assert.deepEqual({ ...MESSAGES }, {
    E1: 'Task title is required.',
    E3: 'Unable to save the task. Please try again.',
    E4: 'Saved tasks could not be read. Your stored data has not been changed.',
    E5: 'Storage is unavailable, so tasks cannot be saved in this browser.',
    SM1: 'Task added',
    SM2: 'Task updated',
    SM3: 'Task marked completed',
    SM4: 'Task marked pending',
    SM5: 'Task deleted',
    F1: 'This app must be opened through a web server. Run npm start.',
  });
});

test('FR-3 tooLongMessage(255) equals E2 exactly', () => {
  assert.equal(tooLongMessage(255), 'Task title must be 255 characters or fewer.');
});

test('FR-3 tooLongMessage uses the given limit', () => {
  assert.equal(tooLongMessage(7), 'Task title must be 7 characters or fewer.');
});

test('NFR-8 messages object is frozen', () => {
  assert.equal(Object.isFrozen(MESSAGES), true);
  assert.throws(() => {
    MESSAGES.E1 = 'changed';
  }, TypeError);
});

test('FR-3 messages.js holds no numeric limit', () => {
  const source = readFileSync(new URL('../src/messages.js', import.meta.url), 'utf8');
  assert.equal(source.includes('255'), false);
});
