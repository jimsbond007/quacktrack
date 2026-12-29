import { z } from 'zod'
import objectiveData from './objectives.json'
import { icon3dNames } from './icon3d'

export const objectiveSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.enum(['Daily', 'Weekly', 'Subjects', 'Focus', 'Offline', 'Arcade', 'Milestones']),
  icon3d: z.enum(icon3dNames),
  metric: z.string().min(1),
  target: z.number().positive(),
  rewardCoins: z.number().nonnegative(),
  rewardXp: z.number().nonnegative(),
  period: z.enum(['daily', 'weekly', 'lifetime']),
})

export type ObjectiveDefinition = z.infer<typeof objectiveSchema>
export const objectiveCatalog = z.array(objectiveSchema).parse(objectiveData)

if (objectiveCatalog.length !== 100 || new Set(objectiveCatalog.map(item => item.id)).size !== 100) {
  throw new Error('The objective catalog must contain exactly 100 unique definitions.')
}
