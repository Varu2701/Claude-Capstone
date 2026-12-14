import { readFileSync, existsSync } from 'node:fs';
import { JSDOM } from 'jsdom';

const INDEX_URL = new URL('../../index.html', import.meta.url);
const EMPTY_PAGE = '<!doctype html><html><head></head><body></body></html>';

function loadHtml(html) {
  if (typeof html === 'string') {
    return html;
  }
  return existsSync(INDEX_URL) ? readFileSync(INDEX_URL, 'utf8') : EMPTY_PAGE;
}

/** Builds an isolated jsdom window from the given HTML, or from index.html when present. */
export function createDom(html) {
  const dom = new JSDOM(loadHtml(html), { url: 'http://127.0.0.1/' });
  const { window } = dom;
  return { window, document: window.document, cleanup: () => window.close() };
}
