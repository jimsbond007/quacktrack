import { useState } from 'react'
import { ArrowLeft, Check, X } from 'lucide-react'
import type { StudyGame } from '../features/arcade/catalog'
import { studyGames } from '../features/arcade/catalog'
import { playGameSound, type GameSoundAction } from '../audio/gameAudio'
import type { MiniGameResult } from '../games/useMiniGameRound'
import type { GameReward } from '../services/arcadeRewards'
import BlockPuzzle from '../games/BlockPuzzle'
import DuckRiding from '../games/DuckRiding'
import UnoMatch from '../games/UnoMatch'
import SkyHop from '../games/SkyHop'
import FruitCatch from '../games/FruitCatch'
import Icon3D from './Icon3D'

export default function ArcadeModal({ onClose, onFinish, reducedMotion, muted }: {
  onClose: () => void
  onFinish: (input: { roundId: string; gameId: string; category: 'mind' | 'card'; correctAnswers: number; totalQuestions: number; durationMs: number }) => Promise<GameReward>
  reducedMotion: boolean
  muted: boolean
}) {
  const [game, setGame] = useState<StudyGame>()
  const [roundId, setRoundId] = useState('')
  const [startedAt, setStartedAt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [reward, setReward] = useState<GameReward>()
  const [score, setScore] = useState(0)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState('')

  const start = (selected: StudyGame) => {
    setGame(selected)
    setScore(0)
    setTotal(0)
    setReward(undefined)
    setError('')
    setStartedAt(Date.now())
    setRoundId(crypto.randomUUID())
  }

  const submitRound = async (result: MiniGameResult) => {
    if (!game || !roundId || busy || reward) return
    setBusy(true)
    setScore(result.correctAnswers)
    setTotal(result.totalQuestions)
    setError('')
    try {
      const saved = await onFinish({ ...result, roundId, gameId: game.id, category: game.category, durationMs: Date.now() - startedAt })
      setReward(saved)
      playGameSound('celebrate', { muted, reducedMotion })
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not save your game round.')
    } finally { setBusy(false) }
  }

  const sound = (action: GameSoundAction) => playGameSound(action, { muted, reducedMotion })
  const props = { onComplete: (result: MiniGameResult) => { void submitRound(result) }, onSound: sound, reducedMotion }
  const currentGame = game && { ...game, questions: game.questions }
  const miniGame = currentGame?.kind === 'block-puzzle' ? <BlockPuzzle key={game?.id} {...props}/> :
    currentGame?.kind === 'duck-riding' ? <DuckRiding key={game?.id} {...props}/> :
      currentGame?.kind === 'uno-match' ? <UnoMatch key={game?.id} {...props}/> :
        currentGame?.kind === 'sky-hop' ? <SkyHop key={game?.id} {...props}/> :
          currentGame?.kind === 'fruit-catch' ? <FruitCatch key={game?.id} {...props}/> : null

  return <div className="modal-backdrop arcade-backdrop" onMouseDown={onClose}>
    <section className="modal arcade-modal" role="dialog" aria-modal="true" aria-labelledby="arcade-title" onMouseDown={event => event.stopPropagation()}>
      <header className="modal-head arcade-head">
        <div><small>OFFLINE STUDY BREAK</small><h2 id="arcade-title">{game ? game.title : 'Study Arcade'}</h2></div>
        <button className="icon-button" onClick={onClose} aria-label="Close arcade"><X size={17}/></button>
      </header>
      {!game ? <>
        <p className="arcade-intro">Five original mini-games. Short offline rounds with small, daily-capped rewards.</p>
        <div className="arcade-game-grid arcade-five-games">{studyGames.map(item=><button className="arcade-game-card" key={item.id} onClick={()=>start(item)}><Icon3D name={item.icon} size={38}/><span><b>{item.title}</b><small>{item.summary}</small></span><i>Play</i></button>)}</div>
      </> : reward ? <div className="arcade-result">
        <span className="arcade-result-mark"><Check size={27}/></span><h3>Round complete</h3><b>{score} / {total} points</b>
        <div className="arcade-reward-row"><span><Icon3D name="coin" size={24}/>{reward.coins} coins</span><span><Icon3D name="sparkle" size={24}/>{reward.xp} XP</span></div>
        <p>{reward.coins || reward.xp ? 'Your reward is saved on this device.' : 'You can keep playing; today’s game rewards have reached their cap.'}</p>
        <button className="primary full" onClick={onClose}>Done</button>
      </div> : <div className="arcade-question">
        {miniGame}
        {busy&&<span className="arcade-feedback" role="status">Saving round…</span>}
        {error&&<p className="form-error" role="alert">{error}</p>}
        {error&&<button className="secondary" disabled={busy} onClick={()=>void submitRound({roundId,correctAnswers:score,totalQuestions:total,durationMs:Date.now()-startedAt})}>Retry saving</button>}
        <button className="arcade-back" disabled={busy} onClick={()=>{setGame(undefined);setError('')}}><ArrowLeft size={14}/> Back to games</button>
      </div>}
    </section>
  </div>
}
