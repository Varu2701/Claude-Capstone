import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createIdGenerator, isValidId } from '../src/domain/ids.js';

const CHARSET = /^[A-Za-z0-9_-]{1,64}$/;
const frozenNow = () => 1_700_000_000_000;
const fixedRandom = () => 0.5;

test('FR-4 randomUUID path returns the fake crypto value and matches the charset', () => {
  const crypto = { randomUUID: () => '123e4567-e89b-12d3-a456-426614174000' };
  const id = createIdGenerator({ crypto, now: frozenNow, random: fixedRandom })();
  assert.equal(id, '123e4567-e89b-12d3-a456-426614174000');
  assert.match(id, CHARSET);
});

test('NFR-9 fallback path without crypto matches the charset', () => {
  const id = createIdGenerator({ crypto: undefined, now: frozenNow, random: fixedRandom })();
  assert.match(id, CHARSET);
});

test('NFR-9 fallback path when crypto lacks randomUUID matches the charset', () => {
  const id = createIdGenerator({ crypto: {}, now: frozenNow, random: Math.random })();
  assert.match(id, CHARSET);
});

test('FR-4 fallback handles random() returning 0 and 0.999...', () => {
  for (const value of [0, 0.9999999999]) {
    const id = createIdGenerator({ crypto: null, now: frozenNow, random: () => value })();
    assert.match(id, CHARSET);
  }
});

test('FR-4 1,000 fallback ids with a frozen clock and fixed random are unique', () => {
  const newId = createIdGenerator({ crypto: null, now: frozenNow, random: fixedRandom });
  const ids = new Set(Array.from({ length: 1000 }, () => newId()));
  assert.equal(ids.size, 1000);
});

test('NFR-12 isValidId rejects unsafe or malformed ids', () => {
  for (const id of ['a"b', 'a]b', 'a b', '', 'a'.repeat(65), null, undefined, 5, {}, 'a.b', 'a/b']) {
    assert.equal(isValidId(id), false, String(id));
  }
});

test('NFR-12 isValidId accepts 64 characters, 1 character and __proto__ as plain text', () => {
  assert.equal(isValidId('a'.repeat(64)), true);
  assert.equal(isValidId('a'), true);
  assert.equal(isValidId('__proto__'), true);
  assert.equal(isValidId('Az09_-'), true);
});
