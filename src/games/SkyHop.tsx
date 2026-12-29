import { useRef, useState } from 'react'
import { useMiniGameRound } from './useMiniGameRound'
import type { MiniGameProps } from './MiniGameTypes'

export default function SkyHop({ onComplete, onSound, reducedMotion }: MiniGameProps) {
  const [started, setStarted] = useState(false)
  const [ready, setReady] = useState(false)
  const [hops, setHops] = useState(0)
  const [score, setScore] = useState(0)
  const timer = useRef<number>()
  const finish = useMiniGameRound(onComplete)
  const arm = () => {
    if (hops >= 5) return
    setStarted(true)
    setReady(false)
    timer.current = window.setTimeout(() => setReady(true), reducedMotion ? 300 : 650 + Math.random() * 1100)
  }
  const jump = () => {
    if (!started) { arm(); return }
    if (timer.current) window.clearTimeout(timer.current)
    const next = hops + 1
    const nextScore = score + Number(ready)
    setScore(nextScore)
    setHops(next)
    setStarted(false)
    setReady(false)
    onSound(ready ? 'jump' : 'tap')
    if (next >= 5) window.setTimeout(() => finish(nextScore, 5), 220)
  }
  return <section className="mini-game-panel sky-hop">
    <h3>Sky Hop / Stack</h3><p>Tap once to get ready, then jump on the glowing cue.</p>
    <div className={`sky-hop-stage ${ready ? 'ready' : ''}`} aria-live="polite"><b>{hops >= 5 ? 'Nice hops!' : ready ? 'JUMP!' : started ? 'Get ready…' : 'Tap to start'}</b><i style={{ transform: `translateY(${ready ? -14 : 0}px)` }}>D</i></div>
    <button className="primary full" disabled={hops >= 5} onClick={jump}>{started ? 'Jump!' : 'Get ready'}</button>
    <small>Hops {hops} / 5 · perfect {score}</small>
  </section>
}
