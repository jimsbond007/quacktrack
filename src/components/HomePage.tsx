import { useMemo } from 'react'
import { ArrowRight, BellRing, CalendarDays, CheckCircle2, CirclePlus, Clock3, Sparkles } from 'lucide-react'
import type { DuckMood } from '../Duck'
import Icon3D from './Icon3D'
import DuckStage, { type DuckEmote } from './DuckStage'
import type { DuckState, Profile } from '../db'
import type { ActivityNotification, Task, WorkChunk } from '../types'
import { manilaDateKey } from '../services/date'
import { backgroundCatalog } from '../data/backgrounds'
import StreakFlameBadge from './StreakFlameBadge'
import type { StreakPetId } from '../types'

export function visibleStatus(task: Task, now = Date.now()): Task['status'] {
  if (task.completedAt) return task.status
  return task.deadline < now ? 'no_submission' : 'pending'
}

function shortDate(timestamp: number): string {
  return new Intl.DateTimeFormat('en-PH', { weekday: 'short', month: 'short', day: 'numeric' }).format(timestamp)
}

export default function HomePage({ tasks, profile, duckState, equippedIds, activeBackgroundId, notifications, workChunks, reactionMood, onAddTask, onOpenPlanner, onOpenTask, onOpenWrapped, onOpenArcade, reducedMotion, streakPetId, onPet }: {
  tasks: Task[]
  profile: Profile
  duckState: DuckState
  equippedIds: string[]
  activeBackgroundId: string
  notifications: ActivityNotification[]
  workChunks: WorkChunk[]
  reactionMood: DuckMood
  onAddTask: () => void
  onOpenPlanner: () => void
  onOpenTask: (taskId: string) => void
  onOpenWrapped: () => void
  onOpenArcade: () => void
  reducedMotion: boolean
  streakPetId: StreakPetId
  onPet: () => void
}) {
  const now = Date.now()
  const active = useMemo(() => tasks.filter(task => !task.deletedAt && !task.completedAt).sort((a,b) => a.deadline - b.deadline), [tasks])
  const urgent = active.filter(task => task.deadline - now <= 3 * 86_400_000 && task.deadline >= now)
  const focusMinutes = workChunks.filter(chunk => manilaDateKey(chunk.startedAt) === manilaDateKey(now)).reduce((sum, chunk) => sum + Math.floor(chunk.activeDuration / 60_000), 0)
  const completed = tasks.filter(task => !task.deletedAt && !!task.completedAt).length
  const suggestions = active.slice(0, 3)
  const activeBackground = backgroundCatalog.find(item => item.id === activeBackgroundId) ?? backgroundCatalog[0]
  const mascotEmote: DuckEmote = active.some(task => task.deadline < now) ? 'noSubmission' : reactionMood === 'celebrate' ? 'onTime' : reactionMood === 'late' ? 'latePassed' : urgent.length ? 'dueSoon' : 'idle'
  return <div className="page-stack">
    <section className="home-welcome-card"><div className={`background-art scene-${activeBackground.id}`} aria-hidden="true" style={{ backgroundColor: `${activeBackground.palette[0]}88` }}><span className="scene-sun"/><span className="scene-back-hill"/><span className="scene-front-hill"/><span className="scene-desk"/><span className="scene-detail"/></div><div className="home-welcome-copy"><span className="eyebrow">YOUR COZY STUDY CORNER</span><h1>Hi, {profile.nickname || 'friend'} <span className="wave">✦</span></h1><p>One small step is a lovely start. What feels doable today?</p><div className="home-quick-stats"><span><Clock3 size={15}/>{focusMinutes} focus min</span><span><CheckCircle2 size={15}/>{completed} finished</span></div></div>
      <div className="home-duck"><DuckStage equipped={equippedIds} emote={mascotEmote} reducedMotion={reducedMotion} interactive showEmoteSpeech={false} onInteract={onPet}/></div>
    </section>
    {urgent.length > 0 && <section className="urgent-strip"><div className="urgent-mark"><BellRing size={18}/></div><div><b>Coming up soon</b><span>{urgent.length} {urgent.length === 1 ? 'activity is' : 'activities are'} due within 3 days</span></div><button onClick={onOpenPlanner}>See what’s due <ArrowRight size={15}/></button></section>}
    <div className="home-section-heading"><div><small>YOUR NEXT LITTLE WINS</small><h2>Today’s gentle plan</h2></div><button className="text-button" onClick={onOpenPlanner}>Open planner <ArrowRight size={15}/></button></div>
    {suggestions.length ? <section className="suggestion-grid">{suggestions.map((task,index) => <article className={`suggestion-card suggestion-${index+1}`} key={task.id}>
      <span className="suggestion-index">0{index+1}</span><small>{task.subject || 'SCHOOLWORK'}</small><h3>{task.title}</h3><div className="suggestion-meta"><span><CalendarDays size={14}/>{shortDate(task.deadline)}</span><span><Clock3 size={14}/>{task.estimatedMinutes} min</span></div><button onClick={() => onOpenTask(task.id)}>View activity <ArrowRight size={14}/></button>
    </article>)}</section> : <section className="empty-plan"><div className="empty-plan-icon"><Sparkles size={22}/></div><div><h3>Your day is open</h3><p>Add an activity whenever you’re ready. No streaks or points to catch up on.</p></div><button className="primary" onClick={onAddTask}><CirclePlus size={16}/> Add an activity</button></section>}
    {suggestions.length > 0 && <button className="quick-capture" onClick={onAddTask}><CirclePlus size={16}/> Quickly add another activity</button>}
    <div className="home-feature-actions"><button className="weekly-wrapped-trigger" onClick={onOpenWrapped}><Sparkles size={20}/><span><b>Your week, gently wrapped</b><small>Celebrate progress at your own pace.</small></span><ArrowRight size={15}/></button><button className="arcade-entry" onClick={onOpenArcade}><Icon3D name="sparkle" size={30}/><span><b>Study Arcade</b><small>Take a short offline break</small></span><ArrowRight size={15}/></button></div>
    <section className="home-lower-grid">    <article className="home-progress-card"><div className="home-section-heading"><div><small>YOUR COMPANION</small><h2>Little by little</h2></div><StreakFlameBadge streak={duckState.streak} petId={streakPetId} reducedMotion={reducedMotion} compact/></div><div className="home-progress-row"><div className="level-medallion">{duckState.level}</div><div className="progress-copy"><b>Level {duckState.level} · {profile.activeTitle || 'Hatchling'}</b><span>{duckState.xp} XP earned · {duckState.coins} coins tucked away</span><div className="mini-progress"><i style={{width:`${Math.min(100, duckState.xp % 100)}%`}}/></div></div></div><p className="gentle-footnote">Progress only comes from meaningful tasks and focus blocks. No pressure—your companion is happy you’re here.</p></article>
      <article className="home-reminders-card"><div className="home-section-heading"><div><small>REMINDERS</small><h2>Your next deadlines</h2></div><BellRing size={17}/></div>{notifications.slice(0,2).map(item => <button className="home-reminder" key={item.id} onClick={() => onOpenTask(item.taskId)}><span><b>{item.title}</b><small>{item.message}</small></span><ArrowRight size={15}/></button>)}{!notifications.length && active.slice(0,2).map(task => <button className="home-reminder" key={task.id} onClick={() => onOpenTask(task.id)}><span><b>{task.title}</b><small>Due {shortDate(task.deadline)}</small></span><ArrowRight size={15}/></button>)}{!active.length && !notifications.length && <p className="empty-note">No deadlines yet. Enjoy the breathing room.</p>}</article>
    </section>
  </div>
}
