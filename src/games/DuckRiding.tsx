import { useEffect, useState } from 'react'
import { useMiniGameRound } from './useMiniGameRound'
import type { MiniGameProps } from './MiniGameTypes'

const laneNames = ['left', 'middle', 'right']

export default function DuckRiding({ onComplete, onSound, reducedMotion }: MiniGameProps) {
  const [lane, setLane] = useState(1)
  const [turn, setTurn] = useState(0)
  const [dodged, setDodged] = useState(0)
  const finish = useMiniGameRound(onComplete)
  const obstacles = [2, 0, 1, 2, 1, 0, 2, 1]
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') setLane(current => Math.max(0, current - 1))
      if (event.key === 'ArrowRight') setLane(current => Math.min(2, current + 1))
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])
  const move = (direction: -1 | 1) => {
    const nextLane = Math.min(2, Math.max(0, lane + direction))
    setLane(nextLane)
    onSound('tap')
  }
  const ride = () => {
    if (turn >= obstacles.length) return
    onSound('jump')
    const next = turn + 1
    const nextDodged = dodged + Number(lane !== obstacles[turn])
    setDodged(nextDodged)
    setTurn(next)
    if (next >= obstacles.length) window.setTimeout(() => finish(nextDodged, obstacles.length), 220)
  }
  return <section className={`mini-game-panel duck-ride ${reducedMotion ? 'reduced-motion' : ''}`}>
    <h3>Duck Riding</h3><p>Switch lanes to dodge the blocks. Keyboard arrows work too.</p>
    <div className="duck-ride-track" aria-label={`Duck in ${laneNames[lane]} lane`}>
      {laneNames.map((name, index) => <div key={name} className={`ride-lane ${lane === index ? 'duck-lane' : ''} ${turn < obstacles.length && obstacles[turn] === index ? 'obstacle-lane' : ''}`}>
        {turn < obstacles.length && obstacles[turn] === index && <i aria-hidden="true"/>}
        {lane === index && <b aria-label="Duck rider">D</b>}
      </div>)}
    </div>
    <div className="mini-game-controls"><button className="secondary" disabled={turn >= obstacles.length} onClick={() => move(-1)}>Move left</button><button className="primary" disabled={turn >= obstacles.length} onClick={ride}>Ride</button><button className="secondary" disabled={turn >= obstacles.length} onClick={() => move(1)}>Move right</button></div>
    <small>Obstacle {Math.min(turn + 1, obstacles.length)} / {obstacles.length} · dodged {dodged}</small>
  </section>
}
