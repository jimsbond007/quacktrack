import { useMemo, useState } from 'react'
import type { ObjectiveRecord } from '../db'
import { objectiveCatalog } from '../data/objectives'
import Icon3D from './Icon3D'

const categoryOrder = ['Daily', 'Weekly', 'Subjects', 'Focus', 'Offline', 'Arcade', 'Milestones']

export default function ObjectiveBoard({ rows, onClaim }: { rows: ObjectiveRecord[]; onClaim: (id: string) => Promise<void> }) {
  const [showAll, setShowAll] = useState(false)
  const [busyId, setBusyId] = useState('')
  const [error, setError] = useState('')
  const byId = useMemo(() => new Map(rows.map(row => [row.id, row])), [rows])
  const available = useMemo(() => objectiveCatalog
    .map(definition => ({ definition, state: byId.get(definition.id) }))
    .filter(item => item.state)
    .sort((a, b) => categoryOrder.indexOf(a.definition.category) - categoryOrder.indexOf(b.definition.category) || Number((b.state?.progress ?? 0) >= b.definition.target) - Number((a.state?.progress ?? 0) >= a.definition.target) || a.definition.target - b.definition.target), [byId])
  const visible = showAll ? available : available.filter(item => ['Daily', 'Weekly', 'Milestones'].includes(item.definition.category)).slice(0, 8)
  const claim = async (id: string) => {
    setBusyId(id)
    setError('')
    try { await onClaim(id) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not claim this objective.') }
    finally { setBusyId('') }
  }
  return <section className="objective-board">
    <header className="objective-board-head"><div><small>LOCAL PROGRESS GOALS</small><h2>Objectives</h2></div><b>{available.filter(item => item.state!.progress >= item.definition.target && !item.state!.claimedAt).length} ready</b></header>
    <div className="objective-grid">{visible.map(({ definition, state }) => {
      if (!state) return null
      const progress = Math.min(100, Math.round(state.progress / definition.target * 100))
      const completed = state.progress >= definition.target
      return <article className={`objective-card ${completed ? 'complete' : ''}`} key={definition.id}>
        <div className="objective-progress-ring" style={{ '--objective-progress': `${progress}%` } as React.CSSProperties}><Icon3D name={definition.icon3d} size={26}/></div>
        <div className="objective-copy"><small>{definition.category}</small><h3>{definition.title}</h3><span>{Math.floor(state.progress)} / {definition.target}</span></div>
        {completed && !state.claimedAt
          ? <button className="objective-claim" disabled={busyId === definition.id} onClick={() => void claim(definition.id)} aria-label={`Claim ${definition.title} reward`}>Claim</button>
          : <span className="objective-reward">+{definition.rewardCoins} <Icon3D name="coin" size={16}/></span>}
      </article>
    })}</div>
    {error && <p className="objective-error" role="alert">{error}</p>}
    <button className="objective-expand" onClick={() => setShowAll(value => !value)}>{showAll ? 'Show featured objectives' : `Browse all ${available.length} objectives`}</button>
  </section>
}
