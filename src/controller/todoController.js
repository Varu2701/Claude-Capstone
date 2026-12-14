import { MESSAGES } from '../messages.js';
import { validateTitle } from '../domain/title.js';
import { addTask, toggleTask, editTitle, deleteTask } from '../domain/tasks.js';

const MODE_NORMAL = 'normal';
const MODE_UNREADABLE = 'unreadable';
const MODE_MEMORY = 'memory';

function initialStateFor(loadResult) {
  if (loadResult.status === 'ok') {
    return { tasks: loadResult.tasks, mode: MODE_NORMAL, storageMessage: null };
  }
  if (loadResult.status === 'unreadable') {
    return { tasks: [], mode: MODE_UNREADABLE, storageMessage: MESSAGES.E4 };
  }
  if (loadResult.status === 'unavailable') {
    return { tasks: [], mode: MODE_MEMORY, storageMessage: MESSAGES.E5 };
  }
  return { tasks: [], mode: MODE_NORMAL, storageMessage: null };
}

/** Creates the controller that owns tasks, mode, messages, edit state and announcements. */
export function createTodoController({ store, newId }) {
  const state = {
    ...initialStateFor(store.load()),
    addError: null,
    listError: null,
    edit: null,
    announcement: null,
  };
  let announcementSeq = 0;

  function snapshot() {
    return {
      tasks: state.tasks.map((task) => ({ ...task })),
      mode: state.mode,
      storageMessage: state.storageMessage,
      addError: state.addError,
      listError: state.listError,
      edit: state.edit === null ? null : { ...state.edit },
      announcement: state.announcement === null ? null : { ...state.announcement },
    };
  }

  function result(ok) {
    return { ok, snapshot: snapshot() };
  }

  function persist(nextTasks) {
    if (state.mode !== MODE_MEMORY) {
      if (!store.save(nextTasks).ok) {
        return false;
      }
      if (state.mode === MODE_UNREADABLE) {
        state.mode = MODE_NORMAL;
        state.storageMessage = null;
      }
    }
    state.tasks = nextTasks;
    return true;
  }

  function announce(text) {
    announcementSeq += 1;
    state.announcement = { seq: announcementSeq, text };
  }

  function finishSuccess(text) {
    state.addError = null;
    state.listError = null;
    announce(text);
    return result(true);
  }

  function findTask(id) {
    return state.tasks.find((task) => task.id === id);
  }

  function changeList(id, nextTasksFor, textFor) {
    state.announcement = null;
    const task = findTask(id);
    if (!task) {
      return result(false);
    }
    if (!persist(nextTasksFor())) {
      state.listError = MESSAGES.E3;
      return result(false);
    }
    return finishSuccess(textFor(findTask(id)));
  }

  /** Validates, saves and appends a task; commits only after a successful save. */
  function add(rawTitle) {
    state.announcement = null;
    const validation = validateTitle(rawTitle);
    if (!validation.ok) {
      state.addError = validation.error;
      return result(false);
    }
    if (!persist(addTask(state.tasks, validation.title, newId))) {
      state.addError = MESSAGES.E3;
      return result(false);
    }
    return finishSuccess(MESSAGES.SM1);
  }

  /** Flips completed for one task; announces SM3 or SM4. */
  function toggle(id) {
    return changeList(
      id,
      () => toggleTask(state.tasks, id),
      (task) => (task.completed ? MESSAGES.SM3 : MESSAGES.SM4),
    );
  }

  /** Deletes one task; clears the edit when the edited row is the one removed. */
  function remove(id) {
    const outcome = changeList(id, () => deleteTask(state.tasks, id), () => MESSAGES.SM5);
    if (outcome.ok && state.edit !== null && state.edit.id === id) {
      state.edit = null;
      return result(true);
    }
    return outcome;
  }

  /** Opens an edit on one row, discarding any other open draft. */
  function startEdit(id) {
    state.announcement = null;
    const task = findTask(id);
    if (!task) {
      return result(false);
    }
    state.edit = { id, draft: task.title, error: null };
    return result(true);
  }

  /** Keeps the edit draft in controller state so re-renders do not lose it. */
  function updateDraft(text) {
    state.announcement = null;
    if (state.edit === null || typeof text !== 'string') {
      return result(false);
    }
    state.edit = { ...state.edit, draft: text };
    return result(true);
  }

  function closeEditUnchanged() {
    state.edit = null;
    return result(true);
  }

  /** Saves the open edit; an unchanged title closes the edit without saving. */
  function saveEdit() {
    state.announcement = null;
    const task = state.edit === null ? undefined : findTask(state.edit.id);
    if (!task) {
      return result(false);
    }
    const validation = validateTitle(state.edit.draft);
    if (!validation.ok) {
      state.edit = { ...state.edit, error: validation.error };
      return result(false);
    }
    if (validation.title === task.title) {
      return closeEditUnchanged();
    }
    if (!persist(editTitle(state.tasks, task.id, validation.title))) {
      state.edit = { ...state.edit, error: MESSAGES.E3 };
      return result(false);
    }
    state.edit = null;
    return finishSuccess(MESSAGES.SM2);
  }

  /** Closes the edit and drops the draft; no announcement. */
  function cancelEdit() {
    state.announcement = null;
    state.edit = null;
    return result(true);
  }

  return { add, toggle, remove, startEdit, updateDraft, saveEdit, cancelEdit, getSnapshot: snapshot };
}
