import { useState } from 'react'
import Duck from '../Duck'
import type { Icon3DName } from '../data/icon3d'
import Icon3D from './Icon3D'
import './duck-animations.css'

export type DuckEmote = 'idle' | 'pet' | 'taskAdded' | 'focusActive' | 'onTime' | 'dueSoon' | 'latePassed' | 'noSubmission' | 'trashAction' | 'levelUpOrEquip'

const emoteContent: Partial<Record<DuckEmote, { icon: Icon3DName; text: string }>> = {
  pet: { icon: 'heart', text: 'You’ve got this!' },
  taskAdded: { icon: 'notebook', text: 'A new little quest!' },
  focusActive: { icon: 'focus', text: 'One thing at a time.' },
  onTime: { icon: 'coin', text: 'Lovely work! · Galing!' },
  dueSoon: { icon: 'alert', text: 'A gentle heads-up.' },
  latePassed: { icon: 'droplet', text: 'We can try again.' },
  noSubmission: { icon: 'nap', text: 'Rest is part of the quest.' },
  trashAction: { icon: 'restore', text: 'You can bring it back.' },
  levelUpOrEquip: { icon: 'sparkle', text: 'A new little shine!' },
}

const petPhrases = ['You’ve got this!', 'Kaya mo ’yan!', 'One small step.', 'Dahan-dahan lang.']

export default function DuckStage({ equipped, emote = 'idle', compact = false, reducedMotion = false, interactive = false, showEmoteSpeech = true, speech, onInteract }: {
  equipped: string[]
  emote?: DuckEmote
  compact?: boolean
  reducedMotion?: boolean
  interactive?: boolean
  showEmoteSpeech?: boolean
  speech?: string | null
  onInteract?: () => void
}) {
  const [petting, setPetting] = useState(false)
  const [petSpeech, setPetSpeech] = useState('')
  const activeEmote: DuckEmote = petting ? 'pet' : emote
  const content = emoteContent[activeEmote]
  const duckMood = activeEmote === 'pet' ? 'tap' : activeEmote === 'onTime' || activeEmote === 'taskAdded' || activeEmote === 'levelUpOrEquip' ? 'celebrate' : activeEmote === 'latePassed' || activeEmote === 'trashAction' ? 'late' : activeEmote === 'noSubmission' ? 'rest' : 'idle'
  const activate = () => {
    if (!interactive) return
    setPetSpeech(petPhrases[Math.floor(Math.random() * petPhrases.length)])
    setPetting(true)
    window.setTimeout(() => setPetting(false), 620)
    window.setTimeout(() => setPetSpeech(''), 2100)
    onInteract?.()
  }
  const duck = <Duck equipped={equipped} mood={duckMood} compact={compact} reducedMotion={reducedMotion}/>
  return <div className={`duck-stage-emote ${compact ? 'stage-compact' : ''}`} data-emote={activeEmote} data-reduced-motion={reducedMotion}>
    {interactive ? <button className="duck-stage-button" onClick={activate} aria-label="Pet your duck companion">{duck}</button> : duck}
    {content && <Icon3D name={content.icon} size={compact ? 20 : 25} className="duck-emote-icon"/>}
    {activeEmote === 'noSubmission' && <span className="duck-zzz" aria-hidden="true">z</span>}
    {speech !== null && (petSpeech || speech || (showEmoteSpeech && content)) && <span className="duck-stage-speech">{petSpeech || speech || content?.text}</span>}
  </div>
}
