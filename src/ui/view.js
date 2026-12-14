import { validateTitle } from '../domain/title.js';

export const SUPPRESS_EMPTY_SUBMIT_MS = 500;
const ADD_INPUT_TARGET = Object.freeze({ taskId: null, role: 'addInput' });
const EDIT_INPUT_ROLE = 'editInput';
const EDIT_ERROR_ID = 'edit-error';
const IME_PROCESSING_KEY_CODE = 229;
const COMPLETED_TEXT = 'Completed';
const PENDING_TEXT = 'Pending';

function requireElement(root, selector) {
  const found = root.querySelector(selector);
  if (!found) {
    throw new Error(`Missing page element: ${selector}`);
  }
  return found;
}

function buildElement(document, tag, { text, className, attributes = {} } = {}) {
  const created = document.createElement(tag);
  if (text !== undefined) {
    created.textContent = text;
  }
  if (className) {
    created.className = className;
  }
  for (const [name, value] of Object.entries(attributes)) {
    created.setAttribute(name, value);
  }
  return created;
}

/** Creates the view: renders controller snapshots, delegates events, restores focus. */
export function createView({ document, root, controller, now, defer = (task) => setTimeout(task, 0) }) {
  const form = requireElement(root, '#add-form');
  const addInput = requireElement(root, '#title-input');
  const addError = requireElement(root, '#add-error');
  const storageStatus = requireElement(root, '#storage-status');
  const list = requireElement(root, '#task-list');
  const listStatus = requireElement(root, '#list-status');
  const status = requireElement(root, '#status');
  let lastAnnouncedSeq = 0;
  let lastAddAt = null;

  function describeFocus() {
    const active = document.activeElement;
    if (active === addInput) {
      return ADD_INPUT_TARGET;
    }
    const row = active && active.closest ? active.closest('li') : null;
    if (!row || row.parentNode !== list || !active.dataset.role) {
      return null;
    }
    const target = { taskId: row.dataset.id, role: active.dataset.role };
    if (target.role === EDIT_INPUT_ROLE) {
      target.selectionStart = active.selectionStart;
      target.selectionEnd = active.selectionEnd;
    }
    return target;
  }

  function findControl(target) {
    if (target.role === ADD_INPUT_TARGET.role) {
      return addInput;
    }
    const row = Array.from(list.children).find((child) => child.dataset.id === target.taskId);
    if (!row) {
      return null;
    }
    const controls = Array.from(row.querySelectorAll('[data-role]'));
    return controls.find((control) => control.dataset.role === target.role) ?? null;
  }

  function restoreFocus(target) {
    if (!target) {
      return;
    }
    const control = findControl(target) ?? addInput;
    control.focus();
    if (control.dataset.role === EDIT_INPUT_ROLE) {
      const end = control.value.length;
      control.setSelectionRange(target.selectionStart ?? end, target.selectionEnd ?? end);
    }
  }

  function buildControl(tag, role, options) {
    const attributes = { 'data-role': role, ...(options.attributes ?? {}) };
    return buildElement(document, tag, { ...options, attributes });
  }

  function buildRow(task) {
    const row = buildElement(document, 'li', { attributes: { 'data-id': task.id } });
    const checkbox = buildControl('input', 'checkbox', {
      attributes: { type: 'checkbox', 'aria-label': `Complete: ${task.title}` },
    });
    checkbox.checked = task.completed;
    const title = buildElement(document, 'span', {
      text: task.title,
      className: task.completed ? 'task-title completed' : 'task-title',
    });
    const stateText = buildElement(document, 'span', {
      text: task.completed ? COMPLETED_TEXT : PENDING_TEXT,
      className: 'visually-hidden',
    });
    const edit = buildControl('button', 'edit', {
      text: 'Edit',
      attributes: { type: 'button', 'aria-label': `Edit: ${task.title}` },
    });
    const remove = buildControl('button', 'delete', {
      text: 'Delete',
      attributes: { type: 'button', 'aria-label': `Delete: ${task.title}` },
    });
    row.append(checkbox, title, stateText, edit, remove);
    return row;
  }

  function buildEditRow(task, edit) {
    const row = buildElement(document, 'li', { attributes: { 'data-id': task.id } });
    const input = buildControl('input', EDIT_INPUT_ROLE, {
      attributes: {
        type: 'text',
        'aria-label': `Edit title: ${task.title}`,
        'aria-describedby': EDIT_ERROR_ID,
      },
    });
    input.value = edit.draft;
    if (edit.error) {
      input.setAttribute('aria-invalid', 'true');
    }
    const error = buildElement(document, 'p', {
      text: edit.error ?? '',
      className: 'error',
      attributes: { id: EDIT_ERROR_ID, role: 'alert' },
    });
    const save = buildControl('button', 'save', { text: 'Save', attributes: { type: 'button' } });
    const cancel = buildControl('button', 'cancel', { text: 'Cancel', attributes: { type: 'button' } });
    row.append(input, save, cancel, error);
    return row;
  }

  function buildList(snapshot) {
    const fragment = document.createDocumentFragment();
    for (const task of snapshot.tasks) {
      const isEdited = snapshot.edit !== null && snapshot.edit.id === task.id;
      fragment.append(isEdited ? buildEditRow(task, snapshot.edit) : buildRow(task));
    }
    return fragment;
  }

  function showMessages(snapshot) {
    addError.textContent = snapshot.addError ?? '';
    storageStatus.textContent = snapshot.storageMessage ?? '';
    listStatus.textContent = snapshot.listError ?? '';
    if (snapshot.addError) {
      addInput.setAttribute('aria-invalid', 'true');
    } else {
      addInput.removeAttribute('aria-invalid');
    }
  }

  function announce(announcement) {
    if (!announcement || announcement.seq === lastAnnouncedSeq) {
      return;
    }
    lastAnnouncedSeq = announcement.seq;
    status.textContent = '';
    defer(() => {
      status.textContent = announcement.text;
    });
  }

  function render(snapshot = controller.getSnapshot(), focusTarget = describeFocus()) {
    list.replaceChildren(buildList(snapshot));
    showMessages(snapshot);
    restoreFocus(focusTarget);
    announce(snapshot.announcement);
  }

  function perform(action, focusOnSuccess) {
    const before = describeFocus();
    const outcome = action();
    render(outcome.snapshot, outcome.ok && focusOnSuccess ? focusOnSuccess : before);
  }

  function rowIdOf(element) {
    const row = element.closest('li');
    return row && row.parentNode === list ? row.dataset.id : null;
  }

  const editButtonTarget = (id) => ({ taskId: id, role: 'edit' });
  const clickActions = {
    edit: (id) => perform(() => controller.startEdit(id), { taskId: id, role: EDIT_INPUT_ROLE }),
    delete: (id) => perform(() => controller.remove(id), ADD_INPUT_TARGET),
    save: (id) => perform(() => controller.saveEdit(), editButtonTarget(id)),
    cancel: (id) => perform(() => controller.cancelEdit(), editButtonTarget(id)),
  };

  list.addEventListener('click', (event) => {
    const id = rowIdOf(event.target);
    const action = clickActions[event.target.dataset.role];
    if (id !== null && action) {
      action(id);
    }
  });

  list.addEventListener('keydown', (event) => {
    const id = rowIdOf(event.target);
    if (id === null || event.target.dataset.role !== EDIT_INPUT_ROLE) {
      return;
    }
    // Safari reports the Enter that confirms an IME composition with isComposing false and keyCode 229.
    if (event.key === 'Enter' && !event.isComposing && event.keyCode !== IME_PROCESSING_KEY_CODE) {
      event.preventDefault();
      clickActions.save(id);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      clickActions.cancel(id);
    }
  });

  list.addEventListener('input', (event) => {
    if (event.target.dataset.role === EDIT_INPUT_ROLE) {
      controller.updateDraft(event.target.value);
    }
  });

  list.addEventListener('change', (event) => {
    const id = rowIdOf(event.target);
    if (id !== null && event.target.dataset.role === 'checkbox') {
      perform(() => controller.toggle(id), null);
    }
  });

  function isDoubleActivation(value) {
    return (
      lastAddAt !== null &&
      validateTitle(value).reason === 'empty' &&
      now() - lastAddAt < SUPPRESS_EMPTY_SUBMIT_MS
    );
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (isDoubleActivation(addInput.value)) {
      return;
    }
    const outcome = controller.add(addInput.value);
    if (outcome.ok) {
      addInput.value = '';
      lastAddAt = now();
    }
    render(outcome.snapshot, ADD_INPUT_TARGET);
  });

  return { render };
}
