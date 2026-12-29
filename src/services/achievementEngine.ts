import { db, type AchievementRecord, type TitleRecord } from '../db'
import { achievementCatalog, type AchievementDefinition } from '../data/achievements'
import { titleCatalog } from '../data/titles'
import { outfitCatalog } from '../features/duck/outfits'
import { manilaDateKey } from './date'

type AchievementAction = AchievementDefinition['unlockType']

function isWeekend(timestamp: number): boolean {
  const day = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'Asia/Manila' }).format(timestamp)
  return day === 'Sat' || day === 'Sun'
}

function isManilaHourBefore(timestamp: number, hour: number): boolean {
  return Number(new Intl.DateTimeFormat('en-US', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Manila' }).format(timestamp)) < hour
}

function isEveningInManila(timestamp: number): boolean {
  const hour = Number(new Intl.DateTimeFormat('en-US', { hour: '2-digit', hourCycle: 'h23', timeZone: 'Asia/Manila' }).format(timestamp))
  return hour >= 20 && hour < 24
}

async function progressValues() {
  const [tasks, chunks, transactions, audits, outfits, duck] = await Promise.all([
    db.tasks.toArray(), db.workChunks.toArray(), db.transactions.toArray(), db.auditLogs.toArray(),
    db.outfits.toArray(), db.duckState.get('main'),
  ])
  const [backgrounds, games, subjects, objectives, profile] = await Promise.all([
    db.backgrounds.toArray(), db.gamesStats.toArray(), db.subjects.toArray(),
    db.objectives.toArray(), db.profile.get('main'),
  ])
  const completed = tasks.filter(task => !task.deletedAt && !!task.completedAt)
  const eligibleCompleted = completed.filter(task => task.completedAt! - task.createdAt >= 60_000)
  const onTime = eligibleCompleted.filter(task => task.status === 'on_time')
  const earned = transactions.filter(item => item.type === 'coins' && item.amount > 0).reduce((sum, item) => sum + item.amount, 0)
  const spent = transactions.filter(item => item.type === 'coins' && item.amount < 0).reduce((sum, item) => sum + Math.abs(item.amount), 0)
  const rewardDates = [...new Set(audits.filter(item => item.action === 'rewarded').sort((a, b) => a.timestamp - b.timestamp).map(item => manilaDateKey(item.timestamp)))]
  const recentDate = manilaDateKey(Date.now())
  const cutoff = Date.now() - 30 * 86_400_000
  const recentDates = [...new Set(audits.filter(item => item.action === 'rewarded' && item.timestamp >= cutoff).map(item => manilaDateKey(item.timestamp)))]
  const onTimeDates = [...new Set(onTime.map(task => manilaDateKey(task.completedAt!)))]
  const previewIds = new Set(audits.filter(item => item.action === 'outfit_previewed').map(item => item.recordId))
  const equippedIds = new Set(audits.filter(item => item.action === 'outfit_equipped').map(item => item.recordId))
  const verifiedPacks = new Set(audits.filter(item => item.action === 'sound_pack_verified').map(item => item.recordId))
  const themes = new Set(audits.filter(item => item.action === 'theme_used').map(item => item.details))
  const focusedSubjects = new Set(chunks.map(chunk => chunk.taskId ? tasks.find(task => task.id === chunk.taskId)?.subject.trim().toLowerCase() : '').filter(Boolean))
  const completedSubjects = new Set(eligibleCompleted.map(task => task.subject.trim().toLowerCase()).filter(Boolean))
  const completedBySubject = new Map<string, number>()
  eligibleCompleted.forEach(task => {
    const subject = task.subject.trim().toLowerCase()
    if (subject) completedBySubject.set(subject, (completedBySubject.get(subject) ?? 0) + 1)
  })
  const currentWeekStart = Date.now() - 7 * 86_400_000
  const weeklySubjects = new Set(eligibleCompleted
    .filter(task => task.completedAt! >= currentWeekStart)
    .map(task => task.subject.trim().toLowerCase())
    .filter(Boolean))
  const objectiveClaims = objectives.filter(item => item.claimedAt)
  const gameDays = new Set(games.map(game => manilaDateKey(game.playedAt)))
  const offlineDays = new Set(audits.filter(item => item.action === 'offline_action').map(item => manilaDateKey(item.timestamp)))
  const profileCompleted = profile?.nickname.trim() && profile.course.trim() ? 1 : 0
  const clearPlanner = tasks.some(task => !task.deletedAt) && tasks.every(task => task.deletedAt || task.completedAt)
  const comeback = rewardDates.some((date, index) => {
    if (index === 0) return false
    const previous = new Date(`${rewardDates[index - 1]}T12:00:00+08:00`).getTime()
    const current = new Date(`${date}T12:00:00+08:00`).getTime()
    return current - previous >= 7 * 86_400_000
  })
  const values: Record<AchievementAction, number> = {
    tasks_added: audits.filter(item => item.action === 'created').length,
    tasks_completed: eligibleCompleted.length,
    on_time_tasks: onTime.length,
    early_completions: onTime.filter(task => task.deadline - task.completedAt! >= 86_400_000).length,
    on_time_days: onTimeDates.length,
    work_blocks: chunks.length,
    focus_minutes: Math.floor(chunks.reduce((sum, chunk) => sum + chunk.activeDuration, 0) / 60_000),
    streak_days: duck?.streak ?? 0,
    weekend_days: new Set(audits.filter(item => item.action === 'rewarded' && isWeekend(item.timestamp)).map(item => manilaDateKey(item.timestamp))).size,
    qualifying_days_30: recentDates.length,
    early_focus_blocks: chunks.filter(chunk => isManilaHourBefore(chunk.startedAt, 9)).length,
    evening_focus_blocks: chunks.filter(chunk => isEveningInManila(chunk.startedAt)).length,
    focused_subjects: focusedSubjects.size,
    hard_tasks: eligibleCompleted.filter(task => task.difficulty === 'hard').length,
    zero_backlog: clearPlanner ? 1 : 0,
    zero_backlog_three: clearPlanner && completed.length >= 3 ? 1 : 0,
    duck_pets: audits.filter(item => item.action === 'pet').length,
    outfit_previews: previewIds.size,
    level: duck?.level ?? 1,
    outfit_equips: audits.filter(item => item.action === 'outfit_equipped').length,
    unique_outfit_equips: equippedIds.size,
    outfits_owned: outfits.length,
    coins_earned: earned,
    coins_balance: duck?.coins ?? 0,
    coins_spent: spent,
    sound_packs_verified: verifiedPacks.size,
    offline_actions: audits.filter(item => item.action === 'offline_action').length,
    brownout_actions: audits.filter(item => item.action === 'brownout').length,
    themes_used: themes.size,
    audit_events: audits.length,
    calendar_exports: audits.filter(item => item.action === 'calendar_exported').length,
    prestige_combo: duck?.level ?? 1,
    comeback: comeback ? 1 : 0,
    early_three_day_completions: onTime.filter(task => task.deadline - task.completedAt! >= 3 * 86_400_000).length,
    subjects_touched: focusedSubjects.size,
    completed_subjects: completedSubjects.size,
    coded_subjects: subjects.filter(subject => subject.courseCode?.trim()).length,
    top_subject_completions: Math.max(0, ...completedBySubject.values()),
    weekly_subjects: weeklySubjects.size,
    subjects_added: subjects.length,
    subject_tasks_completed: eligibleCompleted.filter(task => task.subject.trim()).length,
    backgrounds_owned: backgrounds.length,
    game_rounds: games.length,
    mind_games_played: new Set(games.filter(game => game.category === 'mind').map(game => game.gameId)).size,
    card_games_played: new Set(games.filter(game => game.category === 'card').map(game => game.gameId)).size,
    game_correct_answers: games.reduce((sum, game) => sum + game.correctAnswers, 0),
    game_wins: games.filter(game => game.score > 0).length,
    game_days: gameDays.size,
    offline_game_rounds: games.filter(game => game.offline).length,
    high_score_rounds: games.filter(game => game.totalQuestions > 0 && game.correctAnswers / game.totalQuestions >= .8).length,
    offline_task_completions: audits.filter(item => item.action === 'offline_task_completed').length,
    offline_days: offlineDays.size,
    objectives_claimed: objectiveClaims.length,
    objective_days: new Set(objectiveClaims.filter(item => item.claimedAt).map(item => manilaDateKey(item.claimedAt!))).size,
    weekly_objectives_claimed: objectiveClaims.filter(item => item.claimedAt! >= currentWeekStart).length,
    profile_completed: profileCompleted ? 1 : 0,
  }
  return { values, duck, outfits, audits, recentDate, backgrounds, games, subjects, objectives, profile }
}

function ruleSatisfied(rule: (typeof titleCatalog)[number]['unlockRule'], values: Record<AchievementAction, number>, earnedAchievementIds: Set<string>, streak: number, outfitCount: number): boolean {
  if (rule.type === 'starter') return true
  if (rule.type === 'achievement') return earnedAchievementIds.has(rule.achievementId)
  if (rule.type === 'prestige_combo') return values.level >= rule.threshold && streak >= rule.streak && outfitCount >= rule.outfits
  return values[rule.type as AchievementAction] >= rule.threshold
}

export async function evaluateProgress(): Promise<string[]> {
  const awarded: string[] = []
  await db.transaction('rw', [
    db.tasks, db.workChunks, db.transactions, db.auditLogs, db.outfits, db.backgrounds, db.soundPacks,
    db.duckState, db.achievements, db.titles, db.gamesStats, db.subjects, db.objectives, db.profile,
  ], async () => {
    const current = await progressValues()
    if (!current.duck) return
    const records = await db.achievements.toArray()
    const unlocked = new Set(records.filter(item => item.unlockedAt).map(item => item.id))
    for (const definition of achievementCatalog) {
      if (unlocked.has(definition.id)) continue
      const actual = current.values[definition.unlockType]
      const passed = definition.unlockType === 'prestige_combo'
        ? actual >= definition.threshold && current.duck.streak >= (definition.unlockStreak ?? 0) && current.outfits.length >= (definition.unlockOutfits ?? 0)
        : actual >= definition.threshold
      if (!passed) continue
      const now = Date.now()
      const record: AchievementRecord = { id: definition.id, unlockedAt: now, claimed: false }
      await db.achievements.put(record)
      await db.auditLogs.add({ id: crypto.randomUUID(), recordId: definition.id, action: 'achievement_unlocked', timestamp: now, details: definition.title })
      if (definition.unlockOutfitId && !await db.outfits.get(definition.unlockOutfitId)) {
        await db.outfits.put({ id: definition.unlockOutfitId, unlockedAt: now, unlockSource: 'achievement' })
      }
      unlocked.add(definition.id)
      awarded.push(definition.id)
    }

    const refreshed = await progressValues()
    const titleRecords = await db.titles.toArray()
    const savedTitleIds = new Set(titleRecords.map(item => item.id))
    const availableAchievements = new Set(unlocked)
    for (const title of titleCatalog) {
      if (savedTitleIds.has(title.id) || !ruleSatisfied(title.unlockRule, refreshed.values, availableAchievements, refreshed.duck?.streak ?? 0, refreshed.outfits.length)) continue
      const record: TitleRecord = { id: title.id, unlockedAt: Date.now(), equipped: title.id === 'hatchling' }
      await db.titles.put(record)
      savedTitleIds.add(title.id)
    }
  })
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('quacktrack:data-changed'))
  return awarded
}

const DAILY_ACHIEVEMENT_XP_CAP = 120
const DAILY_ACHIEVEMENT_COIN_CAP = 80

export async function claimAchievementReward(achievementId: string): Promise<{ coins: number; xp: number; alreadyClaimed: boolean }> {
  const definition = achievementCatalog.find(item => item.id === achievementId)
  if (!definition) throw new Error('This achievement is not part of the current catalog.')
  const result = await db.transaction('rw', [db.achievements, db.transactions, db.duckState, db.auditLogs], async () => {
    const record = await db.achievements.get(achievementId)
    if (!record?.unlockedAt) throw new Error('Unlock this achievement before claiming its reward.')
    if (record.claimed) return { coins: 0, xp: 0, alreadyClaimed: true }
    const now = Date.now()
    const midnight = new Date(new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now) + 'T00:00:00+08:00').getTime()
    const transactions = await db.transactions.where('createdAt').aboveOrEqual(midnight).toArray()
    const usedXp = transactions.filter(item => item.type === 'xp' && item.amount > 0).reduce((sum, item) => sum + item.amount, 0)
    const usedCoins = transactions.filter(item => item.type === 'coins' && item.amount > 0).reduce((sum, item) => sum + item.amount, 0)
    const xp = Math.min(definition.rewardXp, Math.max(0, DAILY_ACHIEVEMENT_XP_CAP - usedXp))
    const coins = Math.min(definition.rewardCoins, Math.max(0, DAILY_ACHIEVEMENT_COIN_CAP - usedCoins))
    const duck = await db.duckState.get('main')
    if (!duck) throw new Error('Local companion data is unavailable.')
    await db.achievements.update(achievementId, { claimed: true })
    if (xp > 0) await db.transactions.put({ id: `achievement:${achievementId}:xp`, type: 'xp', amount: xp, reason: 'Achievement reward', sourceId: achievementId, createdAt: now })
    if (coins > 0) await db.transactions.put({ id: `achievement:${achievementId}:coins`, type: 'coins', amount: coins, reason: 'Achievement reward', sourceId: achievementId, createdAt: now })
    await db.duckState.update('main', { xp: duck.xp + xp, coins: duck.coins + coins, level: Math.floor((duck.xp + xp) / 100) + 1 })
    await db.auditLogs.add({ id: crypto.randomUUID(), recordId: achievementId, action: 'achievement_unlocked', timestamp: now, details: `Claimed ${xp} XP and ${coins} coins.` })
    return { coins, xp, alreadyClaimed: false }
  })
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('quacktrack:data-changed'))
  return result
}

export async function recordGameAction(action: 'pet' | 'outfit_equipped' | 'outfit_previewed' | 'calendar_exported' | 'offline_action' | 'brownout' | 'theme_used' | 'sound_pack_verified' | 'objective_claimed' | 'game_round', recordId: string, details = '', deduplicate = false): Promise<string[]> {
  const entry = { id: deduplicate ? `${action}:${recordId}` : crypto.randomUUID(), recordId, action, timestamp: Date.now(), details }
  if (deduplicate) await db.auditLogs.put(entry)
  else await db.auditLogs.add(entry)
  if (typeof navigator !== 'undefined' && !navigator.onLine && action !== 'offline_action' && action !== 'outfit_previewed' && action !== 'theme_used' && action !== 'brownout') {
    const offlineId = `offline:${action}:${recordId}`
    await db.auditLogs.put({ id: offlineId, recordId: offlineId, action: 'offline_action', timestamp: Date.now(), details: `Completed ${action} while offline.` })
  }
  return evaluateProgress()
}
