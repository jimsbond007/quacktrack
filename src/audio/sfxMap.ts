import type { SoundCategory } from '../sound/SoundPackManager'

export type SoundAction = 'duckPet' | 'buttonClick' | 'taskAdded' | 'workBlock' | 'taskOnTime' | 'coinAdded' | 'levelUp' | 'achievement' | 'outfitEquipped' | 'reminder' | 'latePassed' | 'trash' | 'restore' | 'ambient'

type SoundCue = { category: SoundCategory; files: Partial<Record<'duck-essentials' | 'retro-rpg' | 'cozy-desk', string>> }

export const sfxMap: Record<SoundAction, SoundCue> = {
  duckPet: { category: 'quacks', files: { 'duck-essentials': 'quack-tap', 'retro-rpg': 'coin-blip' } },
  buttonClick: { category: 'ui', files: { 'duck-essentials': 'task-added', 'retro-rpg': 'chunk-tick', 'cozy-desk': 'key-click' } },
  taskAdded: { category: 'ui', files: { 'duck-essentials': 'task-added', 'cozy-desk': 'page-turn' } },
  workBlock: { category: 'ui', files: { 'duck-essentials': 'task-added', 'retro-rpg': 'chunk-tick' } },
  taskOnTime: { category: 'alerts', files: { 'duck-essentials': 'on-time', 'retro-rpg': 'rank-arpeggio' } },
  coinAdded: { category: 'alerts', files: { 'duck-essentials': 'on-time', 'retro-rpg': 'coin-blip' } },
  levelUp: { category: 'alerts', files: { 'duck-essentials': 'level-up', 'retro-rpg': 'rank-arpeggio' } },
  achievement: { category: 'alerts', files: { 'duck-essentials': 'level-up', 'retro-rpg': 'rank-arpeggio' } },
  outfitEquipped: { category: 'ui', files: { 'duck-essentials': 'task-added', 'retro-rpg': 'equip-click' } },
  reminder: { category: 'alerts', files: { 'duck-essentials': 'reminder' } },
  latePassed: { category: 'quacks', files: { 'duck-essentials': 'quack-tap' } },
  trash: { category: 'ui', files: { 'duck-essentials': 'trash-undo' } },
  restore: { category: 'ui', files: { 'duck-essentials': 'trash-undo', 'cozy-desk': 'page-turn' } },
  ambient: { category: 'ambient', files: { 'cozy-desk': 'room-tone' } },
}
