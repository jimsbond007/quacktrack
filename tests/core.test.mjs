import { describe, expect, it } from 'vitest'
import { calculateTaskReward, calculateWorkBlockXP, isRewardEligible, isWorkBlockEligible } from '../src/services/rewardRules'
import { normalizeTaskRecord } from '../src/services/migration'
import { findCapacityWarning } from '../src/services/schedule'
import { createCalendarFile } from '../src/services/calendar'
import { wardrobeCatalog } from '../src/data/wardrobe'
import { fruitPets } from '../src/data/fruitPets'
import { studyGames } from '../src/features/arcade/catalog'

const day = 24 * 60 * 60 * 1000

function task(id, deadline, estimatedMinutes, overrides = {}) {
  return {
    id,
    title: id,
    subject: '',
    description: '',
    deadline,
    createdAt: 0,
    updatedAt: 0,
    status: 'pending',
    difficulty: 'medium',
    estimatedMinutes,
    calendarSequence: 0,
    subtasks: [],
    ...overrides,
  }
}

describe('schedule capacity', () => {
  it('reports the first deadline that exceeds the daily budget', () => {
    const now = new Date(2026, 0, 1, 12).getTime()
    const tasks = [
      task('today', now, 150),
      task('tomorrow', now + day, 90),
      task('later', now + 2 * day, 10),
    ]

    expect(findCapacityWarning(tasks, 120, now)).toEqual({
      dueAt: new Date(2026, 0, 1).getTime(),
      plannedMinutes: 150,
      availableMinutes: 120,
      shortageMinutes: 30,
    })
  })

  it('excludes completed, trashed, and overdue tasks', () => {
    const now = new Date(2026, 0, 1, 12).getTime()
    const dueTomorrow = now + day

    expect(findCapacityWarning([
      task('first', now, 80),
      task('second', dueTomorrow, 170),
      task('done', dueTomorrow, 500, { completedAt: now }),
      task('trash', dueTomorrow, 500, { deletedAt: now }),
      task('overdue', now - day, 500),
    ], 120, now)).toEqual({
      dueAt: new Date(2026, 0, 2).getTime(),
      plannedMinutes: 250,
      availableMinutes: 240,
      shortageMinutes: 10,
    })
    expect(findCapacityWarning([task('overdue', now - day, 500)], 120, now)).toBeUndefined()
  })

  it('reports no warning when planned work fits', () => {
    const now = new Date(2026, 0, 1, 12).getTime()
    expect(findCapacityWarning([task('one', now + day, 120)], 120, now)).toBeUndefined()
    expect(findCapacityWarning([], 120, now)).toBeUndefined()
  })
})

describe('game and customization catalogs', () => {
  it('keeps 20 distinct pieces in each simultaneous wardrobe slot', () => {
    expect(wardrobeCatalog).toHaveLength(60)
    expect(new Set(wardrobeCatalog.map(item => item.id)).size).toBe(60)
    expect(wardrobeCatalog.filter(item => item.category === 'headgear')).toHaveLength(20)
    expect(wardrobeCatalog.filter(item => item.category === 'clothes')).toHaveLength(20)
    expect(wardrobeCatalog.filter(item => item.category === 'accessories')).toHaveLength(20)
    expect(new Set(wardrobeCatalog.map(item => item.slot))).toEqual(new Set(['head', 'body', 'prop']))
  })

  it('provides six fruit pets and exactly the five requested playable arcade games', () => {
    expect(fruitPets).toHaveLength(6)
    expect(new Set(fruitPets.map(pet => pet.id)).size).toBe(6)
    expect(studyGames.map(game => game.kind)).toEqual(['block-puzzle', 'duck-riding', 'uno-match', 'sky-hop', 'fruit-catch'])
  })
})

describe('data migration and XP rules', () => {
  it('normalizes task calendar fields without changing existing user data', () => {
    const oldTask = task('kept-task', 1234, 45, {
      calendarSequence: undefined,
      calendarUid: undefined,
      subtasks: undefined,
      title: 'Keep my assignment',
      status: 'late_passed',
      createdAt: 42,
    })

    expect(normalizeTaskRecord(oldTask)).toEqual({
      ...oldTask,
      calendarSequence: 0,
      calendarUid: 'task-kept-task@quacktrack.local',
      subtasks: [],
    })
  })

  describe('calendar export', () => {
    it('exports three deadline alarms with the due-day alarm at Manila midnight', () => {
      const deadline = Date.UTC(2026, 0, 2, 2)
      const file = createCalendarFile([task('calendar-task', deadline, 25)], deadline - day)

      expect(file).toContain('TZID:Asia/Manila')
      expect(file).toContain('TRIGGER;RELATED=START:-P3D')
      expect(file).toContain('TRIGGER;RELATED=START:-P1D')
      expect(file).toContain('TRIGGER;RELATED=START:-PT600M')
    })
  })

  it('requires a task to be at least one minute old before rewards', () => {
    const createdAt = 1_000
    const item = task('age-gate', 10_000, 30, { createdAt })
    expect(isRewardEligible(item, createdAt + 59_999)).toBe(false)
    expect(isRewardEligible(item, createdAt + 60_000)).toBe(true)
  })

  it('enforces the focus minimum and both XP caps', () => {
    expect(isWorkBlockEligible(5 * 60_000 - 1)).toBe(false)
    expect(isWorkBlockEligible(5 * 60_000)).toBe(true)
    expect(calculateWorkBlockXP(0, 0)).toBe(5)
    expect(calculateWorkBlockXP(118, 0)).toBe(2)
    expect(calculateWorkBlockXP(20, 59)).toBe(1)
    expect(calculateWorkBlockXP(120, 10)).toBe(0)
    expect(calculateWorkBlockXP(30, 60)).toBe(0)
  })

  it('stops task XP and coin rewards at their daily caps', () => {
    expect(calculateTaskReward('hard', 85, 76)).toEqual({ xp: 35, coins: 4 })
    expect(calculateTaskReward('hard', 110, 79)).toEqual({ xp: 10, coins: 1 })
    expect(calculateTaskReward('easy', 120, 80)).toEqual({ xp: 0, coins: 0 })
  })
})
