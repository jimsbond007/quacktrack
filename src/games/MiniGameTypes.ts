import type { MiniGameResult } from './useMiniGameRound'

export interface MiniGameProps {
  onComplete: (result: MiniGameResult) => void
  onSound: (action: 'tap' | 'jump' | 'angry' | 'celebrate' | 'cardSnap' | 'catch') => void
  reducedMotion: boolean
}
