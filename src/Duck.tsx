import BlockyDuckStage, { type BlockyDuckMood } from './components/BlockyDuckStage'

export type DuckMood = BlockyDuckMood

interface DuckProps {
  equipped?: string[]
  celebrating?: boolean
  compact?: boolean
  previewItemId?: string
  mood?: DuckMood
  reducedMotion?: boolean
}

export default function Duck({ equipped = ['barely-hatched'], celebrating = false, compact = false, previewItemId, mood = 'idle', reducedMotion = false }: DuckProps) {
  return <BlockyDuckStage equipped={equipped} previewItemId={previewItemId} mood={mood} compact={compact} reducedMotion={reducedMotion} celebrating={celebrating}/>
}
