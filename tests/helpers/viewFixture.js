import { createDom } from './dom.js';
import { createFakeStorage } from './fakeStorage.js';
import { createFakeClock } from './fakeClock.js';
import { createTaskStore } from '../../src/storage/taskStore.js';
import { createTodoController } from '../../src/controller/todoController.js';
import { createView } from '../../src/ui/view.js';

/** Builds a page, fake storage, controller and view; deferred tasks run when flush() is called. */
export function createViewFixture({ storageOptions, storage: customStorage, ids, wrapController } = {}) {
  const dom = createDom();
  const storage = customStorage ?? createFakeStorage(storageOptions);
  const clock = createFakeClock();
  const deferred = [];
  let counter = 0;
  const idSequence = ids ?? [];
  const newId = () => idSequence.shift() ?? `id${(counter += 1)}`;
  const realController = createTodoController({ store: createTaskStore({ storage }), newId });
  const controller = wrapController ? wrapController(realController) : realController;
  const view = createView({
    document: dom.document,
    root: dom.document,
    controller,
    defer: (task) => deferred.push(task),
    now: clock.now,
  });
  view.render();

  const { document, window } = dom;
  const byId = (id) => document.getElementById(id);
  const rows = () => Array.from(byId('task-list').children);
  return {
    document,
    window,
    storage,
    clock,
    controller,
    view,
    cleanup: dom.cleanup,
    flush: () => deferred.splice(0).forEach((task) => task()),
    rows,
    byId,
    roleOf: (row, role) => Array.from(row.querySelectorAll('[data-role]')).find((c) => c.dataset.role === role),
    titles: () => rows().map((row) => row.querySelector('.task-title').textContent),
    submit(text) {
      byId('title-input').value = text;
      byId('add-form').requestSubmit();
    },
  };
}

/** Runs `run` with a fresh view fixture and always cleans up the DOM, even when `run` throws. */
export function withViewFixture(options, run) {
  const fixture = createViewFixture(options);
  try {
    run(fixture);
  } finally {
    fixture.cleanup();
  }
}
