import { db } from '../db'
import type { Task, WorkChunk } from '../types'
import { manilaDateKey, manilaDayStart, previousManilaDateKey } from './date'

const DAILY_XP_CAP = 120
const DAILY_WORK_XP_CAP = 60
const MIN_TASK_AGE = 60_000
const MIN_WORK_BLOCK = 5 * 60_000

function nextStreak(current: number, lastDate?: string, at = Date.now()): { streak: number; date: string } {
  const date = manilaDateKey(at)
  if (lastDate === date) return { streak: current, date }
  return { streak: lastDate === previousManilaDateKey(date) ? current + 1 : 1, date }
}

function taskReward(difficulty: Task['difficulty']): { xp: number; coins: number } {
  if (difficulty === 'easy') return { xp: 10, coins: 2 }
  if (difficulty === 'medium') return { xp: 20, coins: 4 }
  return { xp: 35, coins: 6 }
}

export async function completeTaskWithReward(taskId: string): Promise<{ task: Task; xp: number; coins: number; eligible: boolean }> {
  return db.transaction('rw', db.tasks, db.duckState, db.transactions, db.auditLogs, async () => {
    const task = await db.tasks.get(taskId)
    if (!task) throw new Error('This task no longer exists.')
    if (task.completedAt) return { task, xp: 0, coins: 0, eligible: false }
    const now = Date.now()
    const completed: Task = {
      ...task,
      completedAt: now,
      updatedAt: now,
      status: task.deadline >= now ? 'on_time' : 'late_passed',
      calendarUid: task.calendarUid ?? `task-${task.id}@quacktrack.local`,
    }
    await db.tasks.put(completed)
    await db.auditLogs.add({ id: crypto.randomUUID(), recordId: task.id, action: 'completed', timestamp: now, details: `Completed ${completed.status}.` })

    const eligible = now - task.createdAt >= MIN_TASK_AGE
    if (!eligible) return { task: completed, xp: 0, coins: 0, eligible: false }
    const duck = await db.duckState.get('main')
    if (!duck) throw new Error('Local companion data is missing; the completion and reward were not saved.')

    const dayStart = manilaDayStart(now)
    const xpTransactions = await db.transactions.where('type').equals('xp').filter(tx => tx.createdAt >= dayStart).toArray()
    const dailyXP = xpTransactions.reduce((sum, tx) => sum + tx.amount, 0)
    const reward = taskReward(task.difficulty)
    const xp = Math.min(reward.xp, Math.max(0, DAILY_XP_CAP - dailyXP))
    const awardedCoins = reward.coins

    if (xp > 0) await db.transactions.put({ id: `task:${task.id}:xp`, type: 'xp', amount: xp, reason: 'Eligible task completion', sourceId: task.id, createdAt: now })
    await db.transactions.put({ id: `task:${task.id}:coins`, type: 'coins', amount: awardedCoins, reason: 'Eligible task completion', sourceId: task.id, createdAt: now })
    const streak = nextStreak(duck.streak, duck.lastQualifyingDate)
    await db.duckState.update('main', { xp: duck.xp + xp, level: Math.floor((duck.xp + xp) / 100) + 1, coins: duck.coins + awardedCoins, streak: streak.streak, lastQualifyingDate: streak.date })
    await db.auditLogs.add({ id: crypto.randomUUID(), recordId: task.id, action: 'rewarded', timestamp: now, details: `Issued ${xp} XP and ${awardedCoins} coins.` })
    return { task: completed, xp, coins: awardedCoins, eligible: true }
  })
}

export async function finishWorkBlock(input: { taskId?: string; startedAt: number; endedAt: number; accomplishmentNote: string }): Promise<WorkChunk> {
  const activeDuration = Math.max(0, Math.min(input.endedAt - input.startedAt, 60 * 60_000))
  if (activeDuration < MIN_WORK_BLOCK) throw new Error('A focus block needs at least five minutes to qualify for rewards.')
  return db.transaction('rw', db.workChunks, db.duckState, db.transactions, db.auditLogs, async () => {
    const id = crypto.randomUUID()
    const duck = await db.duckState.get('main')
    if (!duck) throw new Error('Local companion data is missing.')
    const dayStart = manilaDayStart(input.endedAt)
    const todayXP = await db.transactions.where('type').equals('xp').filter(tx => tx.createdAt >= dayStart).toArray()
    const totalXP = todayXP.reduce((sum, tx) => sum + tx.amount, 0)
    const workXP = todayXP.filter(tx => tx.reason === 'Meaningful work block').reduce((sum, tx) => sum + tx.amount, 0)
    const awardedXP = Math.min(5, Math.max(0, DAILY_XP_CAP - totalXP), Math.max(0, DAILY_WORK_XP_CAP - workXP))
    const chunk: WorkChunk = { id, ...input, activeDuration, xpAwarded: awardedXP }
    await db.workChunks.add(chunk)
    if (awardedXP > 0) await db.transactions.add({ id: `work:${id}:xp`, type: 'xp', amount: awardedXP, reason: 'Meaningful work block', sourceId: id, createdAt: input.endedAt })
    const streak = nextStreak(duck.streak, duck.lastQualifyingDate, input.endedAt)
    await db.duckState.update('main', { xp: duck.xp + awardedXP, level: Math.floor((duck.xp + awardedXP) / 100) + 1, streak: streak.streak, lastQualifyingDate: streak.date })
    await db.auditLogs.add({ id: crypto.randomUUID(), recordId: id, action: 'rewarded', timestamp: input.endedAt, details: `Recorded a ${Math.floor(activeDuration / 60000)} minute work block.` })
    return chunk
  })
}

export function isRewardEligible(task: Task, now = Date.now()): boolean {
  return now - task.createdAt >= MIN_TASK_AGE
}
