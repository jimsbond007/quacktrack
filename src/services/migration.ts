import type { Task } from '../types'

export function normalizeTaskRecord(task: Task): Task {
  return {
    ...task,
    calendarSequence: task.calendarSequence ?? 0,
    calendarUid: task.calendarUid ?? `task-${task.id}@quacktrack.local`,
    subtasks: task.subtasks ?? [],
  }
}
