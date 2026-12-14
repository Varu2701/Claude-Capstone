import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createViewFixture } from './helpers/viewFixture.js';
import { MESSAGES } from '../src/messages.js';

const CONTROL_SELECTOR = 'input, button, select, textarea, a[href]';

function accessibleName(document, control) {
  const label = control.getAttribute('aria-label');
  if (label !== null && label.trim() !== '') {
    return label.trim();
  }
  if (control.id) {
    const explicit = Array.from(document.querySelectorAll('label')).find((node) => node.htmlFor === control.id);
    if (explicit) {
      return explicit.textContent.trim();
    }
  }
  return control.tagName === 'BUTTON' ? control.textContent.trim() : '';
}

function withFixture(run, options) {
  const fixture = createViewFixture(options);
  try {
    run(fixture);
  } finally {
    fixture.cleanup();
  }
}

function startEdit(fixture, text) {
  fixture.roleOf(fixture.rows()[0], 'edit').click();
  const input = fixture.roleOf(fixture.rows()[0], 'editInput');
  input.value = text;
  input.dispatchEvent(new fixture.window.Event('input', { bubbles: true }));
  return input;
}

test('NFR-6 NFR-7 every interactive control has a non-empty accessible name (list and edit modes)', () => {
  withFixture((fixture) => {
    fixture.submit('Buy milk');
    fixture.submit('Walk dog');
    const checkNames = () => {
      const controls = Array.from(fixture.document.querySelectorAll(CONTROL_SELECTOR));
      assert.ok(controls.length >= 8);
      for (const control of controls) {
        assert.notEqual(accessibleName(fixture.document, control), '', control.outerHTML);
      }
    };
    checkNames();
    startEdit(fixture, 'Buy oat milk');
    checkNames();
  });
});

test('NFR-6 accessible names of the row controls and hidden state text (pending for human confirmation)', () => {
  withFixture((fixture) => {
    fixture.submit('Buy milk');
    const row = fixture.rows()[0];
    assert.equal(fixture.roleOf(row, 'checkbox').getAttribute('aria-label'), 'Complete: Buy milk');
    assert.equal(fixture.roleOf(row, 'edit').getAttribute('aria-label'), 'Edit: Buy milk');
    assert.equal(fixture.roleOf(row, 'delete').getAttribute('aria-label'), 'Delete: Buy milk');
    assert.equal(row.querySelector('.visually-hidden').textContent, 'Pending');
    fixture.roleOf(row, 'checkbox').click();
    assert.equal(fixture.rows()[0].querySelector('.visually-hidden').textContent, 'Completed');
    startEdit(fixture, 'x');
    assert.equal(fixture.roleOf(fixture.rows()[0], 'editInput').getAttribute('aria-label'), 'Edit title: Buy milk');
  });
});

test('NFR-8 aria-describedby of every input points to existing alert regions', () => {
  withFixture((fixture) => {
    fixture.submit('Buy milk');
    startEdit(fixture, 'Buy oat milk');
    const inputs = Array.from(fixture.document.querySelectorAll('input[type="text"]'));
    assert.equal(inputs.length, 2);
    for (const input of inputs) {
      const ids = (input.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
      assert.ok(ids.length >= 1);
      for (const id of ids) {
        const region = fixture.document.getElementById(id);
        assert.ok(region, `region ${id} exists`);
        assert.equal(region.getAttribute('role'), 'alert');
      }
    }
    const ids = Array.from(fixture.document.querySelectorAll('[id]')).map((node) => node.id);
    assert.equal(new Set(ids).size, ids.length);
  });
});

test('NFR-8 FR-3 aria-invalid is set on a rejected add input and removed after a successful add', () => {
  withFixture((fixture) => {
    const input = fixture.byId('title-input');
    fixture.submit('   ');
    assert.equal(input.getAttribute('aria-invalid'), 'true');
    assert.equal(fixture.byId('add-error').textContent, MESSAGES.E1);
    fixture.submit('Valid');
    assert.equal(input.hasAttribute('aria-invalid'), false);
  });
});

test('NFR-8 FR-10 aria-invalid is set on a rejected edit input and absent after a valid save', () => {
  withFixture((fixture) => {
    fixture.submit('Buy milk');
    startEdit(fixture, '   ');
    fixture.roleOf(fixture.rows()[0], 'save').click();
    const rejected = fixture.roleOf(fixture.rows()[0], 'editInput');
    assert.equal(rejected.getAttribute('aria-invalid'), 'true');
    assert.equal(fixture.byId('edit-error').textContent, MESSAGES.E1);
    rejected.value = 'Fixed';
    rejected.dispatchEvent(new fixture.window.Event('input', { bubbles: true }));
    fixture.roleOf(fixture.rows()[0], 'save').click();
    assert.equal(fixture.document.querySelector('[aria-invalid]'), null);
    assert.deepEqual(fixture.titles(), ['Fixed']);
  });
});

test('NFR-6 error regions are role=alert and the status region is polite and never assertive', () => {
  withFixture((fixture) => {
    for (const id of ['add-error', 'storage-status', 'list-status']) {
      assert.equal(fixture.byId(id).getAttribute('role'), 'alert', id);
    }
    fixture.submit('Buy milk');
    startEdit(fixture, '');
    fixture.roleOf(fixture.rows()[0], 'save').click();
    assert.equal(fixture.byId('edit-error').getAttribute('role'), 'alert');
    const status = fixture.byId('status');
    assert.equal(status.getAttribute('role'), 'status');
    assert.equal(status.getAttribute('aria-live'), 'polite');
    assert.equal(fixture.document.querySelector('[aria-live="assertive"]'), null);
  });
});

test('NFR-7 no element has a tabindex greater than 0', () => {
  withFixture((fixture) => {
    fixture.submit('Buy milk');
    startEdit(fixture, 'x');
    const positive = Array.from(fixture.document.querySelectorAll('[tabindex]')).filter(
      (element) => Number(element.getAttribute('tabindex')) > 0,
    );
    assert.deepEqual(positive, []);
  });
});

test('FR-15 NFR-6 status text never contains the task title', () => {
  withFixture((fixture) => {
    const title = 'Secret-looking title 42';
    const seen = [];
    const record = () => seen.push(fixture.byId('status').textContent);
    fixture.submit(title);
    fixture.flush();
    record();
    fixture.roleOf(fixture.rows()[0], 'checkbox').click();
    fixture.flush();
    record();
    startEdit(fixture, `${title} edited`);
    fixture.roleOf(fixture.rows()[0], 'save').click();
    fixture.flush();
    record();
    fixture.roleOf(fixture.rows()[0], 'delete').click();
    fixture.flush();
    record();
    assert.deepEqual(seen, [MESSAGES.SM1, MESSAGES.SM3, MESSAGES.SM2, MESSAGES.SM5]);
    for (const text of seen) {
      assert.equal(text.includes('Secret-looking'), false);
    }
  });
});
