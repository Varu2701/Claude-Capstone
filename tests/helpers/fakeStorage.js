function quotaError() {
  const error = new Error('The quota has been exceeded.');
  error.name = 'QuotaExceededError';
  return error;
}

function shouldFail(failOn, method, key, callCount) {
  if (!failOn || failOn.method !== method) {
    return false;
  }
  if (failOn.key !== undefined && failOn.key !== key) {
    return false;
  }
  return callCount >= (failOn.fromCall ?? 1);
}

/**
 * Storage-like fake. failOn = {method:'getItem'|'setItem'|'removeItem', key?, fromCall?}
 * makes matching calls (the Nth matching call onward) throw a quota-style error.
 */
export function createFakeStorage({ failOn, initial } = {}) {
  const map = new Map(Object.entries(initial ?? {}));
  const calls = [];
  const counts = { getItem: 0, setItem: 0, removeItem: 0 };

  function record(method, key, value) {
    calls.push(value === undefined ? { method, key } : { method, key, value });
    counts[method] += 1;
    if (shouldFail(failOn, method, key, counts[method])) {
      throw quotaError();
    }
  }

  return {
    getItem(key) {
      record('getItem', key);
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      record('setItem', key, String(value));
      map.set(key, String(value));
    },
    removeItem(key) {
      record('removeItem', key);
      map.delete(key);
    },
    raw: map,
    calls,
  };
}
