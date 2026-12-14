import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const checklist = readFileSync(new URL('./manual/checklist.md', import.meta.url), 'utf8');

for (const id of ['NFR-5', 'NFR-6', 'NFR-7', 'NFR-9', 'FR-9', 'FR-17']) {
  test(`${id} the manual checklist covers ${id}`, () => {
    assert.match(checklist, new RegExp(`\\b${id}\\b`));
  });
}

test('FR-1 to FR-17 each have a smoke step with an expected result', () => {
  for (let number = 1; number <= 17; number += 1) {
    const row = checklist.split('\n').find((line) => line.startsWith(`| 6.${number} | FR-${number} |`));
    assert.ok(row, `smoke step for FR-${number}`);
    assert.ok(row.split('|')[4].trim().length > 0, `expected result for FR-${number}`);
  }
});

test('FR-17 the double-click steps include the empty click after one second', () => {
  assert.match(checklist, /Wait one second, then click Add Task with the input empty/);
});

test('NFR-9 result tables list eight browser versions and leave results as Not Found', () => {
  const browserRows = checklist.split('\n').filter((line) => /^\| (Chrome|Edge|Firefox|Safari), (latest|previous) \|/.test(line));
  assert.equal(browserRows.length, 8);
  for (const row of browserRows) {
    assert.equal(row.includes('Not Found'), true);
  }
});
