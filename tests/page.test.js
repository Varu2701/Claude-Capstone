import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createDom } from './helpers/dom.js';
import { MESSAGES } from '../src/messages.js';

const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'";
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../styles.css', import.meta.url), 'utf8');

function withPage(run) {
  const dom = createDom();
  try {
    run(dom.document);
  } finally {
    dom.cleanup();
  }
}

test('NFR-2 CSP meta is the first child of head with the exact policy', () => {
  withPage((document) => {
    const first = document.head.firstElementChild;
    assert.equal(first.tagName, 'META');
    assert.equal(first.getAttribute('http-equiv'), 'Content-Security-Policy');
    assert.equal(first.getAttribute('content'), CSP);
  });
});

test('FR-16 F1 text is present in the static HTML and visible without JavaScript', () => {
  withPage((document) => {
    const fallback = document.querySelector('#file-fallback');
    assert.equal(fallback.textContent, MESSAGES.F1);
    assert.equal(fallback.hasAttribute('hidden'), false);
  });
});

test('FR-15 NFR-6 status region is polite and present at load', () => {
  withPage((document) => {
    const status = document.querySelector('#status');
    assert.equal(status.getAttribute('role'), 'status');
    assert.equal(status.getAttribute('aria-live'), 'polite');
    assert.equal(status.textContent, '');
  });
});

test('NFR-8 alert regions and list element exist with expected ids', () => {
  withPage((document) => {
    for (const id of ['add-error', 'storage-status', 'list-status']) {
      assert.equal(document.getElementById(id).getAttribute('role'), 'alert', id);
    }
    assert.equal(document.getElementById('task-list').tagName, 'UL');
  });
});

test('FR-1 NFR-6 form has a label tied to the input and a submit button', () => {
  withPage((document) => {
    const label = document.querySelector('label[for="title-input"]');
    assert.ok(label);
    assert.equal(document.querySelector('#add-form').getAttribute('novalidate'), '');
    assert.equal(document.querySelector('#add-form button[type="submit"]').textContent, 'Add Task');
    const described = document.querySelector('#title-input').getAttribute('aria-describedby').split(' ');
    for (const id of described) {
      assert.ok(document.getElementById(id), id);
    }
  });
});

test('NFR-1 NFR-2 no inline script, style attribute, maxlength or external URL', () => {
  assert.equal(/style\s*=/i.test(html), false);
  assert.equal(/maxlength/i.test(html), false);
  assert.equal(/https?:\/\//i.test(html), false);
  assert.equal(/\s(href|src)\s*=\s*["']\/\//i.test(html), false);
  withPage((document) => {
    const scripts = Array.from(document.querySelectorAll('script'));
    assert.equal(scripts.length, 1);
    assert.equal(scripts[0].getAttribute('type'), 'module');
    assert.equal(scripts[0].getAttribute('src'), 'src/main.js');
    assert.equal(scripts[0].textContent, '');
  });
});

test('FR-9 NFR-7 styles.css has completed, hidden, focus-visible and forced-colors rules', () => {
  assert.match(css, /\.task-title\.completed\s*{[^}]*line-through/);
  assert.match(css, /\.visually-hidden\s*{/);
  assert.match(css, /:focus-visible\s*{[^}]*outline/);
  assert.match(css, /@media \(forced-colors: active\)/);
});
