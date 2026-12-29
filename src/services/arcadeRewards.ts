import { db } from '../db'
import { studyGames } from '../features/arcade/catalog'
import { evaluateProgress } from './achievementEngine'
import { manilaDayStart } from './date'

export interface GameReward { coins: number; xp: number }

const DAILY_REWARDED_ROUNDS = 3
const DAILY_XP_CAP = 120
const DAILY_COIN_CAP = 80

export async function saveStudyGameRound(input: {
  roundId: string
  gameId: string
  category: 'mind' | 'card'
  correctAnswers: number
  totalQuestions: number
  durationMs: number
}): Promise<{ coins: number; xp: number }> {
  const game = studyGames.find(item => item.id === input.gameId && item.category === input.category)
  if (!game) throw new Error('This game is not in the offline arcade catalog.')
  if (!input.roundId || input.roundId.length > 80 || !Number.isInteger(input.correctAnswers) || input.correctAnswers < 0 || input.correctAnswers > input.totalQuestions
    || input.totalQuestions !== game.questions.length || input.durationMs < 0) {
    throw new Error('The game result is not valid.')
  }
  const now = Date.now()
  const id = `game-round:${input.roundId}`
  const offline = typeof navigator !== 'undefined' && !navigator.onLine
  const reward = await db.transaction('rw', [db.gamesStats, db.transactions, db.duckState, db.auditLogs], async () => {
    const duck = await db.duckState.get('main')
    if (!duck) throw new Error('Local companion data is unavailable.')
    const savedRound = await db.gamesStats.get(id)
    if (savedRound) {
      const previousTransactions = await db.transactions.where('sourceId').equals(id).toArray()
      return {
        coins: previousTransactions.filter(item => item.type === 'coins' && item.amount > 0).reduce((sum, item) => sum + item.amount, 0),
        xp: previousTransactions.filter(item => item.type === 'xp' && item.amount > 0).reduce((sum, item) => sum + item.amount, 0),
      }
    }
    const dayTransactions = await db.transactions.where('createdAt').aboveOrEqual(manilaDayStart(now)).toArray()
    const rewardedRounds = new Set(dayTransactions
      .filter(item => item.reason === 'Study game reward' && item.amount > 0)
      .map(item => item.sourceId)).size
    const xpUsed = dayTransactions.filter(item => item.type === 'xp' && item.amount > 0).reduce((sum, item) => sum + item.amount, 0)
    const coinsUsed = dayTransactions.filter(item => item.type === 'coins' && item.amount > 0).reduce((sum, item) => sum + item.amount, 0)
    const canReward = rewardedRounds < DAILY_REWARDED_ROUNDS
    const xp = canReward ? Math.min(4, Math.max(0, DAILY_XP_CAP - xpUsed)) : 0
    const coins = canReward ? Math.min(2, Math.max(0, DAILY_COIN_CAP - coinsUsed)) : 0
    await db.gamesStats.add({
      id,
      gameId: game.id,
      category: game.category,
      playedAt: now,
      score: input.correctAnswers,
      correctAnswers: input.correctAnswers,
      totalQuestions: input.totalQuestions,
      durationMs: input.durationMs,
      offline,
    })
    if (xp) await db.transactions.add({ id: `game:${input.roundId}:xp`, type: 'xp', amount: xp, reason: 'Study game reward', sourceId: id, createdAt: now })
    if (coins) await db.transactions.add({ id: `game:${input.roundId}:coins`, type: 'coins', amount: coins, reason: 'Study game reward', sourceId: id, createdAt: now })
    if (xp || coins) await db.duckState.update('main', {
      xp: duck.xp + xp,
      coins: duck.coins + coins,
      level: Math.floor((duck.xp + xp) / 100) + 1,
    })
    await db.auditLogs.add({
      id: crypto.randomUUID(),
      recordId: id,
      action: 'game_round',
      timestamp: now,
      details: `${game.title}: ${input.correctAnswers}/${input.totalQuestions} correct.`,
    })
    if (offline) await db.auditLogs.add({ id: `offline:game:${id}`, recordId: id, action: 'offline_action', timestamp: now, details: `Played ${game.title} offline.` })
    return { coins, xp }
  })
  await evaluateProgress()
  return reward
}
