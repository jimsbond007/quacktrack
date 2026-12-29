import type { Task } from '../types'

export interface CapacityWarning {
  dueAt: number
  plannedMinutes: number
  availableMinutes: number
  shortageMinutes: number
}

const DAY_MS = 24 * 60 * 60 * 1000

function localDayStart(value: number): number {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

export function findCapacityWarning(
  tasks: readonly Task[],
  dailyStudyMinutes: number,
  now = Date.now(),
): CapacityWarning | undefined {
  if (!Number.isSafeInteger(dailyStudyMinutes) || dailyStudyMinutes < 0) {
    throw new RangeError('Daily study time must be a non-negative whole number of minutes.')
  }

  const activeTasks = tasks.filter(task => !task.deletedAt && !task.completedAt && task.deadline >= now)
  const dueDates = [...new Set(activeTasks.map(task => localDayStart(task.deadline)))].sort((a, b) => a - b)
  const today = localDayStart(now)

  for (const dueAt of dueDates) {
    const plannedMinutes = activeTasks
      .filter(task => localDayStart(task.deadline) <= dueAt)
      .reduce((sum, task) => sum + task.estimatedMinutes, 0)
    const daysAvailable = Math.max(0, Math.floor((dueAt - today) / DAY_MS) + 1)
    const availableMinutes = dailyStudyMinutes * daysAvailable
    if (plannedMinutes > availableMinutes) {
      return {
        dueAt,
        plannedMinutes,
        availableMinutes,
        shortageMinutes: plannedMinutes - availableMinutes,
      }
    }
  }
}
