import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = new URL('../', import.meta.url);
const CSP =
  "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'none'; form-action 'none'; base-uri 'none'";
const SKIPPED_DIRECTORIES = new Set(['node_modules', '.git']);
const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}\b/,
  /\bxox[abprs]-[A-Za-z0-9-]{10,}/,
  /\bsk-[A-Za-z0-9]{32,}\b/,
  /\b(?:api[_-]?key|secret|token|password)\s*[:=]\s*['"][A-Za-z0-9+/_-]{16,}['"]/i,
];

function readProjectFile(relative) {
  return readFileSync(new URL(relative, ROOT), 'utf8');
}

function listFiles(directoryUrl) {
  return readdirSync(directoryUrl, { withFileTypes: true }).flatMap((entry) => {
    const child = new URL(entry.name + (entry.isDirectory() ? '/' : ''), directoryUrl);
    if (entry.isDirectory()) {
      return SKIPPED_DIRECTORIES.has(entry.name) ? [] : listFiles(child);
    }
    return [child];
  });
}

const sourceFiles = listFiles(new URL('src/', ROOT));
const sourceText = sourceFiles.map((file) => ({ name: path.basename(file.pathname), text: readFileSync(file, 'utf8') }));
const indexHtml = readProjectFile('index.html');
const packageJson = JSON.parse(readProjectFile('package.json'));

test('NFR-1 src/ is non-empty so the scans below are meaningful', () => {
  assert.ok(sourceText.length >= 8);
});

const BANNED_DOM_TOKENS = ['innerHTML', 'outerHTML', 'insertAdjacentHTML', 'document.write', 'eval', 'new Function'];
for (const token of BANNED_DOM_TOKENS) {
  test(`NFR-1 src/ does not use ${token}`, () => {
    const pattern = new RegExp(`(?<![A-Za-z0-9_$])${token.replace('.', '\\.')}(?![A-Za-z0-9_$])`);
    assert.deepEqual(sourceText.filter((file) => pattern.test(file.text)).map((file) => file.name), []);
  });
}

const BANNED_NETWORK_PATTERNS = {
  fetch: /\bfetch\b/,
  XMLHttpRequest: /XMLHttpRequest/,
  WebSocket: /WebSocket/,
  sendBeacon: /sendBeacon/,
  'dynamic import(': /(?<![A-Za-z0-9_$.])import\s*\(/,
  'http://': /http:\/\//,
  'https://': /https:\/\//,
};
for (const [label, pattern] of Object.entries(BANNED_NETWORK_PATTERNS)) {
  test(`NFR-2 src/ does not contain ${label}`, () => {
    assert.deepEqual(sourceText.filter((file) => pattern.test(file.text)).map((file) => file.name), []);
  });
}

test('NFR-2 index.html has the exact CSP as the first child of head', () => {
  const head = indexHtml.match(/<head>([\s\S]*?)<\/head>/)[1];
  const firstTag = head.trim().match(/^<[^>]+>/)[0];
  assert.equal(firstTag, `<meta http-equiv="Content-Security-Policy" content="${CSP}">`);
  assert.equal(indexHtml.split('Content-Security-Policy').length, 2);
});

test('NFR-2 index.html has no external URLs and no inline style attributes', () => {
  assert.doesNotMatch(indexHtml, /https?:\/\//);
  assert.doesNotMatch(indexHtml, /(?:src|href|action)\s*=\s*["']?\/\//);
  assert.doesNotMatch(indexHtml, /\bstyle\s*=/i);
  assert.doesNotMatch(indexHtml, /<script(?![^>]*\bsrc=)/i);
  assert.doesNotMatch(indexHtml, /\son[a-z]+\s*=/i);
});

test('NFR-12 package.json: no dependencies, one exact-pinned jsdom devDependency, engines, module type', () => {
  assert.equal(Object.hasOwn(packageJson, 'dependencies'), false);
  assert.deepEqual(Object.keys(packageJson.devDependencies), ['jsdom']);
  assert.match(packageJson.devDependencies.jsdom, /^\d+\.\d+\.\d+$/);
  assert.equal(typeof packageJson.engines.node, 'string');
  assert.equal(packageJson.type, 'module');
});

test('NFR-2 no secret-like content in repository files (excluding node_modules and .git)', () => {
  const offenders = [];
  for (const file of listFiles(ROOT)) {
    if (statSync(file).size > 1_000_000) {
      continue;
    }
    const text = readFileSync(file, 'utf8');
    for (const pattern of SECRET_PATTERNS) {
      if (pattern.test(text)) {
        offenders.push(`${path.relative(ROOT.pathname.slice(1), file.pathname.slice(1))} matches ${pattern.source}`);
      }
    }
  }
  assert.deepEqual(offenders, []);
});
