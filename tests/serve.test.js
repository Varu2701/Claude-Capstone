import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { createStaticServer, resolveRequestPath } from '../scripts/serve.js';

const NOT_FOUND_PATHS = [
  '/..', '/../', '/..\\', '/%2e%2e', '/%2e%2e/package.json', '/src/../package.json', '/src/%2e%2e/package.json',
  '/%5c', '/%5C', '/src%5cmain.js', '/src\\main.js', '/%00', '/src/main.js%00.html', '/C:', '/C%3A', '/C:/x.html',
  'C:\\x.html', '//etc/passwd.html', '/SRC/main.js', '/Index.html', '/package.json', '/scripts/serve.js',
  '/.git/config', '/tests/title.test.js', '/src/data.json', '/src/', '/src', '/src//main.js', '/src/./main.js',
  '/tests/manual/checklist.md', '/tests/manual',
];

for (const urlPath of NOT_FOUND_PATHS) {
  test(`NFR-10 resolveRequestPath rejects ${JSON.stringify(urlPath)} with 404`, () => {
    assert.deepEqual(resolveRequestPath(urlPath), { ok: false, status: 404 });
  });
}

for (const urlPath of ['/%zz', '/src/%E0%A4%A', '/%']) {
  test(`NFR-10 resolveRequestPath returns 400 for malformed encoding ${JSON.stringify(urlPath)}`, () => {
    assert.deepEqual(resolveRequestPath(urlPath), { ok: false, status: 400 });
  });
}

test('NFR-10 resolveRequestPath returns 400 for a non-string input', () => {
  assert.deepEqual(resolveRequestPath(undefined), { ok: false, status: 400 });
});

const ACCEPTED = {
  '/': 'index.html',
  '/index.html': 'index.html',
  'index.html': 'index.html',
  '/styles.css': 'styles.css',
  '/src/main.js': 'src/main.js',
  '/src/ui/view.js': 'src/ui/view.js',
  '/tests/manual/perf.html': 'tests/manual/perf.html',
  '/tests/manual/perf.js': 'tests/manual/perf.js',
  '/index.html?x=1': 'index.html',
};

for (const [urlPath, relative] of Object.entries(ACCEPTED)) {
  test(`FR-16 resolveRequestPath accepts ${JSON.stringify(urlPath)}`, () => {
    const result = resolveRequestPath(urlPath);
    assert.equal(result.ok, true);
    assert.ok(path.isAbsolute(result.file));
    assert.equal(result.file.split(path.sep).join('/').endsWith(`/${relative}`), true);
  });
}

async function withServer(run) {
  const server = createStaticServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  try {
    const { address, port } = server.address();
    assert.equal(address, '127.0.0.1');
    await run(`http://127.0.0.1:${port}`);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve) => server.close(resolve));
  }
}

test('NFR-10 JS is served as text/javascript and every response carries nosniff', async () => {
  await withServer(async (base) => {
    const script = await fetch(`${base}/src/main.js`);
    assert.equal(script.status, 200);
    assert.equal(script.headers.get('content-type'), 'text/javascript; charset=utf-8');
    assert.equal(script.headers.get('x-content-type-options'), 'nosniff');
    await script.arrayBuffer();

    const page = await fetch(`${base}/`);
    assert.equal(page.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.match(await page.text(), /<title>To-Do<\/title>/);

    const css = await fetch(`${base}/styles.css`);
    assert.equal(css.headers.get('content-type'), 'text/css; charset=utf-8');
    await css.arrayBuffer();

    for (const [url, status] of [['/package.json', 404], ['/%zz', 400], ['/src/missing.js', 404]]) {
      const rejected = await fetch(`${base}${url}`);
      assert.equal(rejected.status, status);
      assert.equal(rejected.headers.get('x-content-type-options'), 'nosniff');
      const body = await rejected.text();
      assert.equal(body.includes(path.sep), false);
      assert.equal(body.includes('package'), false);
    }
  });
});

test('NFR-10 HEAD returns headers without a body and other methods return 405', async () => {
  await withServer(async (base) => {
    const head = await fetch(`${base}/styles.css`, { method: 'HEAD' });
    assert.equal(head.status, 200);
    assert.equal(head.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(await head.text(), '');

    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
      const response = await fetch(`${base}/`, { method, body: method === 'DELETE' ? undefined : 'x' });
      assert.equal(response.status, 405, method);
      assert.equal(response.headers.get('x-content-type-options'), 'nosniff');
      await response.arrayBuffer();
    }
  });
});
