import { useEffect, useState } from 'react'
import Duck from '../Duck'

const tips = [
  'Small steps still move you forward. · Dahan-dahan lang.',
  'Your plan works offline, just like you do. · Kaya mo ’yan.',
  'Rest is part of the quest. · Pahinga rin, ha.',
]

export default function LoadingScreen() {
  const [progress, setProgress] = useState(8)
  const [tip, setTip] = useState(0)
  useEffect(() => {
    const timer = window.setInterval(() => setProgress(value => Math.min(92, value + 4)), 120)
    const tipTimer = window.setInterval(() => setTip(value => (value + 1) % tips.length), 3600)
    return () => { window.clearInterval(timer); window.clearInterval(tipTimer) }
  }, [])
  return <main className="loading-screen" aria-live="polite">
    <div className="loading-duck"><Duck mood="idle"/></div>
    <div className="loading-brand"><span className="brand-duck">Q</span><b>QuackTrack</b></div>
    <p>Getting your cozy study corner ready…</p>
    <div className="loading-track"><i style={{ width: `${progress}%` }}/></div>
    <small>{tips[tip]}</small>
  </main>
}
