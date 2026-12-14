import { MESSAGES, tooLongMessage } from '../messages.js';

export const MAX_TITLE_LENGTH = 255;

function countCodePoints(text) {
  return Array.from(text).length;
}

/** Validates a raw title; returns {ok:true,title} or {ok:false,error,reason}. */
export function validateTitle(raw) {
  const title = typeof raw === 'string' ? raw.trim() : '';
  if (title.length === 0) {
    return { ok: false, error: MESSAGES.E1, reason: 'empty' };
  }
  if (countCodePoints(title) > MAX_TITLE_LENGTH) {
    return { ok: false, error: tooLongMessage(MAX_TITLE_LENGTH), reason: 'tooLong' };
  }
  return { ok: true, title };
}

/** True when a stored title is a non-blank string of at most MAX_TITLE_LENGTH code points. */
export function isValidStoredTitle(raw) {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return false;
  }
  return countCodePoints(raw) <= MAX_TITLE_LENGTH;
}
