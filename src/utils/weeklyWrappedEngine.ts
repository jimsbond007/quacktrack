import { db } from '../db'
import { achievementCatalog } from '../data/achievements'
import type { Icon3DName } from '../data/icon3d'
import type { Task, WorkChunk } from '../types'
import { manilaDateKey, manilaParts } from '../services/date'

const DAY_MS = 86_400_000
const TIME_ZONE = 'Asia/Manila'

export interface WrappedDay {
  key: string
  shortLabel: string
  label: string
  completed: number
  workBlocks: number
  activity: number
}

export interface WrappedAchievement {
  id: string
  title: string
  description: string
  icon3d: Icon3DName
  unlockedAt: number
}

export interface WrappedSubject {
  subject: string
  courseCode?: string
  minutes: number
  workBlocks: number
  tasksListed: number
  tasksCompleted: number
}

export type WrappedPersona = 'Zero-Crunch Tactician' | 'Early Quack' | 'Brownout Survivor' | 'Comeback Paddler' | 'Steady Pacer' | 'Gentle Starter'

export interface WeeklyWrappedStats {
  weekKey: string
  weekStart: number
  weekEnd: number
  dateRange: string
  days: WrappedDay[]
  tasksCompleted: number
  onTime: number
  latePassed: number
  workBlocks: number
  focusMinutes: number
  topSubjects: WrappedSubject[]
  previousTasksCompleted: number
  taskDelta: number
  currentStreak: number
  xpGained: number
  coinsEarned: number
  achievements: WrappedAchievement[]
  peakDay: WrappedDay
  peakHourLabel: string
  peakWorkBlocks: number
  persona: WrappedPersona
  personaDescription: string
  duckLevel: number
}

function weekBounds(timestamp: number): { start: number; end: number; key: string } {
  const { year, month, day } = manilaParts(timestamp)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  const mondayOffset = weekday === 0 ? 6 : weekday - 1
  const start = Date.UTC(year, month - 1, day - mondayOffset) - 8 * 60 * 60 * 1000
  return { start, end: start + 7 * DAY_MS, key: manilaDateKey(start) }
}

function shortDate(timestamp: number): string {
  return new Intl.DateTimeFormat('en-PH', { timeZone: TIME_ZONE, month: 'short', day: 'numeric' }).format(timestamp)
}

function rangeLabel(start: number, end: number): string {
  return `${shortDate(start)} – ${shortDate(end - 1)}`
}

function getHourLabel(chunks: WorkChunk[]): string {
  if (!chunks.length) return 'Anytime is a good time'
  const bins = new Map<string, number>([['Morning', 0], ['Afternoon', 0], ['Evening', 0], ['Night', 0]])
  for (const chunk of chunks) {
    const hour = manilaParts(chunk.startedAt).hour
    const period = hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : hour < 21 ? 'Evening' : 'Night'
    bins.set(period, (bins.get(period) ?? 0) + 1)
  }
  return [...bins].sort((a, b) => b[1] - a[1])[0][0]
}

function toDayRows(start: number): WrappedDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const dayStart = start + index * DAY_MS
    return {
      key: manilaDateKey(dayStart),
      shortLabel: new Intl.DateTimeFormat('en-PH', { timeZone: TIME_ZONE, weekday: 'short' }).format(dayStart),
      label: new Intl.DateTimeFormat('en-PH', { timeZone: TIME_ZONE, weekday: 'long' }).format(dayStart),
      completed: 0,
      workBlocks: 0,
      activity: 0,
    }
  })
}

function addActivity(days: WrappedDay[], timestamp: number, kind: 'completed' | 'work'): void {
  const key = manilaDateKey(timestamp)
  const day = days.find(item => item.key === key)
  if (!day) return
  day.activity += 1
  if (kind === 'completed') day.completed += 1
  else day.workBlocks += 1
}

function countTasks(tasks: Task[], start: number, end: number): Task[] {
  return tasks.filter(task => !task.deletedAt && task.completedAt !== undefined && task.completedAt >= start && task.completedAt < end)
}

function personaFor(input: {
  hasBrownout: boolean
  onTime: number
  completed: number
  hasEarlyWork: boolean
  cameBack: boolean
  activeDays: number
}): { persona: WrappedPersona; description: string } {
  if (input.hasBrownout) return { persona: 'Brownout Survivor', description: 'You kept your rhythm through a power interruption.' }
  if (input.cameBack) return { persona: 'Comeback Paddler', description: 'You found your way back and made another little step.' }
  if (input.completed > 0 && input.onTime === input.completed) return { persona: 'Zero-Crunch Tactician', description: 'You made room for your work and met every finished deadline.' }
  if (input.hasEarlyWork) return { persona: 'Early Quack', description: 'A little head start gave your week some breathing room.' }
  if (input.activeDays >= 4) return { persona: 'Steady Pacer', description: 'Small, steady effort carried you through the week.' }
  return { persona: 'Gentle Starter', description: 'You showed up in your own way. That counts.' }
}

export async function computeWeeklyWrapped(now = Date.now()): Promise<WeeklyWrappedStats> {
  const currentBounds = weekBounds(now)
  const previousBounds = { start: currentBounds.start - 7 * DAY_MS, end: currentBounds.start }
  const [tasks, chunks, transactions, achievements, audits, duck, subjects] = await Promise.all([
    db.tasks.toArray(),
    db.workChunks.toArray(),
    db.transactions.toArray(),
    db.achievements.toArray(),
    db.auditLogs.toArray(),
    db.duckState.get('main'),
    db.subjects.toArray(),
  ])
  if (!duck) throw new Error('Local companion data is unavailable for Weekly Wrapped.')

  const currentTasks = countTasks(tasks, currentBounds.start, currentBounds.end)
  const previousTasks = countTasks(tasks, previousBounds.start, previousBounds.end)
  const currentChunks = chunks.filter(chunk => chunk.startedAt >= currentBounds.start && chunk.startedAt < currentBounds.end)
  const taskById = new Map(tasks.map(task => [task.id, task]))
  const subjectStats = new Map<string, { subject: string; courseCode?: string; milliseconds: number; workBlocks: number; tasksListed: number; tasksCompleted: number }>()
  const subjectByName = new Map(subjects.map(item => [item.name.trim().toLocaleLowerCase(), item]))
  const getSubjectStats = (subjectName: string) => {
    const name = subjectName.trim()
    if (!name) return undefined
    const key = name.toLocaleLowerCase()
    const record = subjectByName.get(key)
    const stats = subjectStats.get(key) ?? {
      subject: record?.name ?? name,
      courseCode: record?.courseCode?.trim() || undefined,
      milliseconds: 0,
      workBlocks: 0,
      tasksListed: 0,
      tasksCompleted: 0,
    }
    subjectStats.set(key, stats)
    return stats
  }
  tasks.filter(task => !task.deletedAt && task.createdAt >= currentBounds.start && task.createdAt < currentBounds.end)
    .forEach(task => {
      const stats = getSubjectStats(task.subject)
      if (stats) stats.tasksListed += 1
    })
  currentTasks.forEach(task => {
    const stats = getSubjectStats(task.subject)
    if (stats) stats.tasksCompleted += 1
  })
  currentChunks.forEach(chunk => {
    const task = chunk.taskId ? taskById.get(chunk.taskId) : undefined
    const stats = task ? getSubjectStats(task.subject) : undefined
    if (!stats) return
    stats.milliseconds += chunk.activeDuration
    stats.workBlocks += 1
  })
  const topSubjects = [...subjectStats.values()]
    .map(stats => ({
      subject: stats.subject,
      courseCode: stats.courseCode,
      minutes: Math.floor(stats.milliseconds / 60_000),
      workBlocks: stats.workBlocks,
      tasksListed: stats.tasksListed,
      tasksCompleted: stats.tasksCompleted,
    }))
    .sort((a, b) => b.minutes - a.minutes || b.tasksCompleted - a.tasksCompleted || b.tasksListed - a.tasksListed || a.subject.localeCompare(b.subject))
    .slice(0, 5)
  const days = toDayRows(currentBounds.start)
  currentTasks.forEach(task => addActivity(days, task.completedAt!, 'completed'))
  currentChunks.forEach(chunk => addActivity(days, chunk.startedAt, 'work'))

  const currentAwards = transactions.filter(item => item.createdAt >= currentBounds.start && item.createdAt < currentBounds.end && item.amount > 0)
  const unlocked = new Map(achievements
    .filter(item => item.unlockedAt !== undefined && item.unlockedAt >= currentBounds.start && item.unlockedAt < currentBounds.end)
    .map(item => [item.id, item.unlockedAt!]))
  const achievementRows = achievementCatalog
    .filter(item => unlocked.has(item.id))
    .map(item => ({ id: item.id, title: item.title, description: item.description, icon3d: item.icon3d, unlockedAt: unlocked.get(item.id)! }))
    .sort((a, b) => a.unlockedAt - b.unlockedAt)

  const peakDay = [...days].sort((a, b) => b.workBlocks - a.workBlocks || b.activity - a.activity)[0]
  const activeDays = days.filter(day => day.activity > 0).length
  const previousActivity = previousTasks.length + chunks.filter(chunk => chunk.startedAt >= previousBounds.start && chunk.startedAt < previousBounds.end).length
  const completed = currentTasks.length
  const onTime = currentTasks.filter(task => task.status === 'on_time').length
  const hasBrownout = audits.some(item => item.action === 'brownout' && item.timestamp >= currentBounds.start && item.timestamp < currentBounds.end)
  const hasEarlyWork = currentChunks.some(chunk => manilaParts(chunk.startedAt).hour < 9)
    || currentTasks.some(task => task.status === 'on_time' && task.deadline - task.completedAt! >= DAY_MS)
  const persona = personaFor({
    hasBrownout,
    onTime,
    completed,
    hasEarlyWork,
    cameBack: previousActivity === 0 && days.some(day => day.activity > 0),
    activeDays,
  })

  return {
    weekKey: currentBounds.key,
    weekStart: currentBounds.start,
    weekEnd: currentBounds.end,
    dateRange: rangeLabel(currentBounds.start, Math.min(currentBounds.end, currentBounds.start + 7 * DAY_MS)),
    days,
    tasksCompleted: completed,
    onTime,
    latePassed: currentTasks.filter(task => task.status === 'late_passed').length,
    workBlocks: currentChunks.length,
    focusMinutes: Math.floor(currentChunks.reduce((sum, chunk) => sum + chunk.activeDuration, 0) / 60_000),
    topSubjects,
    previousTasksCompleted: previousTasks.length,
    taskDelta: completed - previousTasks.length,
    currentStreak: duck.streak,
    xpGained: currentAwards.filter(item => item.type === 'xp').reduce((sum, item) => sum + item.amount, 0),
    coinsEarned: currentAwards.filter(item => item.type === 'coins').reduce((sum, item) => sum + item.amount, 0),
    achievements: achievementRows,
    peakDay,
    peakHourLabel: getHourLabel(currentChunks),
    peakWorkBlocks: peakDay.workBlocks,
    persona: persona.persona,
    personaDescription: persona.description,
    duckLevel: duck.level,
  }
}

export function weeklyWrappedAutoWindow(now = Date.now()): boolean {
  const parts = manilaParts(now)
  const weekday = new Date(Date.UTC(parts.year, parts.month - 1, parts.day)).getUTCDay()
  return (weekday === 0 && parts.hour >= 18) || (weekday === 1 && parts.hour < 12)
}

export function currentWrappedWeekKey(now = Date.now()): string {
  return weekBounds(now).key
}
