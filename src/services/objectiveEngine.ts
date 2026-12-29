import { db, type ObjectiveRecord } from '../db'
import { objectiveCatalog } from '../data/objectives'
import { evaluateProgress } from './achievementEngine'
import { manilaDateKey, manilaDayStart } from './date'

const DAY_MS = 86_400_000
const DAILY_XP_CAP = 120
const DAILY_COIN_CAP = 80

function periodWindow(now: number, period: 'daily' | 'weekly' | 'lifetime') {
  const dayStart = manilaDayStart(now)
  if (period === 'daily') return { key: manilaDateKey(now), from: dayStart }
  if (period === 'lifetime') return { key: 'all-time', from: 0 }
  const [year, month, day] = manilaDateKey(now).split('-').map(Number)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay()
  const mondayOffset = weekday === 0 ? 6 : weekday - 1
  const from = dayStart - mondayOffset * DAY_MS
  return { key: manilaDateKey(from), from }
}

function taskCompletedAt(task: { completedAt?: number }, from: number): boolean {
  return task.completedAt !== undefined && task.completedAt >= from
}

export async function syncObjectives(now = Date.now()): Promise<ObjectiveRecord[]> {
  const [tasks, chunks, audits, games, subjects, objectives, duck] = await Promise.all([
    db.tasks.toArray(), db.workChunks.toArray(), db.auditLogs.toArray(), db.gamesStats.toArray(),
    db.subjects.toArray(), db.objectives.toArray(), db.duckState.get('main'),
  ])
  const existing = new Map(objectives.map(item => [item.id, item]))
  const rows = objectiveCatalog.map(definition => {
    const window = periodWindow(now, definition.period)
    const taskRows = tasks.filter(task => !task.deletedAt && taskCompletedAt(task, window.from))
    const chunkRows = chunks.filter(chunk => chunk.startedAt >= window.from)
    const auditRows = audits.filter(item => item.timestamp >= window.from)
    const gameRows = games.filter(item => item.playedAt >= window.from)
    const subjectsInFocus = new Set(chunkRows.map(chunk => {
      const task = chunk.taskId ? tasks.find(item => item.id === chunk.taskId) : undefined
      return task?.subject.trim().toLocaleLowerCase() || ''
    }).filter(Boolean))
    const completedSubjects = new Set(taskRows.map(task => task.subject.trim().toLocaleLowerCase()).filter(Boolean))
    const subjectMinutes = new Map<string, number>()
    chunkRows.forEach(chunk => {
      const task = chunk.taskId ? tasks.find(item => item.id === chunk.taskId) : undefined
      const subject = task?.subject.trim().toLocaleLowerCase()
      if (subject) subjectMinutes.set(subject, (subjectMinutes.get(subject) ?? 0) + chunk.activeDuration)
    })
    const todayTasks = tasks.filter(task => !task.deletedAt && taskCompletedAt(task, manilaDayStart(now)))
    const todayChunks = chunks.filter(chunk => chunk.startedAt >= manilaDayStart(now))
    const allGameRows = games.filter(item => item.playedAt >= window.from)
    const dailyOfflineAudits = auditRows.filter(item => item.action === 'offline_action')
    const values: Record<string, number> = {
      tasks_completed: taskRows.length,
      weekly_tasks_completed: taskRows.length,
      focus_minutes: Math.floor(chunkRows.reduce((sum, item) => sum + item.activeDuration, 0) / 60_000),
      weekly_focus_minutes: Math.floor(chunkRows.reduce((sum, item) => sum + item.activeDuration, 0) / 60_000),
      today_focus_minutes: Math.floor(todayChunks.reduce((sum, item) => sum + item.activeDuration, 0) / 60_000),
      work_blocks: chunkRows.length,
      weekly_work_blocks: chunkRows.length,
      duck_pets: auditRows.filter(item => item.action === 'pet').length,
      game_correct_answers: gameRows.reduce((sum, item) => sum + item.correctAnswers, 0),
      game_rounds: allGameRows.length,
      game_wins: allGameRows.filter(item => item.score > 0).length,
      mind_games_played: new Set(allGameRows.filter(item => item.category === 'mind').map(item => item.gameId)).size,
      card_games_played: new Set(allGameRows.filter(item => item.category === 'card').map(item => item.gameId)).size,
      high_score_rounds: allGameRows.filter(item => item.totalQuestions > 0 && item.correctAnswers / item.totalQuestions >= .8).length,
      weekly_active_days: new Set([...taskRows.map(item => manilaDateKey(item.completedAt!)), ...chunkRows.map(item => manilaDateKey(item.startedAt))]).size,
      weekly_on_time: taskRows.filter(item => item.status === 'on_time').length,
      subjects_touched: subjectsInFocus.size,
      completed_subjects: completedSubjects.size,
      subject_tasks_completed: taskRows.filter(item => item.subject.trim()).length,
      subjects_added: subjects.length,
      coded_subjects: subjects.filter(item => item.courseCode?.trim()).length,
      top_subject_minutes: Math.floor(Math.max(0, ...subjectMinutes.values()) / 60_000),
      offline_actions: dailyOfflineAudits.length,
      offline_task_completions: auditRows.filter(item => item.action === 'offline_task_completed').length,
      offline_days: new Set(dailyOfflineAudits.map(item => manilaDateKey(item.timestamp))).size,
      offline_game_rounds: gameRows.filter(item => item.offline).length,
      streak_days: duck?.streak ?? 0,
      level: duck?.level ?? 1,
      objectives_claimed: objectives.filter(item => item.claimedAt).length,
    }
    if (definition.metric === 'focus_hours') values.focus_hours = Math.floor(values.focus_minutes / 60)
    const old = existing.get(definition.id)
    const samePeriod = old?.periodKey === window.key
    const actual = Math.max(0, values[definition.metric] ?? 0)
    return {
      id: definition.id,
      progress: Math.min(definition.target, actual),
      periodKey: window.key,
      updatedAt: now,
      ...(samePeriod && old?.claimedAt ? { claimedAt: old.claimedAt } : {}),
    }
  })
  await db.objectives.bulkPut(rows)
  return rows
}

export async function claimObjectiveReward(objectiveId: string): Promise<{ coins: number; xp: number }> {
  const definition = objectiveCatalog.find(item => item.id === objectiveId)
  if (!definition) throw new Error('This objective is not in the current catalog.')
  const currentRows = await syncObjectives()
  const state = currentRows.find(item => item.id === objectiveId)
  if (!state || state.progress < definition.target) throw new Error('Finish this objective before claiming its reward.')
  const result = await db.transaction('rw', [db.objectives, db.transactions, db.duckState, db.auditLogs], async () => {
    const record = await db.objectives.get(objectiveId)
    if (!record || record.periodKey !== state.periodKey || record.progress < definition.target) throw new Error('This objective has changed. Refresh and try again.')
    if (record.claimedAt) throw new Error('This objective reward has already been claimed.')
    const now = Date.now()
    const todayTransactions = await db.transactions.where('createdAt').aboveOrEqual(manilaDayStart(now)).toArray()
    const xpUsed = todayTransactions.filter(item => item.type === 'xp' && item.amount > 0).reduce((sum, item) => sum + item.amount, 0)
    const coinsUsed = todayTransactions.filter(item => item.type === 'coins' && item.amount > 0).reduce((sum, item) => sum + item.amount, 0)
    const xp = Math.min(definition.rewardXp, Math.max(0, DAILY_XP_CAP - xpUsed))
    const coins = Math.min(definition.rewardCoins, Math.max(0, DAILY_COIN_CAP - coinsUsed))
    const duck = await db.duckState.get('main')
    if (!duck) throw new Error('Local companion data is unavailable.')
    await db.objectives.update(objectiveId, { claimedAt: now })
    if (xp) await db.transactions.put({ id: `objective:${objectiveId}:${state.periodKey}:xp`, type: 'xp', amount: xp, reason: 'Objective reward', sourceId: objectiveId, createdAt: now })
    if (coins) await db.transactions.put({ id: `objective:${objectiveId}:${state.periodKey}:coins`, type: 'coins', amount: coins, reason: 'Objective reward', sourceId: objectiveId, createdAt: now })
    await db.duckState.update('main', { xp: duck.xp + xp, coins: duck.coins + coins, level: Math.floor((duck.xp + xp) / 100) + 1 })
    await db.auditLogs.add({ id: crypto.randomUUID(), recordId: objectiveId, action: 'objective_claimed', timestamp: now, details: `Claimed ${xp} XP and ${coins} coins.` })
    return { coins, xp }
  })
  await evaluateProgress()
  return result
}
