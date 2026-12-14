/** Manual clock: now() returns milliseconds, advance(ms) moves it forward. */
export function createFakeClock(start = 0) {
  let current = start;
  return {
    now: () => current,
    advance(ms) {
      current += ms;
    },
  };
}
