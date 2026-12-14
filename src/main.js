import { createIdGenerator } from './domain/ids.js';
import { createTaskStore } from './storage/taskStore.js';
import { createTodoController } from './controller/todoController.js';
import { createView } from './ui/view.js';

function readStorage(getStorage) {
  try {
    return getStorage() ?? null;
  } catch {
    return null;
  }
}

function hideFileFallback(document) {
  const fallback = document.getElementById('file-fallback');
  if (fallback) {
    fallback.hidden = true;
  }
}

/** Composition root: wires store, controller and view from the injected environment and renders. */
export function start(env) {
  const store = createTaskStore({ storage: readStorage(env.getStorage) });
  const newId = createIdGenerator({ crypto: env.crypto, now: env.dateNow, random: env.random });
  const controller = createTodoController({ store, newId });
  const view = createView({
    document: env.document,
    root: env.document,
    controller,
    now: env.performanceNow,
    defer: env.defer,
  });
  hideFileFallback(env.document);
  view.render();
  return { controller, view };
}

function browserEnvironment(win) {
  return {
    document: win.document,
    getStorage: () => win.localStorage,
    crypto: win.crypto,
    dateNow: () => Date.now(),
    random: () => Math.random(),
    performanceNow: () => win.performance.now(),
    defer: (task) => win.setTimeout(task, 0),
  };
}

if (typeof window !== 'undefined') {
  start(browserEnvironment(window));
}
