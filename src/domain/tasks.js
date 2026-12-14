/** Appends a new pending task with a fresh id; title must already be validated. */
export function addTask(tasks, title, newId) {
  return [...tasks, { id: newId(), title, completed: false }];
}

function replaceTask(tasks, id, change) {
  return tasks.map((task) => (task.id === id ? { ...task, ...change(task) } : { ...task }));
}

/** Flips the completed flag of the task with the given id. */
export function toggleTask(tasks, id) {
  return replaceTask(tasks, id, (task) => ({ completed: !task.completed }));
}

/** Replaces the title of the task with the given id; title must already be validated. */
export function editTitle(tasks, id, title) {
  return replaceTask(tasks, id, () => ({ title }));
}

/** Removes only the task with the given id. */
export function deleteTask(tasks, id) {
  return tasks.filter((task) => task.id !== id).map((task) => ({ ...task }));
}
