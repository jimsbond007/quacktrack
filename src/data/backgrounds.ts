import { z } from 'zod'
import backgroundData from './backgrounds.json'

export const backgroundSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  rarity: z.enum(['starter', 'uncommon', 'rare', 'epic', 'legendary']),
  unlock: z.discriminatedUnion('type', [
    z.object({ type: z.literal('free') }),
    z.object({ type: z.literal('coins'), amount: z.number().positive() }),
  ]),
  palette: z.tuple([z.string(), z.string(), z.string()]),
})

export type BackgroundDefinition = z.infer<typeof backgroundSchema>
export const backgroundCatalog = z.array(backgroundSchema).parse(backgroundData)

if (backgroundCatalog.length !== 10 || new Set(backgroundCatalog.map(item => item.id)).size !== 10) {
  throw new Error('The background catalog must contain exactly 10 unique scenes.')
}

export const starterBackgroundIds = backgroundCatalog.filter(item => item.unlock.type === 'free').map(item => item.id)
