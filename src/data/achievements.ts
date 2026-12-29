import { z } from 'zod'
import achievementData from './achievements.json'
import { icon3dNames } from './icon3d'
import { outfitCatalog } from '../features/duck/outfits'

export const achievementActions = [
  'tasks_added','tasks_completed','on_time_tasks','early_completions','on_time_days','work_blocks','focus_minutes',
  'streak_days','weekend_days','qualifying_days_30','early_focus_blocks','evening_focus_blocks','focused_subjects',
  'hard_tasks','zero_backlog','zero_backlog_three','duck_pets','outfit_previews','level','outfit_equips','unique_outfit_equips',
  'outfits_owned','coins_earned','coins_balance','coins_spent','sound_packs_verified','offline_actions',
  'brownout_actions','themes_used','audit_events','prestige_combo','comeback','early_three_day_completions','calendar_exports',
  'subjects_touched','completed_subjects','coded_subjects','focused_subjects','top_subject_completions','weekly_subjects',
  'subjects_added','subject_tasks_completed','backgrounds_owned','game_rounds','mind_games_played','card_games_played',
  'game_correct_answers','game_wins','game_days','offline_game_rounds','high_score_rounds','offline_task_completions',
  'offline_days','objectives_claimed','objective_days','weekly_objectives_claimed','profile_completed',
] as const

export const achievementSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.enum([
    'Onboarding', 'On-Time Mastery', 'Streaks & Consistency', 'Work-Time & Focus',
    'Duck Bonding & Wardrobe', 'Store, Economy & Audio', 'Offline Resilience & Prestige',
    'Subject Mastery', 'Arcade Breaks', 'Collection & Craft', 'Focus Milestones',
    'Task Milestones', 'Streak Milestones', 'Offline Resilience', 'Objectives',
  ]),
  icon3d: z.enum(icon3dNames),
  unlockType: z.enum(achievementActions),
  threshold: z.number().nonnegative(),
  rewardCoins: z.number().nonnegative(),
  rewardXp: z.number().nonnegative(),
  unlockOutfitId: z.string().optional(),
  unlockStreak: z.number().optional(),
  unlockOutfits: z.number().optional(),
})

export type AchievementDefinition = z.infer<typeof achievementSchema>
export const achievementCatalog = z.array(achievementSchema).parse(achievementData)
if (achievementCatalog.length !== 100 || new Set(achievementCatalog.map(item => item.id)).size !== 100) {
  throw new Error('The achievement catalog must contain exactly 100 unique definitions.')
}
const outfitIds = new Set(outfitCatalog.map(item => item.id))
for (const achievement of achievementCatalog) {
  if (achievement.unlockOutfitId && !outfitIds.has(achievement.unlockOutfitId)) {
    throw new Error(`Achievement "${achievement.id}" references unknown outfit "${achievement.unlockOutfitId}".`)
  }
}
