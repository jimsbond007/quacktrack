import type { Task } from '../types'

const DAILY_XP_CAP = 120
const DAILY_COIN_CAP = 80
const DAILY_WORK_XP_CAP = 60
const MIN_TASK_AGE = 60_000
const MIN_WORK_BLOCK = 5 * 60_000

export function calculateTaskReward(difficulty: Task['difficulty'], totalDailyXP: number, totalDailyCoins: number): { xp: number; coins: number } {
  const base = difficulty === 'easy' ? { xp: 10, coins: 2 } : difficulty === 'medium' ? { xp: 20, coins: 4 } : { xp: 35, coins: 6 }
  return {
    xp: Math.min(base.xp, Math.max(0, DAILY_XP_CAP - totalDailyXP)),
    coins: Math.min(base.coins, Math.max(0, DAILY_COIN_CAP - totalDailyCoins)),
  }
}

export function isRewardEligible(task: Task, now = Date.now()): boolean {
  return now - task.createdAt >= MIN_TASK_AGE
}

export function isWorkBlockEligible(activeDuration: number): boolean {
  return activeDuration >= MIN_WORK_BLOCK
}

export function calculateWorkBlockXP(totalDailyXP: number, totalWorkBlockXP: number): number {
  return Math.min(5, Math.max(0, DAILY_XP_CAP - totalDailyXP), Math.max(0, DAILY_WORK_XP_CAP - totalWorkBlockXP))
}
