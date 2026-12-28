import { db } from '../db'
import type { ActivityNotification, Task } from '../types'
import { manilaParts } from './date'

const DAY = 24 * 60 * 60 * 1000

function dayOfReminder(deadline: number): number {
  const { year, month, day } = manilaParts(deadline)
  return Date.UTC(year, month - 1, day)
}

function buildCandidates(task: Task, now: number): ActivityNotification[] {
  const stages = [
    { type: 'three_day' as const, triggerAt: task.deadline - 3 * DAY, title: 'Deadline in 3 days', message: `${task.title} is coming up in three days.` },
    { type: 'one_day' as const, triggerAt: task.deadline - DAY, title: 'Deadline tomorrow', message: `${task.title} is due tomorrow.` },
    { type: 'day_of' as const, triggerAt: Math.min(dayOfReminder(task.deadline), task.deadline), title: 'Due today', message: `${task.title} is due today. You’ve got this.` },
  ]
  const current = stages.filter(stage => stage.triggerAt <= now && now <= task.deadline).at(-1)
  if (!current) return []
  return [{
    id: `${task.id}:${task.deadline}:${current.type}`,
    taskId: task.id,
    type: current.type,
    title: current.title,
    message: current.message,
    triggerAt: current.triggerAt,
    createdAt: now,
  }]
}

export async function checkDueNotifications(tasks: Task[], showWebNotification: boolean): Promise<number> {
  const now = Date.now()
  const candidates = tasks.filter(task => !task.deletedAt && !task.completedAt).flatMap(task => buildCandidates(task, now))
  if (!candidates.length) return 0
  const existing = new Set((await db.notifications.bulkGet(candidates.map(item => item.id))).filter(Boolean).map(item => item!.id))
  const fresh = candidates.filter(item => !existing.has(item.id))
  if (!fresh.length) return 0
  await db.notifications.bulkAdd(fresh)
  if (showWebNotification && 'Notification' in window && Notification.permission === 'granted') {
    const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
    await Promise.all(fresh.map(item => registration
      ? registration.showNotification(item.title, { body: item.message, icon: '/icons/icon-192.png', tag: item.id, data: { taskId: item.taskId } })
      : Promise.resolve(new Notification(item.title, { body: item.message, icon: '/icons/icon-192.png', tag: item.id }))))
  }
  return fresh.length
}
