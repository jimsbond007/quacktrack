import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Download, Eye, EyeOff, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import { db, type DuckState, type Profile, type Settings } from '../db'
import { backgroundCatalog, type BackgroundDefinition } from '../data/backgrounds'
import { outfitCatalog, type Outfit } from '../features/duck/outfits'
import { playSoundAction } from '../sound/SoundPackManager'
import type { WrappedExportPayload } from '../utils/wrappedExporter'
import { downloadWrappedPng, renderWrappedPagePng, renderWrappedPng } from '../utils/wrappedExporter'
import { computeWeeklyWrapped, type WeeklyWrappedStats } from '../utils/weeklyWrappedEngine'
import DuckStage from './DuckStage'
import Icon3D from './Icon3D'
import '../styles/wrapped.css'

interface WeeklyWrappedModalProps {
  reducedMotion: boolean
  onClose: () => void
  onSoundError: (message: string) => void
}

interface WrappedData {
  stats: WeeklyWrappedStats
  profile: Profile
  duck: DuckState
  settings: Settings
  outfit: Outfit
  background: BackgroundDefinition
  equippedIds: string[]
}

const SLIDE_DURATION = 6500

function AnimatedNumber({ value, reducedMotion }: { value: number; reducedMotion: boolean }) {
  const [shown, setShown] = useState(reducedMotion ? value : 0)
  useEffect(() => {
    if (reducedMotion) {
      setShown(value)
      return
    }
    let frame = 0
    const started = performance.now()
    const update = (now: number) => {
      const progress = Math.min(1, (now - started) / 500)
      setShown(Math.round(value * (1 - Math.pow(1 - progress, 3))))
      if (progress < 1) frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [reducedMotion, value])
  return <>{shown.toLocaleString()}</>
}

function formatFocusTime(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const remainingMinutes = minutes % 60
  return hours ? `${hours}h ${remainingMinutes}m` : `${minutes}m`
}

export default function WeeklyWrappedModal({ reducedMotion, onClose, onSoundError }: WeeklyWrappedModalProps) {
  const [data, setData] = useState<WrappedData>()
  const [loadError, setLoadError] = useState('')
  const [activeSlide, setActiveSlide] = useState(0)
  const [paused, setPaused] = useState(reducedMotion)
  const [muted, setMuted] = useState(true)
  const [hideIdentity, setHideIdentity] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [posterUrl, setPosterUrl] = useState('')
  const [posterBlob, setPosterBlob] = useState<Blob>()
  const [exportError, setExportError] = useState('')
  const touchStart = useRef<number>()
  const posterUrls = useRef<string[]>([])

  useEffect(() => () => {
    posterUrls.current.forEach(url => URL.revokeObjectURL(url))
  }, [])

  useEffect(() => {
    let active = true
    const load = async () => {
      const stats = await computeWeeklyWrapped()
      const [profile, duck, settings, equipped] = await Promise.all([
        db.profile.get('main'),
        db.duckState.get('main'),
        db.settings.get('main'),
        db.equipped.toArray(),
      ])
      if (!profile || !duck || !settings) throw new Error('Your local profile is not ready for Weekly Wrapped.')
      const equippedRows = equipped.sort((a, b) => (a.equippedAt ?? 0) - (b.equippedAt ?? 0))
      const equippedIds = equippedRows.map(item => item.outfitId)
      const outfit = [...equippedRows].reverse().map(item => outfitCatalog.find(candidate => candidate.id === item.outfitId)).find(Boolean)
        ?? outfitCatalog.find(item => item.id === 'barely-hatched')
      if (!outfit) throw new Error('The default duck outfit is missing from the local catalog.')
      const background = backgroundCatalog.find(item => item.id === settings.activeBackgroundId) ?? backgroundCatalog[0]
      if (!background) throw new Error('The local background catalog is empty.')
      if (active) setData({ stats, profile, duck, settings, outfit, background, equippedIds })
    }
    load().catch(reason => {
      if (active) setLoadError(reason instanceof Error ? reason.message : 'Could not calculate your local weekly activity.')
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (reducedMotion) setPaused(true)
  }, [reducedMotion])

  useEffect(() => {
    if (!data || paused || activeSlide >= 6 || reducedMotion) return
    const timer = window.setTimeout(() => setActiveSlide(current => Math.min(6, current + 1)), SLIDE_DURATION)
    return () => window.clearTimeout(timer)
  }, [activeSlide, data, paused, reducedMotion])

  const payload = useMemo<WrappedExportPayload | undefined>(() => data ? ({
    stats: data.stats,
    profile: data.profile,
    outfit: data.outfit,
    background: data.background,
    theme: data.settings.theme,
    hideIdentity,
  }) : undefined, [data, hideIdentity])

  useEffect(() => {
    if (activeSlide !== 6 || !payload) return
    let active = true
    setPosterUrl('')
    setPosterBlob(undefined)
    setExportError('')
    renderWrappedPng('story', payload).then(story => {
      if (!active) return
      const objectUrl = URL.createObjectURL(story)
      posterUrls.current.push(objectUrl)
      setPosterUrl(objectUrl)
      setPosterBlob(story)
    }).catch(reason => {
      if (active) setExportError(reason instanceof Error ? reason.message : 'Could not prepare your poster preview.')
    })
    return () => {
      active = false
    }
  }, [activeSlide, payload])

  useEffect(() => {
    const keydown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') setActiveSlide(current => Math.max(0, current - 1))
      if (event.key === 'ArrowRight') setActiveSlide(current => Math.min(6, current + 1))
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [onClose])

  const navigate = (direction: -1 | 1) => {
    setActiveSlide(current => Math.max(0, Math.min(6, current + direction)))
    if (!muted && data?.settings.sound) {
      void playSoundAction('buttonClick', { ...data.settings, muted: false }).catch(reason => {
        onSoundError(reason instanceof Error ? reason.message : 'Could not play the story sound.')
      })
    }
  }

  const exportCurrentPage = async () => {
    if (!payload || !data) return
    if (activeSlide === 6) {
      if (!posterBlob) return
      downloadWrappedPng(posterBlob, `quacktrack-weekly-summary-${data.stats.weekKey}.png`)
      setExportError('Your summary PNG download was requested.')
      return
    }
    setExporting(true)
    setExportError('')
    try {
      const blob = await renderWrappedPagePng(activeSlide, payload)
      downloadWrappedPng(blob, `quacktrack-weekly-${data.stats.weekKey}-slide-${activeSlide + 1}.png`)
      setExportError(`Slide ${activeSlide + 1} PNG download was requested.`)
    } catch (reason) {
      setExportError(reason instanceof Error ? reason.message : 'Could not export this story slide.')
    } finally {
      setExporting(false)
    }
  }

  const goToSlide = (next: number) => setActiveSlide(Math.max(0, Math.min(6, next)))
  const days = data?.stats.days ?? []
  const maxActivity = Math.max(1, ...days.map(day => day.activity))
  const maxSubjectMinutes = Math.max(1, ...(data?.stats.topSubjects ?? []).map(subject => subject.minutes))
  const exportSucceeded = exportError.includes('download was requested') || exportError === 'Caption copied.'

  if (loadError) return <div className="modal-backdrop wrapped-backdrop" onMouseDown={onClose}><section className="modal wrapped-error-panel" role="alertdialog" aria-modal="true" aria-labelledby="wrapped-error-title" onMouseDown={event => event.stopPropagation()}>
    <header className="modal-head"><div><small>WEEKLY ACTIVITY WRAPPED</small><h2 id="wrapped-error-title">Could not build your recap</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></header>
    <p>{loadError}</p><button className="primary" onClick={onClose}>Close</button>
  </section></div>

  if (!data) return <div className="modal-backdrop wrapped-backdrop"><section className="modal wrapped-loading" aria-live="polite"><Icon3D name="duck" size={40}/><b>Gathering your week from this device…</b></section></div>

  return <div className="modal-backdrop wrapped-backdrop" onMouseDown={onClose}>
    <section className={`wrapped-story ${data.settings.theme === 'light' ? 'wrapped-light' : 'wrapped-dark'} ${reducedMotion ? 'wrapped-reduced-motion' : ''}`} role="dialog" aria-modal="true" aria-label="Weekly Activity Wrapped" onMouseDown={event => event.stopPropagation()}
      onTouchStart={event => { touchStart.current = event.changedTouches[0]?.clientX }}
      onTouchEnd={event => {
        const start = touchStart.current
        const end = event.changedTouches[0]?.clientX
        if (start !== undefined && end !== undefined && Math.abs(start - end) > 48) navigate(start > end ? 1 : -1)
        touchStart.current = undefined
      }}>
      <header className="wrapped-topline">
        <div className="wrapped-progress" aria-label={`Slide ${activeSlide + 1} of 7`}>
          {Array.from({ length: 7 }, (_, index) => <button key={index} aria-label={`Slide ${index + 1}`} className={`${index < activeSlide ? 'complete' : ''} ${index === activeSlide ? 'current' : ''} ${paused ? 'paused' : ''}`} onClick={() => goToSlide(index)}><i/></button>)}
        </div>
        <div className="wrapped-controls">
          <button className="wrapped-control" onClick={() => setPaused(current => !current)} aria-label={paused ? 'Play' : 'Pause'} title={paused ? 'Play' : 'Pause'}><span>{paused ? <Play size={15}/> : <Pause size={15}/>}</span></button>
          <button className="wrapped-control" onClick={() => setMuted(current => !current)} aria-label={muted ? 'Sound on' : 'Mute'} title={muted ? 'Sound on' : 'Mute'}><span>{muted ? <VolumeX size={15}/> : <Volume2 size={15}/>}</span></button>
          <button className="wrapped-control" onClick={onClose} aria-label="Close"><span><X size={17}/></span></button>
        </div>
      </header>

      <main className="wrapped-slide-viewport" aria-live="polite" onClick={event => {
        const target = event.target
        if (!(target instanceof HTMLElement) || target.closest('button,input,label')) return
        const bounds = event.currentTarget.getBoundingClientRect()
        const x = event.clientX - bounds.left
        if (x < bounds.width * .2) navigate(-1)
        else if (x > bounds.width * .8) navigate(1)
      }}>
        <section key={activeSlide} className={`wrapped-slide wrapped-slide-${activeSlide + 1}`}>
          {activeSlide === 0 && <div className="wrapped-opener">
            <span className="wrapped-date-pill">{data.stats.dateRange}</span>
            <div className="wrapped-mascot-orbit"><div className="wrapped-orbit-glow"/><DuckStage equipped={data.equippedIds} emote={reducedMotion ? 'idle' : 'pet'} reducedMotion={reducedMotion} speech={null}/></div>
            <h1>Your Week,<br/><em>Quacked.</em></h1>
          </div>}

          {activeSlide === 1 && <div className="wrapped-output-slide">
            <h2>Tasks Crushed</h2>
            <div className="wrapped-hero-count"><AnimatedNumber value={data.stats.tasksCompleted} reducedMotion={reducedMotion}/><small>TASKS COMPLETED</small></div>
            <div className="wrapped-output-grid">
              <article><Icon3D name="check" size={42}/><b>{data.stats.onTime}</b><small>On Time</small></article>
              <article><Icon3D name="alert" size={42}/><b>{data.stats.latePassed}</b><small>Late Passed</small></article>
              <article><Icon3D name="focus" size={42}/><b>{data.stats.workBlocks}</b><small>Work Blocks</small></article>
            </div>
            <span className={`wrapped-delta ${data.stats.taskDelta < 0 ? 'down' : ''}`}>{data.stats.taskDelta >= 0 ? '+' : ''}{data.stats.taskDelta} tasks vs last week</span>
          </div>}

          {activeSlide === 2 && <div className="wrapped-peak-slide">
            <h2>Peak Productivity<br/>Window</h2>
            <div className="wrapped-week-chart" aria-label="Daily activity, Monday through Sunday">
              {days.map(day => <div className={`wrapped-day-bar ${day.key === data.stats.peakDay.key ? 'peak' : ''}`} key={day.key}>
                <span className="wrapped-bar-value">{day.activity || ''}</span><i style={{ height: `${Math.max(9, day.activity / maxActivity * 100)}%` }}/><small>{day.shortLabel}</small>
              </div>)}
            </div>
            <article className="wrapped-peak-callout"><Icon3D name="clock" size={44}/><div><small>{data.stats.peakDay.label} {data.stats.peakHourLabel}</small><b>{data.stats.peakWorkBlocks} work {data.stats.peakWorkBlocks === 1 ? 'block' : 'blocks'}</b></div></article>
          </div>}

          {activeSlide === 3 && <div className="wrapped-streak-slide">
            <h2>Streak & Rewards</h2>
            <div className="wrapped-streak-hero"><Icon3D name="flame" size={68}/><div><small>STREAK</small><b><AnimatedNumber value={data.stats.currentStreak} reducedMotion={reducedMotion}/><span> {data.stats.currentStreak === 1 ? 'day' : 'days'}</span></b></div></div>
            <div className="wrapped-economy-grid">
              <article><Icon3D name="sparkle" size={36}/><small>XP</small><b>+<AnimatedNumber value={data.stats.xpGained} reducedMotion={reducedMotion}/></b></article>
              <article><Icon3D name="coin" size={36}/><small>COINS</small><b>+<AnimatedNumber value={data.stats.coinsEarned} reducedMotion={reducedMotion}/></b></article>
            </div>
            <div className="wrapped-achievements">
              <div><small>ACHIEVEMENTS UNLOCKED</small><b>{data.stats.achievements.length} this week</b></div>
              <div className="wrapped-badge-row">
                {data.stats.achievements.length
                  ? data.stats.achievements.map(item => <span className="wrapped-badge" title={item.title} key={item.id}><Icon3D name={item.icon3d} size={30}/></span>)
                : <span className="wrapped-no-badges">Your next badge is waiting whenever it’s earned.</span>}</div>
            </div>
          </div>}

          {activeSlide === 4 && <div className="wrapped-persona-slide">
            <div className="wrapped-starburst" aria-hidden="true"/>
            <div className="wrapped-persona-mascot"><DuckStage equipped={data.equippedIds} emote={reducedMotion ? 'idle' : 'levelUpOrEquip'} reducedMotion={reducedMotion} speech={null}/></div>
            <div className="wrapped-persona-badge"><Icon3D name="medal" size={58}/><h2>{data.stats.persona}</h2></div>
            <span className="wrapped-level-label">LEVEL {data.stats.duckLevel} · {data.profile.activeTitle || 'Hatchling'}</span>
          </div>}

          {activeSlide === 6 && <div className="wrapped-poster-slide">
            {posterUrl
              ? <img className="wrapped-summary-image" src={posterUrl} alt="Your full Weekly Wrapped summary poster"/>
              : <div className="wrapped-poster-placeholder"><Icon3D name="duck" size={42}/><span>{exportError || 'Preparing your offline summary…'}</span></div>}
          </div>}

          {activeSlide === 5 && <div className="wrapped-subject-slide">
            <div className="wrapped-subject-heading">
              <h2>Top 5 Subjects</h2>
              <p>Total focus · {formatFocusTime(data.stats.focusMinutes)}</p>
            </div>
            {data.stats.topSubjects.length
              ? <ol className="wrapped-subject-list">{data.stats.topSubjects.map((subject, index) => <li key={subject.subject}>
                <span className="wrapped-subject-rank">{String(index + 1).padStart(2, '0')}</span>
                <div className="wrapped-subject-detail">
                  <div><b>{subject.courseCode ? `${subject.courseCode} · ${subject.subject}` : subject.subject}</b><span>{formatFocusTime(subject.minutes)} · {subject.workBlocks} {subject.workBlocks === 1 ? 'block' : 'blocks'} · {subject.tasksCompleted} done / {subject.tasksListed} listed</span></div>
                  <i><span style={{ width: `${Math.max(4, subject.minutes / maxSubjectMinutes * 100)}%` }}/></i>
                </div>
                <span className="wrapped-subject-time">{formatFocusTime(subject.minutes)}</span>
              </li>)}</ol>
              : <div className="wrapped-subject-empty"><Icon3D name="focus" size={48}/><p>No subject-linked tasks or focus blocks were recorded this week.</p></div>}
          </div>}
        </section>
      </main>

      <nav className="wrapped-slide-navigation" aria-label="Weekly Wrapped slides">
        <button onClick={() => navigate(-1)} disabled={activeSlide === 0} aria-label="Back"><ChevronLeft size={19}/></button>
        <span>{activeSlide + 1} <i>/</i> 7</span>
        {activeSlide === 6 && <button className="wrapped-privacy-control" aria-pressed={hideIdentity} onClick={() => setHideIdentity(current => !current)} aria-label={hideIdentity ? 'Show identity' : 'Hide identity'} title={hideIdentity ? 'Show identity' : 'Hide identity'}>{hideIdentity ? <EyeOff size={16}/> : <Eye size={16}/>}</button>}
        <button className="wrapped-save-page" onClick={() => void exportCurrentPage()} disabled={exporting || (activeSlide === 6 && !posterBlob)} aria-label={activeSlide === 6 ? 'Save summary' : `Save slide ${activeSlide + 1}`} title={activeSlide === 6 ? 'Save summary' : `Save slide ${activeSlide + 1}`}><Download size={16}/></button>
        <button onClick={() => navigate(1)} disabled={activeSlide === 6} aria-label="Next"><ChevronRight size={19}/></button>
      </nav>
      {exportError && <p className={`wrapped-navigation-message ${exportSucceeded ? 'wrapped-export-success' : ''}`} role="status">{exportError}</p>}
    </section>
  </div>
}
