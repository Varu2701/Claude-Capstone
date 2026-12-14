import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = '127.0.0.1';
const DEFAULT_PORT = 8080;
const MAX_PORT = 65535;
const ALLOWED_FILES = new Set(['index.html', 'styles.css']);
const ALLOWED_PREFIXES = ['src/', 'tests/manual/'];
const FORBIDDEN_CHARACTERS = /[\\\0:]/;
const MIME_TYPES = Object.freeze({
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
});
const STATUS_TEXT = Object.freeze({
  200: 'OK',
  400: 'Bad Request',
  404: 'Not Found',
  405: 'Method Not Allowed',
  500: 'Internal Server Error',
});

function stripQueryAndFragment(urlPath) {
  return urlPath.split(/[?#]/, 1)[0];
}

function decodePath(rawPath) {
  try {
    return { ok: true, value: decodeURIComponent(rawPath) };
  } catch {
    return { ok: false };
  }
}

function hasUnsafeSegment(relativePath) {
  return relativePath.split('/').some((segment) => segment === '' || segment === '.' || segment === '..');
}

function isAllowListed(relativePath) {
  return ALLOWED_FILES.has(relativePath) || ALLOWED_PREFIXES.some((prefix) => relativePath.startsWith(prefix));
}

function isInsideRoot(file) {
  const relative = path.relative(PROJECT_ROOT, file);
  return relative !== '' && !relative.startsWith('..') && !path.isAbsolute(relative);
}

/** Maps a request URL path to a project file: {ok:true, file} or {ok:false, status}. */
export function resolveRequestPath(urlPath) {
  if (typeof urlPath !== 'string') {
    return { ok: false, status: 400 };
  }
  const decoded = decodePath(stripQueryAndFragment(urlPath));
  if (!decoded.ok) {
    return { ok: false, status: 400 };
  }
  if (FORBIDDEN_CHARACTERS.test(decoded.value)) {
    return { ok: false, status: 404 };
  }
  const withoutSlash = decoded.value.startsWith('/') ? decoded.value.slice(1) : decoded.value;
  const relativePath = withoutSlash === '' ? 'index.html' : withoutSlash;
  if (hasUnsafeSegment(relativePath) || !isAllowListed(relativePath)) {
    return { ok: false, status: 404 };
  }
  if (!Object.hasOwn(MIME_TYPES, path.posix.extname(relativePath))) {
    return { ok: false, status: 404 };
  }
  const file = path.resolve(PROJECT_ROOT, ...relativePath.split('/'));
  return isInsideRoot(file) ? { ok: true, file } : { ok: false, status: 404 };
}

function sendBare(response, status, method) {
  response.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
    ...(status === 405 ? { Allow: 'GET, HEAD' } : {}),
  });
  response.end(method === 'HEAD' ? undefined : STATUS_TEXT[status]);
}

async function sendFile(response, file, method) {
  let body;
  try {
    body = await readFile(file);
  } catch {
    sendBare(response, 404, method);
    return;
  }
  response.writeHead(200, {
    'Content-Type': MIME_TYPES[path.extname(file)],
    'Content-Length': body.length,
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(method === 'HEAD' ? undefined : body);
}

/** Creates the dev-only static file server (not started). */
export function createStaticServer() {
  return createServer((request, response) => {
    const { method } = request;
    if (method !== 'GET' && method !== 'HEAD') {
      sendBare(response, 405, method);
      return;
    }
    const resolved = resolveRequestPath(request.url ?? '');
    if (!resolved.ok) {
      sendBare(response, resolved.status, method);
      return;
    }
    sendFile(response, resolved.file, method).catch(() => sendBare(response, 500, method));
  });
}

function readPort(rawPort) {
  const port = Number(rawPort);
  return Number.isInteger(port) && port > 0 && port <= MAX_PORT ? port : DEFAULT_PORT;
}

/** Returns the one-line, stack-free message for a server startup error. */
export function describeServerError(error, port) {
  if (error?.code === 'EADDRINUSE' || error?.code === 'EACCES') {
    return `Port ${port} is unavailable. Set PORT to another value.`;
  }
  return `The server could not start on port ${port}. Set PORT to another value.`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = readPort(process.env.PORT);
  const server = createStaticServer();
  server.on('error', (error) => {
    console.error(describeServerError(error, port));
    process.exitCode = 1;
  });
  server.listen(port, HOST, () => {
    console.log(`Serving on http://${HOST}:${port}/`);
  });
}
