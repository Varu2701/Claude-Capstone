import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createViewFixture } from './helpers/viewFixture.js';
import { createFakeStorage } from './helpers/fakeStorage.js';
import { MESSAGES, tooLongMessage } from '../src/messages.js';
import { MAX_TITLE_LENGTH } from '../src/domain/title.js';
import { SUPPRESS_EMPTY_SUBMIT_MS } from '../src/ui/view.js';

function spyOnAdd(calls) {
  return (controller) => ({
    ...controller,
    add(value) {
      calls.push(value);
      return controller.add(value);
    },
  });
}

function withFixture(options, run) {
  const fixture = createViewFixture(options);
  try {
    run(fixture);
  } finally {
    fixture.cleanup();
  }
}

test('FR-17 the suppression window constant is 500 ms', () => {
  assert.equal(SUPPRESS_EMPTY_SUBMIT_MS, 500);
});

for (const elapsed of [50, 100, 499]) {
  test(`FR-17 empty submit at +${elapsed} ms after a successful add is ignored entirely`, () => {
    const calls = [];
    withFixture({ wrapController: spyOnAdd(calls) }, (f) => {
      f.submit('first');
      f.flush();
      calls.length = 0;
      f.clock.advance(elapsed);
      f.submit('');
      f.flush();
      assert.deepEqual(f.titles(), ['first']);
      assert.equal(f.byId('add-error').textContent, '');
      assert.equal(f.byId('status').textContent, MESSAGES.SM1);
      assert.deepEqual(calls, []);
    });
  });
}

for (const elapsed of [500, 501, 1000]) {
  test(`FR-17 FR-3 empty submit at +${elapsed} ms shows E1`, () => {
    withFixture({}, (f) => {
      f.submit('first');
      f.clock.advance(elapsed);
      f.submit('');
      assert.equal(f.byId('add-error').textContent, MESSAGES.E1);
      assert.deepEqual(f.titles(), ['first']);
    });
  });
}

test('FR-17 submit that is empty after trimming (three spaces) at +499 ms is suppressed and at +500 ms shows E1', () => {
  const calls = [];
  withFixture({ wrapController: spyOnAdd(calls) }, (f) => {
    f.submit('first');
    calls.length = 0;
    f.clock.advance(499);
    f.submit('   ');
    assert.equal(f.byId('add-error').textContent, '');
    assert.equal(f.byId('title-input').value, '   ');
    assert.deepEqual(calls, []);
    f.clock.advance(1);
    f.byId('add-form').requestSubmit();
    assert.equal(f.byId('add-error').textContent, MESSAGES.E1);
  });
});

test('FR-17 FR-3 the first-ever empty submit shows E1', () => {
  withFixture({}, (f) => {
    f.submit('');
    assert.equal(f.byId('add-error').textContent, MESSAGES.E1);
  });
});

test('FR-17 a non-empty submit at +50 ms is a normal add and restarts the window', () => {
  withFixture({}, (f) => {
    f.submit('first');
    f.clock.advance(50);
    f.submit('second');
    assert.deepEqual(f.titles(), ['first', 'second']);
    f.clock.advance(499);
    f.submit('');
    assert.equal(f.byId('add-error').textContent, '');
    f.clock.advance(1);
    f.byId('add-form').requestSubmit();
    assert.equal(f.byId('add-error').textContent, MESSAGES.E1);
  });
});

test('FR-17 a failed add (E3) does not start a window', () => {
  withFixture({ storageOptions: { failOn: { method: 'setItem' } } }, (f) => {
    f.submit('first');
    assert.equal(f.byId('add-error').textContent, MESSAGES.E3);
    f.byId('title-input').value = '';
    f.clock.advance(10);
    f.byId('add-form').requestSubmit();
    assert.equal(f.byId('add-error').textContent, MESSAGES.E1);
  });
});

test('FR-17 rejected adds (E1, E2) do not start a window', () => {
  withFixture({}, (f) => {
    f.submit('');
    f.clock.advance(10);
    f.submit('');
    assert.equal(f.byId('add-error').textContent, MESSAGES.E1);
    f.submit('c'.repeat(MAX_TITLE_LENGTH + 1));
    assert.equal(f.byId('add-error').textContent, tooLongMessage(MAX_TITLE_LENGTH));
    f.clock.advance(10);
    f.submit('');
    assert.equal(f.byId('add-error').textContent, MESSAGES.E1);
  });
});

test('FR-17 an ignored submit at +100 ms does not restart the window', () => {
  withFixture({}, (f) => {
    f.submit('first');
    f.clock.advance(100);
    f.submit('');
    assert.equal(f.byId('add-error').textContent, '');
    f.clock.advance(400);
    f.byId('add-form').requestSubmit();
    assert.equal(f.byId('add-error').textContent, MESSAGES.E1);
  });
});

test('FR-1 FR-17 Enter plus click dispatched synchronously give one task, no E1, one SM1', () => {
  const calls = [];
  withFixture({ wrapController: spyOnAdd(calls) }, (f) => {
    f.byId('title-input').value = 'double';
    f.byId('add-form').requestSubmit();
    f.byId('add-form').querySelector('button[type="submit"]').click();
    f.flush();
    assert.deepEqual(f.titles(), ['double']);
    assert.equal(f.byId('add-error').textContent, '');
    assert.equal(f.byId('status').textContent, MESSAGES.SM1);
    assert.deepEqual(calls, ['double']);
  });
});

test('FR-17 suppression uses the controller storage only once (stored list has one task)', () => {
  const storage = createFakeStorage();
  withFixture({ storage }, (f) => {
    f.submit('only');
    f.submit('');
    assert.equal(storage.calls.filter((call) => call.method === 'setItem').length, 1);
  });
});
