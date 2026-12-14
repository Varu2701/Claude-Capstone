import { isValidId } from '../domain/ids.js';
import { isValidStoredTitle } from '../domain/title.js';

export const TASKS_KEY = 'todoApp.tasks';
export const BACKUP_KEY = 'todoApp.tasks.backup';

const SCHEMA_VERSION = 1;

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function rebuildEntry(entry) {
  if (!isPlainObject(entry)) {
    return null;
  }
  if (!isValidId(entry.id) || !isValidStoredTitle(entry.title) || typeof entry.completed !== 'boolean') {
    return null;
  }
  return { id: entry.id, title: entry.title, completed: entry.completed };
}

function rebuildTasks(document) {
  if (!isPlainObject(document) || document.version !== SCHEMA_VERSION || !Array.isArray(document.tasks)) {
    return null;
  }
  const seenIds = new Set();
  const tasks = [];
  for (const entry of document.tasks) {
    const task = rebuildEntry(entry);
    if (task === null || seenIds.has(task.id)) {
      return null;
    }
    seenIds.add(task.id);
    tasks.push(task);
  }
  return tasks;
}

function parseTasks(raw) {
  try {
    return rebuildTasks(JSON.parse(raw));
  } catch {
    return null;
  }
}

function tryStorage(operation) {
  try {
    return { ok: true, value: operation() };
  } catch {
    return { ok: false };
  }
}

/** Creates the task store over a Storage-like object (or null); load and save never throw. */
export function createTaskStore({ storage }) {
  let isUnreadable = false;

  function backupCurrentValue() {
    const current = tryStorage(() => storage.getItem(TASKS_KEY));
    if (!current.ok) {
      return false;
    }
    if (typeof current.value !== 'string') {
      return true;
    }
    return tryStorage(() => storage.setItem(BACKUP_KEY, current.value)).ok;
  }

  /** Returns {status:'empty'|'ok'|'unreadable'|'unavailable', tasks?}; never writes. */
  function load() {
    if (!storage) {
      return { status: 'unavailable' };
    }
    const read = tryStorage(() => storage.getItem(TASKS_KEY));
    if (!read.ok) {
      return { status: 'unavailable' };
    }
    if (read.value === null) {
      return { status: 'empty' };
    }
    const tasks = typeof read.value === 'string' ? parseTasks(read.value) : null;
    if (tasks === null) {
      isUnreadable = true;
      return { status: 'unreadable' };
    }
    return { status: 'ok', tasks };
  }

  /** Writes {version:1,tasks}; in unreadable mode backs up the current raw value first. */
  function save(tasks) {
    if (!storage) {
      return { ok: false };
    }
    if (isUnreadable && !backupCurrentValue()) {
      return { ok: false };
    }
    const json = JSON.stringify({ version: SCHEMA_VERSION, tasks });
    if (!tryStorage(() => storage.setItem(TASKS_KEY, json)).ok) {
      return { ok: false };
    }
    isUnreadable = false;
    return { ok: true };
  }

  return { load, save };
}
