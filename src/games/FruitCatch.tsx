import { useState } from 'react'
import { useMiniGameRound } from './useMiniGameRound'
import type { MiniGameProps } from './MiniGameTypes'

const fruits = ['Mango', 'Calamansi', 'Strawberry', 'Pineapple', 'Dragonfruit', 'Coconut']

export default function FruitCatch({ onComplete, onSound }: MiniGameProps) {
  const [target] = useState(() => Math.floor(Math.random() * fruits.length))
  const [turn, setTurn] = useState(0)
  const [score, setScore] = useState(0)
  const finish = useMiniGameRound(onComplete)
  const catchFruit = (index: number) => {
    if (turn >= 5) return
    onSound('catch')
    const next = turn + 1
    const nextScore = score + Number(index === target)
    setScore(nextScore)
    setTurn(next)
    if (next >= 5) window.setTimeout(() => finish(nextScore, 5), 220)
  }
  return <section className="mini-game-panel fruit-catch-game">
    <h3>Fruit Catch / Memory Pop</h3><p>Remember the target fruit, then catch it in each quick round.</p>
    <div className="fruit-target-card"><small>CATCH THIS</small><b>{fruits[target]}</b></div>
    <div className="fruit-catch-grid">{fruits.map((fruit, index) => <button key={fruit} disabled={turn >= 5} onClick={() => catchFruit(index)}>{fruit}</button>)}</div>
    <small>Round {Math.min(turn + 1, 5)} / 5 · caught {score}</small>
  </section>
}
