import { useState } from 'react'
import { X } from 'lucide-react'
import type { AchievementDefinition } from '../data/achievements'
import Icon3D from './Icon3D'

export default function AchievementClaimModal({ achievement, reducedMotion, onClaim, onClose }: {
  achievement: AchievementDefinition
  reducedMotion: boolean
  onClaim: (id: string) => Promise<void>
  onClose: () => void
}) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const claim = async () => {
    setBusy(true)
    setError('')
    try { await onClaim(achievement.id) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not claim this reward.') }
    finally { setBusy(false) }
  }
  return <div className={`modal-backdrop achievement-claim-backdrop ${reducedMotion ? 'reduced-motion' : ''}`} onMouseDown={onClose}>
    <section className="modal achievement-claim-modal" role="dialog" aria-modal="true" aria-labelledby="achievement-claim-title" onMouseDown={event => event.stopPropagation()}>
      <button className="icon-button achievement-claim-close" onClick={onClose} aria-label="Close"><X size={16}/></button>
      <div className="achievement-claim-burst" aria-hidden="true"/>
      <div className="achievement-claim-icon"><Icon3D name={achievement.icon3d} size={76}/></div>
      <small>ACHIEVEMENT UNLOCKED</small>
      <h2 id="achievement-claim-title">{achievement.title}</h2>
      <p>{achievement.description}</p>
      <div className="achievement-claim-rewards"><span><Icon3D name="coin" size={27}/><b>+{achievement.rewardCoins}</b><small>COINS</small></span><span><Icon3D name="sparkle" size={27}/><b>+{achievement.rewardXp}</b><small>XP</small></span></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="primary big-button full" disabled={busy} onClick={() => void claim()}>{busy ? 'Claiming…' : 'Claim reward'}</button>
    </section>
  </div>
}
