const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/** True when id is a string made only of letters, digits, "_" and "-", 1-64 long. */
export function isValidId(id) {
  return typeof id === 'string' && ID_PATTERN.test(id);
}

/** Returns newId(): crypto.randomUUID when available, else time + counter + random in base 36. */
export function createIdGenerator({ crypto, now, random }) {
  let counter = 0;
  function newFallbackId() {
    counter += 1;
    const time = Math.floor(now()).toString(36);
    const noise = Math.floor(random() * 36 ** 6).toString(36);
    return `${time}-${counter.toString(36)}-${noise}`;
  }
  return function newId() {
    if (crypto && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return newFallbackId();
  };
}
