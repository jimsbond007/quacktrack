import { outfitCatalog } from './features/duck/outfits'

export type DuckMood = 'idle' | 'tap' | 'late' | 'rest' | 'celebrate'

interface DuckProps {
  equipped?: string[]
  celebrating?: boolean
  compact?: boolean
  previewItemId?: string
  mood?: DuckMood
  reducedMotion?: boolean
}

export default function Duck({ equipped = ['barely-hatched'], celebrating = false, compact = false, previewItemId, mood = 'idle', reducedMotion = false }: DuckProps) {
  const item = previewItemId
    ? outfitCatalog.find(outfit => outfit.id === previewItemId)
    : [...equipped].reverse().map(id => outfitCatalog.find(outfit => outfit.id === id)).find(Boolean)
  const animation = reducedMotion ? '' : `duck-${mood}${celebrating ? ' duck-celebrate' : ''}`
  const source = item?.imagePath ?? '/assets/outfits/barely-hatched.webp'
  return <img
    className={`duck ${animation} ${compact ? 'duck-compact' : ''}`}
    src={source}
    alt={`${item?.name ?? 'Barely Hatched'} duck companion`}
    draggable={false}
    decoding="async"
  />
}
