export type Task = { id: string; title: string }

const key = 'todo-lab.tasks.v1'
export const titleLimit = 120

function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null || !('id' in value) || !('title' in value)) {
    return false
  }
  const { id, title } = value
  return typeof id === 'string' && id.trim().length > 0 &&
    typeof title === 'string' && title === title.trim() &&
    title.length > 0 && title.length <= titleLimit
}

export function readTasks(): Task[] {
  const stored = localStorage.getItem(key)
  if (stored === null) return []

  const tasks: unknown = JSON.parse(stored)
  if (!Array.isArray(tasks) || !tasks.every(isTask) ||
      new Set(tasks.map(task => task.id)).size !== tasks.length) {
    throw new Error('Invalid task list')
  }
  return tasks
}

export function writeTasks(tasks: Task[]) {
  localStorage.setItem(key, JSON.stringify(tasks))
}
