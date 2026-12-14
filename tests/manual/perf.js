import { createView } from '../../src/ui/view.js';
import { createTodoController } from '../../src/controller/todoController.js';

export const TASK_COUNT = 1000;
export const RENDER_RUNS = 5;

function buildTasks(count) {
  return Array.from({ length: count }, (_, index) => ({
    id: `perf-${index}`,
    title: `Performance task number ${index}`,
    completed: index % 2 === 0,
  }));
}

function median(values) {
  const sorted = [...values].sort((first, second) => first - second);
  return sorted[Math.floor(sorted.length / 2)];
}

/** Renders TASK_COUNT tasks RENDER_RUNS times and returns the timings in ms plus their median. */
export function runRenderBenchmark({ document, now }) {
  const tasks = buildTasks(TASK_COUNT);
  const store = { load: () => ({ status: 'ok', tasks }), save: () => ({ ok: true }) };
  const controller = createTodoController({ store, newId: () => 'perf-new' });
  const view = createView({ document, root: document, controller, now, defer: (task) => task() });
  const timings = [];
  for (let run = 0; run < RENDER_RUNS; run += 1) {
    const startedAt = now();
    view.render();
    timings.push(now() - startedAt);
  }
  return { rows: document.getElementById('task-list').children.length, timings, median: median(timings) };
}

function showResult(document, outcome) {
  const text = `Median of ${RENDER_RUNS} renders of ${outcome.rows} tasks: ${outcome.median.toFixed(1)} ms`;
  document.getElementById('result').textContent = text;
}

if (typeof window !== 'undefined') {
  const { document } = window;
  document.getElementById('run-button').addEventListener('click', () => {
    showResult(document, runRenderBenchmark({ document, now: () => window.performance.now() }));
  });
}
