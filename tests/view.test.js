import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withViewFixture } from './helpers/viewFixture.js';
import { createFakeStorage } from './helpers/fakeStorage.js';
import { MESSAGES, tooLongMessage } from '../src/messages.js';
import { MAX_TITLE_LENGTH } from '../src/domain/title.js';
import { TASKS_KEY } from '../src/storage/taskStore.js';

function togglingStorage() {
  const inner = createFakeStorage();
  const control = { fail: false };
  const storage = {
    getItem: (key) => inner.getItem(key),
    setItem(key, value) {
      if (control.fail) {
        throw new Error('quota');
      }
      inner.setItem(key, value);
    },
    removeItem: (key) => inner.removeItem(key),
    raw: inner.raw,
  };
  return { storage, control };
}

function storedTitles(storage) {
  return JSON.parse(storage.raw.get(TASKS_KEY)).tasks.map((task) => task.title);
}

test('NFR-1 markup in titles renders as text, never as elements', () => {
  withViewFixture({}, (f) => {
    f.submit('<img src=x onerror=alert(1)>');
    f.submit('<script>alert(1)</script>');
    assert.deepEqual(f.titles(), ['<img src=x onerror=alert(1)>', '<script>alert(1)</script>']);
    const list = f.byId('task-list');
    assert.equal(list.querySelector('img'), null);
    assert.equal(list.querySelector('script'), null);
    assert.equal(f.rows()[0].querySelector('.task-title').firstChild.nodeType, 3);
  });
});

test('FR-5 FR-9 completed shows checked checkbox, strike class and Completed text; pending shows Pending', () => {
  withViewFixture({}, (f) => {
    f.submit('first');
    f.submit('second');
    f.roleOf(f.rows()[0], 'checkbox').click();
    const [done, pending] = f.rows();
    assert.equal(f.roleOf(done, 'checkbox').checked, true);
    assert.equal(done.querySelector('.task-title').classList.contains('completed'), true);
    assert.equal(done.querySelector('.visually-hidden').textContent, 'Completed');
    assert.equal(f.roleOf(pending, 'checkbox').checked, false);
    assert.equal(pending.querySelector('.task-title').classList.contains('completed'), false);
    assert.equal(pending.querySelector('.visually-hidden').textContent, 'Pending');
  });
});

test('FR-5 rows follow array order for 0, 1 and 1,000 tasks', () => {
  withViewFixture({}, (f) => {
    assert.equal(f.rows().length, 0);
    f.submit('only');
    assert.deepEqual(f.titles(), ['only']);
  });
  const many = Array.from({ length: 1000 }, (_, index) => ({ id: `t${index}`, title: `task ${index}`, completed: false }));
  const initial = { [TASKS_KEY]: JSON.stringify({ version: 1, tasks: many }) };
  withViewFixture({ storageOptions: { initial } }, (f) => {
    assert.equal(f.rows().length, 1000);
    assert.equal(f.titles()[0], 'task 0');
    assert.equal(f.titles()[999], 'task 999');
  });
});

test('FR-9 Edit and Delete buttons carry the title in aria-label', () => {
  withViewFixture({}, (f) => {
    f.submit('Buy milk');
    const row = f.rows()[0];
    assert.equal(f.roleOf(row, 'delete').getAttribute('aria-label'), 'Delete: Buy milk');
    assert.equal(f.roleOf(row, 'checkbox').getAttribute('aria-label'), 'Complete: Buy milk');
  });
});

test('FR-3 E1 and E2 appear in #add-error, typed text is kept, aria-invalid is set then cleared', () => {
  withViewFixture({}, (f) => {
    f.submit('   ');
    assert.equal(f.byId('add-error').textContent, MESSAGES.E1);
    assert.equal(f.byId('title-input').value, '   ');
    assert.equal(f.byId('title-input').getAttribute('aria-invalid'), 'true');
    const long = 'a'.repeat(MAX_TITLE_LENGTH + 1);
    f.submit(long);
    assert.equal(f.byId('add-error').textContent, tooLongMessage(MAX_TITLE_LENGTH));
    assert.equal(f.byId('title-input').value, long);
    assert.equal(f.rows().length, 0);
    f.submit('ok');
    assert.equal(f.byId('add-error').textContent, '');
    assert.equal(f.byId('title-input').hasAttribute('aria-invalid'), false);
    assert.equal(f.byId('title-input').value, '');
  });
});

test('FR-13 E3 on failed add keeps typed text and a retry succeeds', () => {
  const { storage, control } = togglingStorage();
  withViewFixture({ storage }, (f) => {
    control.fail = true;
    f.submit('keep me');
    assert.equal(f.byId('add-error').textContent, MESSAGES.E3);
    assert.equal(f.byId('title-input').value, 'keep me');
    assert.equal(f.rows().length, 0);
    control.fail = false;
    f.byId('add-form').requestSubmit();
    assert.equal(f.byId('add-error').textContent, '');
    assert.deepEqual(f.titles(), ['keep me']);
    assert.equal(f.byId('title-input').value, '');
  });
});

test('FR-13 FR-14 E4 and E5 appear in #storage-status', () => {
  const unreadable = { [TASKS_KEY]: '{not json' };
  withViewFixture({ storageOptions: { initial: unreadable } }, (f) => {
    assert.equal(f.byId('storage-status').textContent, MESSAGES.E4);
    assert.equal(f.rows().length, 0);
  });
  withViewFixture({ storageOptions: { failOn: { method: 'getItem' } } }, (f) => {
    assert.equal(f.byId('storage-status').textContent, MESSAGES.E5);
  });
});

test('FR-8 FR-12 E3 for toggle and delete shows in #list-status and the checkbox reverts', () => {
  const { storage, control } = togglingStorage();
  withViewFixture({ storage }, (f) => {
    f.submit('task');
    control.fail = true;
    const checkbox = f.roleOf(f.rows()[0], 'checkbox');
    checkbox.click();
    assert.equal(f.byId('list-status').textContent, MESSAGES.E3);
    assert.equal(f.roleOf(f.rows()[0], 'checkbox').checked, false);
    f.roleOf(f.rows()[0], 'delete').click();
    assert.equal(f.byId('list-status').textContent, MESSAGES.E3);
    assert.deepEqual(f.titles(), ['task']);
    assert.deepEqual(storedTitles(storage), ['task']);
    control.fail = false;
    f.roleOf(f.rows()[0], 'checkbox').click();
    assert.equal(f.byId('list-status').textContent, '');
  });
});

test('FR-15 SM1 to SM5 reach #status after defer, titles are never included', () => {
  withViewFixture({}, (f) => {
    f.submit('secret title');
    assert.equal(f.byId('status').textContent, '');
    f.flush();
    assert.equal(f.byId('status').textContent, MESSAGES.SM1);
    f.roleOf(f.rows()[0], 'checkbox').click();
    f.flush();
    assert.equal(f.byId('status').textContent, MESSAGES.SM3);
    f.roleOf(f.rows()[0], 'checkbox').click();
    f.flush();
    assert.equal(f.byId('status').textContent, MESSAGES.SM4);
    f.roleOf(f.rows()[0], 'delete').click();
    f.flush();
    assert.equal(f.byId('status').textContent, MESSAGES.SM5);
    assert.equal(f.byId('status').textContent.includes('secret'), false);
  });
});

test('FR-15 identical consecutive texts are cleared then set again after defer', () => {
  withViewFixture({}, (f) => {
    f.submit('one');
    f.flush();
    assert.equal(f.byId('status').textContent, MESSAGES.SM1);
    f.submit('two');
    assert.equal(f.byId('status').textContent, '');
    f.flush();
    assert.equal(f.byId('status').textContent, MESSAGES.SM1);
  });
});

test('FR-15 a render without a new announcement does not touch #status', () => {
  withViewFixture({}, (f) => {
    f.submit('one');
    f.flush();
    f.submit('   ');
    assert.equal(f.byId('status').textContent, MESSAGES.SM1);
  });
});

test('FR-3 NFR-12 no maxlength on the add input and the view only writes through the controller', () => {
  withViewFixture({}, (f) => {
    assert.equal(f.byId('title-input').hasAttribute('maxlength'), false);
    f.submit('x');
    assert.deepEqual(storedTitles(f.storage), ['x']);
  });
});

function type(f, input, text) {
  input.value = text;
  input.dispatchEvent(new f.window.Event('input', { bubbles: true }));
}

function press(f, target, key, extra = {}) {
  target.dispatchEvent(new f.window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }));
}

function countingController(counts) {
  return (controller) =>
    new Proxy(controller, {
      get(target, name) {
        if (typeof target[name] !== 'function') {
          return target[name];
        }
        return (...args) => {
          counts[name] = (counts[name] ?? 0) + 1;
          return target[name](...args);
        };
      },
    });
}

test('FR-10 NFR-7 starting an edit swaps in a text input with Save and Cancel and focuses it', () => {
  withViewFixture({}, (f) => {
    f.submit('alpha');
    f.roleOf(f.rows()[0], 'edit').click();
    const input = f.roleOf(f.rows()[0], 'editInput');
    assert.equal(f.document.activeElement, input);
    assert.equal(input.value, 'alpha');
    assert.equal(input.hasAttribute('maxlength'), false);
    assert.ok(f.roleOf(f.rows()[0], 'save'));
    assert.ok(f.roleOf(f.rows()[0], 'cancel'));
  });
});

test('FR-10 Enter on the edit input saves exactly once; Enter on Save or Cancel does not double-save', () => {
  const counts = {};
  withViewFixture({ wrapController: countingController(counts) }, (f) => {
    f.submit('alpha');
    f.roleOf(f.rows()[0], 'edit').click();
    const input = f.roleOf(f.rows()[0], 'editInput');
    type(f, input, 'beta');
    press(f, input, 'Enter');
    assert.equal(counts.saveEdit, 1);
    assert.deepEqual(f.titles(), ['beta']);
    f.roleOf(f.rows()[0], 'edit').click();
    press(f, f.roleOf(f.rows()[0], 'save'), 'Enter');
    press(f, f.roleOf(f.rows()[0], 'cancel'), 'Enter');
    assert.equal(counts.saveEdit, 1);
    assert.equal(counts.cancelEdit ?? 0, 0);
  });
});

test('FR-10 NFR-7 Enter while composing does not save', () => {
  const counts = {};
  withViewFixture({ wrapController: countingController(counts) }, (f) => {
    f.submit('alpha');
    f.roleOf(f.rows()[0], 'edit').click();
    press(f, f.roleOf(f.rows()[0], 'editInput'), 'Enter', { isComposing: true });
    assert.equal(counts.saveEdit ?? 0, 0);
    assert.ok(f.roleOf(f.rows()[0], 'editInput'));
  });
});

test('FR-10 NFR-7 Enter with keyCode 229 (Safari IME confirmation) does not save, a normal Enter does', () => {
  const counts = {};
  withViewFixture({ wrapController: countingController(counts) }, (f) => {
    f.submit('alpha');
    f.roleOf(f.rows()[0], 'edit').click();
    const input = f.roleOf(f.rows()[0], 'editInput');
    type(f, input, 'beta');
    press(f, input, 'Enter', { isComposing: false, keyCode: 229 });
    assert.equal(counts.saveEdit ?? 0, 0);
    assert.equal(f.roleOf(f.rows()[0], 'editInput'), input);
    assert.equal(input.value, 'beta');
    assert.equal(f.controller.getSnapshot().tasks[0].title, 'alpha');
    press(f, input, 'Enter', { keyCode: 13 });
    assert.equal(counts.saveEdit, 1);
    assert.deepEqual(f.titles(), ['beta']);
  });
});

test('FR-11 Escape cancels the edit with no announcement', () => {
  withViewFixture({}, (f) => {
    f.submit('alpha');
    f.flush();
    f.byId('status').textContent = '';
    f.roleOf(f.rows()[0], 'edit').click();
    const input = f.roleOf(f.rows()[0], 'editInput');
    type(f, input, 'changed');
    press(f, input, 'Escape');
    f.flush();
    assert.equal(f.roleOf(f.rows()[0], 'editInput'), undefined);
    assert.deepEqual(f.titles(), ['alpha']);
    assert.equal(f.byId('status').textContent, '');
  });
});

test('NFR-7 focus returns to the same checkbox after a toggle and after a failed toggle', () => {
  const { storage, control } = togglingStorage();
  withViewFixture({ storage }, (f) => {
    f.submit('one');
    f.submit('two');
    f.roleOf(f.rows()[1], 'checkbox').focus();
    f.roleOf(f.rows()[1], 'checkbox').click();
    assert.equal(f.document.activeElement, f.roleOf(f.rows()[1], 'checkbox'));
    control.fail = true;
    f.roleOf(f.rows()[1], 'checkbox').click();
    assert.equal(f.byId('list-status').textContent, MESSAGES.E3);
    assert.equal(f.document.activeElement, f.roleOf(f.rows()[1], 'checkbox'));
  });
});

test('NFR-7 after Save and Cancel focus is on that row Edit button', () => {
  withViewFixture({}, (f) => {
    f.submit('one');
    f.submit('two');
    f.roleOf(f.rows()[1], 'edit').click();
    type(f, f.roleOf(f.rows()[1], 'editInput'), 'two b');
    f.roleOf(f.rows()[1], 'save').click();
    assert.equal(f.document.activeElement, f.roleOf(f.rows()[1], 'edit'));
    f.roleOf(f.rows()[1], 'edit').click();
    f.roleOf(f.rows()[1], 'cancel').click();
    assert.equal(f.document.activeElement, f.roleOf(f.rows()[1], 'edit'));
  });
});

test('NFR-7 after Delete focus is on the add input and after Add it stays there', () => {
  withViewFixture({}, (f) => {
    f.byId('title-input').focus();
    f.submit('one');
    assert.equal(f.document.activeElement, f.byId('title-input'));
    f.roleOf(f.rows()[0], 'delete').focus();
    f.roleOf(f.rows()[0], 'delete').click();
    assert.equal(f.document.activeElement, f.byId('title-input'));
  });
});

test('NFR-7 when the focused row is gone focus falls back to the add input', () => {
  withViewFixture({}, (f) => {
    f.submit('one');
    f.roleOf(f.rows()[0], 'checkbox').focus();
    f.controller.remove(f.rows()[0].dataset.id);
    f.view.render();
    assert.equal(f.rows().length, 0);
    assert.equal(f.document.activeElement, f.byId('title-input'));
  });
});

test('FR-10 NFR-7 draft and caret survive a re-render triggered by another row toggle', () => {
  withViewFixture({}, (f) => {
    f.submit('one');
    f.submit('two');
    f.roleOf(f.rows()[0], 'edit').click();
    const input = f.roleOf(f.rows()[0], 'editInput');
    type(f, input, 'abcdef');
    input.setSelectionRange(2, 4);
    f.roleOf(f.rows()[1], 'checkbox').click();
    const restored = f.roleOf(f.rows()[0], 'editInput');
    assert.equal(restored.value, 'abcdef');
    assert.equal(restored.selectionStart, 2);
    assert.equal(restored.selectionEnd, 4);
    assert.equal(f.document.activeElement, restored);
  });
});

test('NFR-12 an id such as a"]b does not break row lookup or focus restoration', () => {
  withViewFixture({ ids: ['a"]b', 'plain'] }, (f) => {
    f.submit('odd');
    f.submit('normal');
    f.roleOf(f.rows()[0], 'checkbox').focus();
    f.roleOf(f.rows()[0], 'checkbox').click();
    assert.equal(f.rows()[0].dataset.id, 'a"]b');
    assert.equal(f.document.activeElement, f.roleOf(f.rows()[0], 'checkbox'));
    f.roleOf(f.rows()[0], 'edit').click();
    assert.equal(f.document.activeElement, f.roleOf(f.rows()[0], 'editInput'));
  });
});

test('FR-3 FR-10 E1 and E2 show beside the edit field, typed text kept, and persist while typing', () => {
  withViewFixture({}, (f) => {
    f.submit('alpha');
    f.roleOf(f.rows()[0], 'edit').click();
    const input = f.roleOf(f.rows()[0], 'editInput');
    type(f, input, '   ');
    press(f, input, 'Enter');
    const error = () => f.byId('edit-error');
    assert.equal(error().textContent, MESSAGES.E1);
    assert.equal(error().getAttribute('role'), 'alert');
    assert.equal(f.roleOf(f.rows()[0], 'editInput').value, '   ');
    assert.equal(f.roleOf(f.rows()[0], 'editInput').getAttribute('aria-invalid'), 'true');
    type(f, f.roleOf(f.rows()[0], 'editInput'), 'x');
    assert.equal(error().textContent, MESSAGES.E1);
    const long = 'b'.repeat(MAX_TITLE_LENGTH + 1);
    type(f, f.roleOf(f.rows()[0], 'editInput'), long);
    press(f, f.roleOf(f.rows()[0], 'editInput'), 'Enter');
    assert.equal(error().textContent, tooLongMessage(MAX_TITLE_LENGTH));
    assert.equal(f.roleOf(f.rows()[0], 'editInput').value, long);
  });
});

test('FR-13 E3 shows beside the edit field when the save fails, edit stays open with typed text', () => {
  const { storage, control } = togglingStorage();
  withViewFixture({ storage }, (f) => {
    f.submit('alpha');
    f.roleOf(f.rows()[0], 'edit').click();
    type(f, f.roleOf(f.rows()[0], 'editInput'), 'beta');
    control.fail = true;
    press(f, f.roleOf(f.rows()[0], 'editInput'), 'Enter');
    assert.equal(f.byId('edit-error').textContent, MESSAGES.E3);
    assert.equal(f.roleOf(f.rows()[0], 'editInput').value, 'beta');
    assert.deepEqual(storedTitles(storage), ['alpha']);
  });
});
