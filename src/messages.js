export const MESSAGES = Object.freeze({
  E1: 'Task title is required.',
  E3: 'Unable to save the task. Please try again.',
  E4: 'Saved tasks could not be read. Your stored data has not been changed.',
  E5: 'Storage is unavailable, so tasks cannot be saved in this browser.',
  SM1: 'Task added',
  SM2: 'Task updated',
  SM3: 'Task marked completed',
  SM4: 'Task marked pending',
  SM5: 'Task deleted',
  F1: 'This app must be opened through a web server. Run npm start.',
});

/** Builds the E2 text for the given maximum title length. */
export function tooLongMessage(max) {
  return `Task title must be ${max} characters or fewer.`;
}
