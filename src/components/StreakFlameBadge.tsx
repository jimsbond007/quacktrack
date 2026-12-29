import type { StreakPetId } from '../types'
import { streakPets } from '../data/streakPets'
import StreakPet from './StreakPet'

function nextMilestone(streak: number): number {
  return [3, 7, 14, 30, 60, 90].find(target => target > streak) ?? Math.ceil((streak + 1) / 30) * 30
}

export default function StreakFlameBadge({ streak, petId = 'strawberry', reducedMotion = false, onSelect, compact = false }: {
  streak: number
  petId?: StreakPetId
  reducedMotion?: boolean
  onSelect?: (petId: StreakPetId) => void
  compact?: boolean
}) {
  const milestone = nextMilestone(streak)
  const progress = streak >= 90 ? 100 : Math.min(100, Math.round(streak / milestone * 100))
  const mood = streak === 0 ? 'sleepy-cool' : streak < 7 ? 'ember-orange' : streak < 14 ? 'golden-spark' : streak < 30 ? 'aqua-hype' : 'violet-overdrive'
  return <div className={`streak-flame-badge streak-${mood} ${onSelect ? 'has-pet-picker' : ''} ${compact ? 'compact' : ''}`} aria-label={`${streak}-day progress streak, ${milestone - streak} days to the next milestone`}>
    <div className="streak-ring" style={{ '--streak-progress': `${progress}%` } as React.CSSProperties}>
      <StreakPet petId={petId} size={62} reducedMotion={reducedMotion} streak={streak} mood={streak === 0 ? 'tired' : streak >= 7 ? 'happy' : 'idle'}/>
      <b>{streak}</b>
    </div>
    <span className="streak-badge-copy"><strong>{streak} day streak</strong><small>{streak >= 90 ? 'Prestige rhythm' : `${milestone - streak} to next milestone`}</small></span>
    {onSelect && <div className="streak-pet-picker">
      <small>CHOOSE YOUR STREAK PET</small>
      <div>{streakPets.map(pet => <button key={pet.id} type="button" className={petId === pet.id ? 'selected' : ''} aria-label={`Choose ${pet.name}`} aria-pressed={petId === pet.id} onClick={() => onSelect(pet.id)}>
        <StreakPet petId={pet.id} size={44} reducedMotion={reducedMotion} streak={streak}/>
        <span>{pet.name}</span>
      </button>)}</div>
    </div>}
  </div>
}
