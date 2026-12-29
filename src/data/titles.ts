import { z } from 'zod'
import titleData from './titles.json'
import { icon3dNames } from './icon3d'
import { achievementCatalog } from './achievements'

const thresholdRule = z.object({
  type: z.enum([
    'tasks_completed','tasks_added','work_blocks','on_time_tasks','early_completions','streak_days',
    'evening_focus_blocks','brownout_actions','focus_minutes','focused_subjects','offline_actions',
    'backgrounds_owned','sound_packs_verified','coins_earned','qualifying_days_30','subjects_added',
    'subject_tasks_completed','coded_subjects','game_rounds',
  ]),
  threshold: z.number().nonnegative(),
})

export const titleSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  badgeColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  icon3d: z.enum(icon3dNames),
  unlockRule: z.union([
    z.object({ type: z.literal('starter') }),
    thresholdRule,
    z.object({ type: z.literal('achievement'), achievementId: z.string().min(1) }),
    z.object({ type: z.literal('prestige_combo'), threshold: z.number().positive(), streak: z.number().positive(), outfits: z.number().positive() }),
  ]),
})

export type TitleDefinition = z.infer<typeof titleSchema>
export const titleCatalog = z.array(titleSchema).parse(titleData)
if (titleCatalog.length !== 50 || new Set(titleCatalog.map(item => item.id)).size !== 50) {
  throw new Error('The title catalog must contain exactly 50 unique definitions.')
}
const achievementIds = new Set(achievementCatalog.map(item => item.id))
for (const title of titleCatalog) {
  if (title.unlockRule.type === 'achievement' && !achievementIds.has(title.unlockRule.achievementId)) {
    throw new Error(`Title "${title.id}" references unknown achievement "${title.unlockRule.achievementId}".`)
  }
}
