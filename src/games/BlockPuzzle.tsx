import { useMemo, useState } from 'react'
import { useMiniGameRound } from './useMiniGameRound'
import type { MiniGameProps } from './MiniGameTypes'

const colors = ['#ff6f91', '#65c9d5', '#ffd260', '#9c81ed']

export default function BlockPuzzle({ onComplete, onSound }: MiniGameProps) {
  const [target] = useState(() => Math.floor(Math.random() * colors.length))
  const [selected, setSelected] = useState<number[]>([])
  const finish = useMiniGameRound(onComplete)
  const tiles = useMemo(() => Array.from({ length: 16 }, (_, index) => index % 4 === 0 ? target : Math.floor(Math.random() * colors.length)), [target])
  const choose = (index: number) => {
    if (selected.includes(index)) return
    onSound('tap')
    const next = [...selected, index]
    setSelected(next)
    if (next.length >= 5) {
      const score = next.filter(tile => tiles[tile] === target).length
      window.setTimeout(() => finish(score, 5), 260)
    }
  }
  return <section className="mini-game-panel">
    <h3>Block Puzzle</h3><p>Find five blocks that match the target color.</p>
    <div className="block-puzzle-target" style={{ backgroundColor: colors[target] }} aria-label="Target color"/>
    <div className="block-puzzle-grid" role="group" aria-label="Color block puzzle">{tiles.map((color, index) => <button key={index} aria-label={`Color block ${index + 1}`} disabled={selected.includes(index)} style={{ backgroundColor: colors[color] }} onClick={() => choose(index)}/>)}</div>
    <small>{Math.min(5, selected.length)} / 5 blocks selected</small>
  </section>
}
