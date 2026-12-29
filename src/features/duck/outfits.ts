import { z } from 'zod'
import outfitData from './outfits.json'
import { wardrobeCatalog } from '../../data/wardrobe'

export const outfitSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  slot: z.enum(['head', 'body', 'prop']),
  price: z.number().nonnegative(),
  rarity: z.enum(['starter', 'common', 'uncommon', 'rare', 'epic', 'legendary']),
  unlockCondition: z.discriminatedUnion('type', [
    z.object({ type: z.literal('free') }),
    z.object({ type: z.literal('coins'), amount: z.number().positive() }),
    z.object({ type: z.literal('streak'), days: z.number().int().positive() }),
    z.object({ type: z.literal('achievement'), achievementId: z.string() }),
    z.object({ type: z.literal('prestige'), xp: z.number().int().positive() }),
  ]),
  unlock: z.discriminatedUnion('type', [
    z.object({ type: z.literal('free') }),
    z.object({ type: z.literal('coins'), amount: z.number().positive() }),
    z.object({ type: z.literal('streak'), days: z.number().int().positive() }),
    z.object({ type: z.literal('achievement'), achievementId: z.string() }),
    z.object({ type: z.literal('prestige'), xp: z.number().int().positive() }),
  ]),
  imagePath: z.string().startsWith('/'),
  color: z.string(),
  accent: z.string(),
  shape: z.enum(['cap', 'visor', 'hood', 'helmet', 'robe', 'shirt', 'poncho', 'lanyard', 'pen', 'camera', 'vest', 'wizard', 'ranger', 'candle', 'apron', 'robot', 'pajamas', 'laurel', 'crown', 'cloak', 'samurai', 'blocky']),
  artDetails: z.string(),
})

export type Outfit = z.infer<typeof outfitSchema>
export type OutfitSlot = Outfit['slot']
export type UnlockRule = Outfit['unlock']

const wardrobeOutfits = wardrobeCatalog.map(item => ({
  ...item,
  unlockCondition: item.unlock,
  imagePath: `/assets/outfits/${item.id}.webp`,
  shape: 'blocky' as const,
  artDetails: item.description,
}))

export const outfitCatalog = z.array(outfitSchema).parse([...outfitData, ...wardrobeOutfits])
export const starterOutfitIds = outfitCatalog.filter(item => item.unlock.type === 'free').map(item => item.id)
