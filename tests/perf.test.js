import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDom } from './helpers/dom.js';
import { RENDER_RUNS, TASK_COUNT, runRenderBenchmark } from './manual/perf.js';

const perfHtml = readFileSync(new URL('./manual/perf.html', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');

test('NFR-5 perf.html has no inline script, no external URLs and loads only perf.js', () => {
  const scripts = perfHtml.match(/<script\b[^>]*>/gi) ?? [];
  assert.deepEqual(scripts, ['<script type="module" src="perf.js">']);
  assert.doesNotMatch(perfHtml, /<script[^>]*>\s*[^<\s]/i);
  assert.doesNotMatch(perfHtml, /https?:\/\//);
  assert.doesNotMatch(perfHtml, /\sstyle\s*=/i);
  assert.doesNotMatch(perfHtml, /\son[a-z]+\s*=/i);
});

test('NFR-5 perf page is not linked from index.html', () => {
  assert.doesNotMatch(indexHtml, /perf/i);
});

test('NFR-5 benchmark renders 1,000 rows five times under jsdom (correctness only, no timing assertion)', () => {
  const dom = createDom(perfHtml);
  try {
    let tick = 0;
    const outcome = runRenderBenchmark({ document: dom.document, now: () => (tick += 1) });
    assert.equal(TASK_COUNT, 1000);
    assert.equal(outcome.rows, 1000);
    assert.equal(dom.document.querySelectorAll('#task-list li').length, 1000);
    assert.equal(outcome.timings.length, RENDER_RUNS);
    assert.equal(typeof outcome.median, 'number');
    assert.equal(dom.document.querySelector('#task-list li .task-title').textContent, 'Performance task number 0');
  } finally {
    dom.cleanup();
  }
});
