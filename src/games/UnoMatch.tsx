import { useState } from 'react'
import { useMiniGameRound } from './useMiniGameRound'
import type { MiniGameProps } from './MiniGameTypes'

const deck = [
  { color: 'coral', value: '1' }, { color: 'teal', value: '2' }, { color: 'gold', value: '3' },
  { color: 'violet', value: '2' }, { color: 'coral', value: '4' }, { color: 'teal', value: '5' },
  { color: 'gold', value: '1' }, { color: 'violet', value: '4' },
]

export default function UnoMatch({ onComplete, onSound }: MiniGameProps) {
  const [turn, setTurn] = useState(0)
  const [score, setScore] = useState(0)
  const [hand] = useState(() => [0, 1, 3, 5, 6].map(index => deck[index]))
  const finish = useMiniGameRound(onComplete)
  const top = deck[turn % deck.length]
  const play = (index: number) => {
    const card = hand[index]
    if (!card || turn >= 5) return
    onSound('cardSnap')
    const next = turn + 1
    const nextScore = score + Number(card.color === top.color || card.value === top.value)
    setScore(nextScore)
    setTurn(next)
    if (next >= 5) window.setTimeout(() => finish(nextScore, 5), 220)
  }
  return <section className="mini-game-panel uno-game">
    <h3>UNO-Style Card Match</h3><p>Play a matching color or number against the quick little bot.</p>
    <div className="uno-bot">BOT · {5 - turn} turns left</div>
    <div className={`uno-card face-up ${top.color}`}><b>{top.value}</b></div>
    <div className="uno-hand">{hand.map((card, index) => <button key={`${card.color}-${card.value}-${index}`} disabled={turn >= 5} className={`uno-card ${card.color}`} onClick={() => play(index)} aria-label={`Play ${card.color} card ${card.value}`}><b>{card.value}</b></button>)}</div>
    <small>Matches {score} / 5</small>
  </section>
}
