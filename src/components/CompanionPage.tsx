import { useEffect, useMemo, useState } from 'react'
import { Award, BookOpenCheck, Check, Clock3, Coins, Flame, Medal, Play, Sparkles } from 'lucide-react'
import { achievementCatalog } from '../data/achievements'
import type { TitleDefinition } from '../data/titles'
import DuckStage from './DuckStage'
import Icon3D from './Icon3D'
import type { DuckState, ObjectiveRecord, Profile } from '../db'
import type { Task, WorkChunk } from '../types'
import ObjectiveBoard from './ObjectiveBoard'
import StreakFlameBadge from './StreakFlameBadge'
import type { StreakPetId } from '../types'

const rankForXP = (xp:number) => xp >= 1000 ? 'Grand Quack' : xp >= 500 ? 'Study Sage' : xp >= 200 ? 'Focus Friend' : xp >= 100 ? 'Curious Duckling' : 'Little Hatchling'
const nextRankXP = (xp:number) => xp < 100 ? 100 : xp < 200 ? 200 : xp < 500 ? 500 : xp < 1000 ? 1000 : 1500
const currentRankXP = (xp:number) => xp < 100 ? 0 : xp < 200 ? 100 : xp < 500 ? 200 : xp < 1000 ? 500 : 1000

export default function CompanionPage({ duckState, profile, equippedIds, achievements, titles, qualifyingDates, tasks, workChunks, workTask, onWorkBlock, reducedMotion, streakPetId, onSelectStreakPet, onProfile, onPet, onEquipTitle, onOpenWrapped, objectiveRows, onClaimObjective, onOpenArcade }: {
  duckState: DuckState
  profile: Profile
  equippedIds: string[]
  achievements: string[]
  titles: Pick<TitleDefinition, 'id' | 'name' | 'icon3d'>[]
  qualifyingDates: string[]
  tasks: Task[]
  workChunks: WorkChunk[]
  workTask?: Task
  onWorkBlock: (result:{taskId?:string;startedAt:number;endedAt:number;accomplishmentNote:string})=>Promise<void>
  reducedMotion: boolean
  streakPetId: StreakPetId
  onSelectStreakPet: (petId: StreakPetId) => void
  onProfile: () => void
  onPet: () => void
  onEquipTitle: (titleId: string) => void
  onOpenWrapped: () => void
  objectiveRows: ObjectiveRecord[]
  onClaimObjective: (id: string) => Promise<void>
  onOpenArcade: () => void
}) {
  const [startedAt,setStartedAt] = useState<number>()
  const [elapsed,setElapsed] = useState(0)
  const [note,setNote] = useState('')
  const [message,setMessage] = useState('')
  const now=Date.now()
  useEffect(()=>{
    if(!startedAt)return
    const timer=window.setInterval(()=>setElapsed(Math.floor((Date.now()-startedAt)/1000)),1000)
    return ()=>window.clearInterval(timer)
  },[startedAt])
  const rank=rankForXP(duckState.xp)
  const next=nextRankXP(duckState.xp)
  const progress=Math.min(100,Math.round((duckState.xp-currentRankXP(duckState.xp))/(next-currentRankXP(duckState.xp))*100))
  const completed=tasks.filter(task=>!task.deletedAt&&task.completedAt).length
  const hasNoSubmission=tasks.some(task=>!task.deletedAt&&!task.completedAt&&task.deadline<now)
  const focusMinutes=workChunks.reduce((sum,item)=>sum+Math.floor(item.activeDuration/60000),0)
  const history=useMemo(()=>{
    const date=new Date()
    return Array.from({length:7},(_,index)=>{
      const current=new Date(date)
      current.setDate(date.getDate()-(6-index))
      const key=`${current.getFullYear()}-${String(current.getMonth()+1).padStart(2,'0')}-${String(current.getDate()).padStart(2,'0')}`
      return {key,label:new Intl.DateTimeFormat('en',{weekday:'narrow'}).format(current),active:qualifyingDates.includes(key)}
    })
  },[qualifyingDates])
  const finish=async()=>{
    if(!startedAt)return
    try {
      await onWorkBlock({taskId:workTask?.id,startedAt,endedAt:Date.now(),accomplishmentNote:note.trim()||'Focused work session'})
      setStartedAt(undefined);setElapsed(0);setNote('');setMessage('A little focus goes a long way. Nice work!')
    }catch(error){setMessage(error instanceof Error?error.message:'Could not save your work block.')}
  }
  const start=()=>{setMessage('');setElapsed(0);setStartedAt(Date.now())}
  return <div className="page-stack companion-page">
    <section className="companion-stage"><div className="stage-copy"><span className="eyebrow">YOUR STUDY SIDEKICK</span><h1>A little room<br/>to recharge.</h1><p>Your duck grows with genuine progress. No countdowns, no pressure—just a friendly companion.</p><div className="companion-stage-actions"><button className="secondary" onClick={onProfile}>Edit my profile</button><button className="secondary weekly-wrapped-companion" onClick={onOpenWrapped}><Icon3D name="history" size={18}/>Weekly Wrapped</button><button className="secondary weekly-wrapped-companion" onClick={onOpenArcade}><Icon3D name="sparkle" size={18}/>Study Arcade</button></div><div className="stage-rank"><span><Medal size={16}/>{profile.activeTitle||rank}</span><small>{rank} · Level {duckState.level}</small></div></div><div className="companion-duck-stage"><div className="stage-glow"/><DuckStage equipped={equippedIds} emote={hasNoSubmission?'noSubmission':startedAt?'focusActive':'idle'} reducedMotion={reducedMotion} interactive onInteract={onPet} speech={hasNoSubmission?'Rest is part of the quest.':startedAt?'You’re doing great!':'Glad you’re here!'}/></div></section>
    <ObjectiveBoard rows={objectiveRows} onClaim={onClaimObjective}/>
    <section className="companion-stats"><article><span className="stat-icon gold"><Sparkles size={18}/></span><small>EXPERIENCE</small><b>{duckState.xp} XP</b><div className="companion-progress"><i style={{width:`${progress}%`}}/></div><span>{Math.max(0,next-duckState.xp)} XP to next rank</span></article><article className="streak-stat"><StreakFlameBadge streak={duckState.streak} petId={streakPetId} reducedMotion={reducedMotion} compact/><small>GENTLE STREAK</small><span>Built by real tasks & focus blocks</span></article><article><span className="stat-icon teal"><Coins size={18}/></span><small>DUCK COINS</small><b>{duckState.coins}</b><span>Spend them in the Outfit Store</span></article></section>
    <section className="streak-pet-choice-panel">
      <div><small>PERSONALIZE YOUR STREAK</small><h2>Choose your streak pet</h2><p>Your pick appears beside your streak around QuackTrack.</p></div>
      <StreakFlameBadge streak={duckState.streak} petId={streakPetId} reducedMotion={reducedMotion} onSelect={onSelectStreakPet}/>
    </section>
    <section className="companion-content-grid"><article className="streak-card"><div className="home-section-heading"><div><small>YOUR LITTLE TIMELINE</small><h2>Progress, day by day</h2></div><Flame size={18}/></div><div className="streak-timeline">{history.map(day=><div key={day.key} className={day.active?'active':''}><span>{day.label}</span><i>{day.active?<Check size={14}/>:null}</i></div>)}</div><p>Only completed meaningful tasks and qualifying focus blocks count. Missed days never take progress away.</p></article>
      <article className="focus-card"><div className="focus-card-head"><span className="stat-icon violet"><Clock3 size={18}/></span><div><small>{workTask?`FOR ${workTask.subject||'YOUR ACTIVITY'}`:'COZY WORK BLOCK'}</small><h2>{startedAt?'You’re in focus mode':workTask?workTask.title:'Make a little progress'}</h2></div></div>{startedAt?<><div className="focus-timer">{String(Math.floor(elapsed/60)).padStart(2,'0')}<small>:</small>{String(elapsed%60).padStart(2,'0')}</div><label className="focus-note-label">What are you working on?<input value={note} onChange={event=>setNote(event.target.value)} placeholder="A small, specific next step"/></label><button className="primary full" disabled={elapsed<300} onClick={()=>void finish()}><Check size={16}/>{elapsed<300?`Keep going · ${Math.max(0,5-Math.floor(elapsed/60))} min to qualify`:'Finish work block'}</button></>:<><p>Five minutes or more earns a small amount of XP, with a daily cap.</p><button className="primary full" onClick={start}><Play size={16}/>{workTask?'Start this work block':'Start a focus block'}</button></>}{message&&<p className="work-message" role="status">{message}</p>}</article>
    </section>
    <section className="achievement-section"><div className="home-section-heading"><div><small>{achievements.length} OF {achievementCatalog.length} EARNED</small><h2>Achievements & titles</h2></div><Award size={18}/></div><div className="achievement-grid">{achievementCatalog.map(item=>{const earned=achievements.includes(item.id);return <article className={`achievement-card ${earned?'earned':''}`} key={item.id}><Icon3D name={item.icon3d} size={39}/><div><small>{item.category}</small><h3>{item.title}</h3><p>{item.description}</p><span>+{item.rewardCoins} coins · +{item.rewardXp} XP</span></div><i>{earned?<Check size={15}/>:<Sparkles size={14}/>}</i></article>})}</div><div className="title-shelf"><div><BookOpenCheck size={17}/><b>Your unlocked titles</b></div><div className="title-chips">{titles.map(title=><button type="button" className={profile.activeTitle===title.name?'active':''} key={title.id} onClick={()=>onEquipTitle(title.id)}><Icon3D name={title.icon3d} size={20}/>{title.name}</button>)}{!titles.length&&<small>Keep going to unlock your first title.</small>}</div></div></section>
    <p className="companion-footnote">{completed} activities finished · {focusMinutes} focus minutes collected · {now?`Rank: ${rank}`:''}</p>
  </div>
}
