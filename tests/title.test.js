import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_TITLE_LENGTH, validateTitle, isValidStoredTitle } from '../src/domain/title.js';
import { MESSAGES } from '../src/messages.js';

const E2_TEXT = 'Task title must be 255 characters or fewer.';

test('FR-3 MAX_TITLE_LENGTH is 255', () => {
  assert.equal(MAX_TITLE_LENGTH, 255);
});

test('FR-2 valid title is accepted unchanged', () => {
  assert.deepEqual(validateTitle('Complete Java revision'), { ok: true, title: 'Complete Java revision' });
});

test('FR-3 length boundaries 1, 254, 255 accepted and 256 rejected', () => {
  for (const length of [1, 254, 255]) {
    assert.deepEqual(validateTitle('a'.repeat(length)), { ok: true, title: 'a'.repeat(length) });
  }
  assert.deepEqual(validateTitle('a'.repeat(256)), { ok: false, error: E2_TEXT, reason: 'tooLong' });
});

test('FR-3 empty and whitespace-only titles give E1 with reason empty', () => {
  for (const raw of ['', '   ', '\t', '\n', ' \t\n ']) {
    assert.deepEqual(validateTitle(raw), { ok: false, error: MESSAGES.E1, reason: 'empty' });
  }
  assert.equal(MESSAGES.E1, 'Task title is required.');
});

test('FR-3 255 emoji accepted and 256 emoji rejected (code points)', () => {
  assert.equal(validateTitle('😀'.repeat(255)).ok, true);
  const result = validateTitle('😀'.repeat(256));
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'tooLong');
});

test('NFR-1 script text is accepted unchanged', () => {
  const text = '<script>alert(1)</script>';
  assert.deepEqual(validateTitle(text), { ok: true, title: text });
});

test('FR-10 combining characters count as separate code points', () => {
  const combining = 'e\u0301'.repeat(127);
  assert.equal(validateTitle(combining).ok, true);
  assert.equal(validateTitle('e\u0301'.repeat(128)).reason, 'tooLong');
});

test('FR-3 U+200B-only title is accepted (trim semantics, DR-32 note)', () => {
  assert.deepEqual(validateTitle('\u200B'), { ok: true, title: '\u200B' });
});

test('FR-2 title is trimmed in the output', () => {
  assert.deepEqual(validateTitle('  Buy milk \n'), { ok: true, title: 'Buy milk' });
});

test('FR-3 whitespace around 255 characters is not counted', () => {
  assert.equal(validateTitle(`  ${'a'.repeat(255)}  `).ok, true);
});

test('NFR-12 non-string input is rejected without throwing', () => {
  for (const raw of [null, 42, undefined, {}, ['a']]) {
    assert.deepEqual(validateTitle(raw), { ok: false, error: MESSAGES.E1, reason: 'empty' });
  }
});

test('FR-3 E2 text is exact and contains the limit', () => {
  const result = validateTitle('a'.repeat(256));
  assert.equal(result.error, E2_TEXT);
  assert.ok(result.error.includes(String(MAX_TITLE_LENGTH)));
});

test('NFR-12 isValidStoredTitle accepts 255 and rejects blank, over-limit and non-strings', () => {
  assert.equal(isValidStoredTitle('a'.repeat(255)), true);
  assert.equal(isValidStoredTitle('a'.repeat(256)), false);
  assert.equal(isValidStoredTitle('😀'.repeat(255)), true);
  assert.equal(isValidStoredTitle('😀'.repeat(256)), false);
  assert.equal(isValidStoredTitle('   '), false);
  assert.equal(isValidStoredTitle(''), false);
  for (const raw of [null, 42, undefined, {}]) {
    assert.equal(isValidStoredTitle(raw), false);
  }
});
