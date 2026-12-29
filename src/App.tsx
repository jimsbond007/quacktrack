import { useCallback, useEffect, useMemo, useState } from 'react'
import { ChevronDown, Coins, House, ListTodo, Settings as SettingsIcon, ShoppingBag, Sparkles, UserRound, Wifi, WifiOff, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import Icon3D from './components/Icon3D'
import StreakPet from './components/StreakPet'
import { defaultStreakPetId } from './data/streakPets'
import type { Icon3DName } from './data/icon3d'
import Duck, { type DuckMood } from './Duck'
import { db, type DuckState, type ObjectiveRecord, type Profile, type Settings, type SubjectRecord } from './db'
import { titleCatalog } from './data/titles'
import type { ActivityNotification, AuditLog, StreakPetId, Task, WorkChunk } from './types'
import { starterOutfitIds, type Outfit } from './features/duck/outfits'
import { backgroundCatalog, starterBackgroundIds, type BackgroundDefinition } from './data/backgrounds'
import StorePage from './components/WardrobeShop'
import { checkDueNotifications } from './services/notifications'
import { downloadCalendarFile } from './services/calendar'
import { exportBackup, importBackup } from './services/backup'
import { manilaDateKey } from './services/date'
import { completeTaskWithReward, finishWorkBlock } from './services/rewards'
import { normalizeTaskRecord } from './services/migration'
import { claimAchievementReward, evaluateProgress, recordGameAction } from './services/achievementEngine'
import { claimObjectiveReward, syncObjectives } from './services/objectiveEngine'
import { playSoundAction } from './sound/SoundPackManager'
import type { SoundAction } from './audio/sfxMap'
import LoadingScreen from './components/LoadingScreen'
import WelcomePage from './components/WelcomePage'
import HomePage from './components/HomePage'
import PlannerPage from './components/PlannerPage'
import CompanionPage from './components/CompanionPage'
import NotificationPopover from './components/NotificationPopover'
import ProfileEditorModal from './components/ProfileEditorModal'
import PreferencesModal from './components/PreferencesModal'
import WeeklyWrappedModal from './components/WeeklyWrappedModal'
import TaskEditorModal, { type TaskDraft } from './components/TaskEditorModal'
import { currentWrappedWeekKey, weeklyWrappedAutoWindow } from './utils/weeklyWrappedEngine'
import { syncMoodleUpcoming } from './services/moodleImporter'
import { achievementCatalog } from './data/achievements'
import AchievementClaimModal from './components/AchievementClaimModal'
import ArcadeModal from './components/ArcadeModal'
import { saveStudyGameRound } from './services/arcadeRewards'
import { setBackgroundMusic } from './audio/gameAudio'

type Page = 'Home' | 'Planner' | 'Companion' | 'Store'
type BeforeInstallPromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }> }
const navigation: { label: Page; icon: Icon3DName }[] = [
  { label: 'Home', icon: 'home' },
  { label: 'Planner', icon: 'planner' },
  { label: 'Companion', icon: 'duck' },
  { label: 'Store', icon: 'store' },
]
const emptyDuck: DuckState = { id: 'main', level: 1, xp: 0, coins: 0, streak: 0, equippedItems: [] }
const initialVolumes = { ui: .65, quacks: .8, alerts: .7, ambient: .3 }
const initialSettings: Settings = { id: 'main', theme: 'dark', sound: true, batterySaver: false, reducedMotion: false, inAppReminders: true, dailyStudyMinutes: 120, streakPetId: defaultStreakPetId, typographyScale: 'cozy', volumes: initialVolumes, activeBackgroundId: 'sunlit-study-desk' }
function defaultProfile(now: number): Profile {
  return { id: 'main', nickname: '', course: '', yearLevel: '', bio: '', avatarBorder: 'gold', activeTitle: 'Hatchling', hasOnboarded: false, createdAt: now, updatedAt: now, timezone: 'Asia/Manila' }
}

function initialEquippedItems() {
  return [
    { slot: 'head' as const, outfitId: 'wardrobe-sunrise-cap' },
    { slot: 'body' as const, outfitId: 'barely-hatched' },
    { slot: 'prop' as const, outfitId: 'campus-id' },
  ]
}

export default function App() {
  const [page, setPage] = useState<Page>('Home')
  const [booting, setBooting] = useState(true)
  const [bootError, setBootError] = useState('')
  const [tasks, setTasks] = useState<Task[]>([])
  const [subjects, setSubjects] = useState<SubjectRecord[]>([])
  const [objectiveRows, setObjectiveRows] = useState<ObjectiveRecord[]>([])
  const [unclaimedAchievementId, setUnclaimedAchievementId] = useState<string>()
  const [profile, setProfile] = useState<Profile>(defaultProfile(Date.now()))
  const [duckState, setDuckState] = useState<DuckState>(emptyDuck)
  const [settings, setSettings] = useState<Settings>(initialSettings)
  const [ownedIds, setOwnedIds] = useState<string[]>([])
  const [ownedBackgroundIds, setOwnedBackgroundIds] = useState<string[]>([])
  const [equippedIds, setEquippedIds] = useState<string[]>([])
  const [achievementIds, setAchievementIds] = useState<string[]>([])
  const [titles, setTitles] = useState<string[]>([])
  const [notifications, setNotifications] = useState<ActivityNotification[]>([])
  const [workChunks, setWorkChunks] = useState<WorkChunk[]>([])
  const [qualifyingDates, setQualifyingDates] = useState<string[]>([])
  const [taskEditor, setTaskEditor] = useState<Task | undefined>()
  const [workTask, setWorkTask] = useState<Task | undefined>()
  const [taskEditorOpen, setTaskEditorOpen] = useState(false)
  const [profileEditorOpen, setProfileEditorOpen] = useState(false)
  const [preferencesOpen, setPreferencesOpen] = useState(false)
  const [weeklyWrappedOpen, setWeeklyWrappedOpen] = useState(false)
  const [arcadeOpen, setArcadeOpen] = useState(false)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [accountMenuOpen, setAccountMenuOpen] = useState(false)
  const [toast, setToast] = useState('')
  const [duckReaction, setDuckReaction] = useState<DuckMood>('idle')
  const [rewardFlight, setRewardFlight] = useState(0)
  const [notificationStatus, setNotificationStatus] = useState(() => typeof Notification !== 'undefined' && Notification.permission === 'granted' ? 'Browser alerts enabled' : 'Browser alerts are off')
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent>()
  const [isOnline, setIsOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine)

  const triggerSound = useCallback((action: SoundAction) => {
    void playSoundAction(action, { ...settings, muted: !!settings.muted }).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not play this sound effect.'))
  }, [settings])

  const openWeeklyWrapped = useCallback(() => {
    const weekKey = currentWrappedWeekKey()
    setWeeklyWrappedOpen(true)
    void db.settings.update('main', { weeklyWrappedAutoShownWeek: weekKey })
      .then(() => setSettings(current => ({ ...current, weeklyWrappedAutoShownWeek: weekKey })))
      .catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not save your Weekly Wrapped reminder.'))
  }, [])

  const reloadData = useCallback(async () => {
    const updatedObjectives = await syncObjectives()
    const [savedTasks, savedSubjects, savedProfile, savedDuck, savedSettings, outfits, backgrounds, equipped, achievements, unlockedTitles, savedNotifications, chunks, audit] = await Promise.all([
      db.tasks.toArray(), db.subjects.toArray(), db.profile.get('main'), db.duckState.get('main'), db.settings.get('main'),
      db.outfits.toArray(), db.backgrounds.toArray(), db.equipped.toArray(), db.achievements.toArray(), db.titles.toArray(),
      db.notifications.toArray(), db.workChunks.toArray(), db.auditLogs.toArray(),
    ])
    setTasks(savedTasks)
    setSubjects(savedSubjects.sort((a,b) => a.name.localeCompare(b.name)))
    setObjectiveRows(updatedObjectives)
    if (savedProfile) setProfile(savedProfile)
    if (savedDuck) setDuckState(savedDuck)
    if (savedSettings) setSettings(savedSettings)
    setOwnedIds(outfits.map(item => item.id))
    setOwnedBackgroundIds(backgrounds.map(item => item.id))
    setEquippedIds(equipped.sort((a,b) => (a.equippedAt ?? 0) - (b.equippedAt ?? 0)).map(item => item.outfitId))
    setAchievementIds(achievements.filter(item => item.unlockedAt).map(item => item.id))
    setUnclaimedAchievementId(achievements.filter(item => item.unlockedAt && !item.claimed).sort((a,b) => (a.unlockedAt ?? 0) - (b.unlockedAt ?? 0))[0]?.id)
    setTitles(unlockedTitles.map(item => item.id))
    const activeTasksById = new Map(savedTasks.filter(task => !task.deletedAt && !task.completedAt).map(task => [task.id, task]))
    setNotifications(savedNotifications.filter(item => {
      const task = activeTasksById.get(item.taskId)
      return !item.dismissedAt && !!task && item.id.startsWith(`${task.id}:${task.deadline}:`)
    }).sort((a,b) => b.triggerAt-a.triggerAt))
    setWorkChunks(chunks.sort((a,b) => b.startedAt-a.startedAt))
    setQualifyingDates([...new Set(audit.filter((item: AuditLog) => item.action === 'rewarded').map(item => manilaDateKey(item.timestamp)))])
  }, [])

  useEffect(() => {
    const updateOnline = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateOnline)
    window.addEventListener('offline', updateOnline)
    return () => {
      window.removeEventListener('online', updateOnline)
      window.removeEventListener('offline', updateOnline)
    }
  }, [])

  useEffect(() => {
    let active = true
    const init = async () => {
      await db.open()
      const now = Date.now()
        const existingProfile = await db.profile.get('main')
        const savedDuck = await db.duckState.get('main')
        const normalizedProfile: Profile = {
          ...defaultProfile(now),
          ...existingProfile,
          nickname: existingProfile?.nickname ?? '',
          hasOnboarded: existingProfile?.hasOnboarded ?? false,
          activeTitle: existingProfile?.activeTitle ?? 'Hatchling',
          updatedAt: now,
        }
        await db.profile.put(normalizedProfile)
        const normalizedDuck: DuckState = !savedDuck
          ? { ...emptyDuck, equippedItems: starterOutfitIds.slice(0, 1) }
          : { ...emptyDuck, ...savedDuck, level: Math.max(1, savedDuck.level || 1), equippedItems: savedDuck.equippedItems ?? [] }
        await db.duckState.put(normalizedDuck)
        const savedSettings = await db.settings.get('main')
        await db.settings.put({
          ...initialSettings,
          ...savedSettings,
          activeBackgroundId: savedSettings?.activeBackgroundId ?? initialSettings.activeBackgroundId,
          volumes: {
            ui: savedSettings?.volumes?.ui ?? initialVolumes.ui,
            quacks: savedSettings?.volumes?.quacks ?? savedSettings?.volumes?.duck ?? initialVolumes.quacks,
            alerts: savedSettings?.volumes?.alerts ?? initialVolumes.alerts,
            ambient: savedSettings?.volumes?.ambient ?? initialVolumes.ambient,
          },
        })
        for (const id of starterOutfitIds) {
          if (!await db.outfits.get(id)) await db.outfits.put({ id, unlockedAt: now, unlockSource: 'starter' })
        }
        for (const id of starterBackgroundIds) {
          if (!await db.backgrounds.get(id)) await db.backgrounds.put({ id, unlockedAt: now, unlockSource: 'starter' })
        }
        for (const item of initialEquippedItems()) {
          const current = await db.equipped.get(item.slot)
          if (!current || !await db.outfits.get(current.outfitId)) await db.equipped.put(item)
        }
        if (!await db.titles.get('hatchling')) await db.titles.put({ id: 'hatchling', unlockedAt: now, equipped: true })
        for (const task of await db.tasks.toArray()) {
          const migrated = normalizeTaskRecord(task)
          if (migrated.calendarSequence !== task.calendarSequence || migrated.calendarUid !== task.calendarUid || migrated.subtasks !== task.subtasks) {
            await db.tasks.put(migrated)
          }
        }
        const savedSubjects = await db.subjects.toArray()
        const subjectNames = new Set(savedSubjects.map(subject => subject.name.trim().toLocaleLowerCase()))
        for (const task of await db.tasks.toArray()) {
          const name = task.subject.trim()
          const key = name.toLocaleLowerCase()
          if (name && !subjectNames.has(key)) {
            await db.subjects.add({ id: crypto.randomUUID(), name, createdAt: task.createdAt, updatedAt: now })
            subjectNames.add(key)
          }
        }
        if (navigator.storage?.persist) await navigator.storage.persist()
      if (!navigator.onLine) await recordGameAction('offline_action', `startup-${manilaDateKey(now)}`, 'Opened the app without a network connection.', true)
      await evaluateProgress()
      await reloadData()
      if (active) setBooting(false)
    }
    init().catch(reason => {
      if (active) { setBootError(reason instanceof Error ? reason.message : 'QuackTrack could not open its local database.'); setBooting(false) }
    })
    return () => { active = false }
  }, [reloadData])

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme
    document.documentElement.dataset.reducedMotion = String(settings.reducedMotion || settings.batterySaver)
    document.documentElement.dataset.textScale = settings.typographyScale ?? 'cozy'
    document.documentElement.dataset.highContrast = String(!!settings.highContrast)
  }, [settings.theme, settings.reducedMotion, settings.batterySaver, settings.typographyScale, settings.highContrast])

  useEffect(() => {
    setBackgroundMusic(arcadeOpen && !!settings.backgroundMusic && settings.sound, !!settings.muted || !!settings.batterySaver)
    return () => { setBackgroundMusic(false) }
  }, [arcadeOpen, settings.backgroundMusic, settings.sound, settings.muted, settings.batterySaver])

  useEffect(() => {
    if (booting || !profile.hasOnboarded || !weeklyWrappedAutoWindow()) return
    const weekKey = currentWrappedWeekKey()
    if (settings.weeklyWrappedAutoShownWeek === weekKey) return
    openWeeklyWrapped()
  }, [booting, openWeeklyWrapped, profile.hasOnboarded, settings.weeklyWrappedAutoShownWeek])

  useEffect(() => {
    const handleDataChange = () => {
      void reloadData().catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not refresh local progress.'))
    }
    window.addEventListener('quacktrack:data-changed', handleDataChange)
    return () => window.removeEventListener('quacktrack:data-changed', handleDataChange)
  }, [reloadData])

  useEffect(() => {
    const beforeInstall = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', beforeInstall)
    return () => window.removeEventListener('beforeinstallprompt', beforeInstall)
  }, [])

  const checkReminders = useCallback(async () => {
    try {
      await checkDueNotifications(tasks, !!settings.webNotifications)
      const rows = await db.notifications.toArray()
      setNotifications(rows.filter(item => !item.dismissedAt).sort((a,b) => b.triggerAt-a.triggerAt))
    } catch (reason) {
      setToast(reason instanceof Error ? reason.message : 'Could not check deadline reminders.')
    }
  }, [tasks, settings.webNotifications])

  useEffect(() => {
    if (booting || !profile.hasOnboarded) return
    void checkReminders()
    const onFocus = () => { if (document.visibilityState === 'visible') void checkReminders() }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    return () => { window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus) }
  }, [booting, profile.hasOnboarded, checkReminders])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 3600)
    return () => window.clearTimeout(timer)
  }, [toast])

  const startApp = async () => {
    const updated = { ...profile, nickname: profile.nickname.trim() || 'Friend', hasOnboarded: true, updatedAt: Date.now() }
    await db.profile.put(updated)
    setProfile(updated)
  }

  const openNewTask = () => { setTaskEditor(undefined); setTaskEditorOpen(true) }
  const openEditTask = (task: Task) => { setTaskEditor(task); setTaskEditorOpen(true) }
  const openNotificationTask = async (id: string) => {
    const task = await db.tasks.get(id)
    setNotificationsOpen(false)
    if (task) openEditTask(task)
  }

  const saveTask = async (draft: TaskDraft) => {
    const now = Date.now()
    const subjectName = draft.subject.trim()
    if (subjectName) {
      const savedSubject = await db.subjects.filter(subject => subject.name.toLocaleLowerCase() === subjectName.toLocaleLowerCase()).first()
      if (!savedSubject) await db.subjects.add({ id: crypto.randomUUID(), name: subjectName, createdAt: now, updatedAt: now })
    }
    if (taskEditor) {
      const updated: Task = { ...taskEditor, ...draft, updatedAt: now, calendarSequence: taskEditor.calendarSequence + 1, calendarUid: taskEditor.calendarUid ?? `task-${taskEditor.id}@quacktrack.local` }
      await db.tasks.put(updated)
      await db.auditLogs.add({ id: crypto.randomUUID(), recordId: updated.id, action: 'edited', timestamp: now, details: 'Updated activity details or deadline.' })
      setToast('Your planner is updated.')
    } else {
      const id = crypto.randomUUID()
      const created: Task = { ...draft, id, createdAt: now, updatedAt: now, status: 'pending', calendarSequence: 0, calendarUid: `task-${id}@quacktrack.local`, subtasks: [] }
      await db.tasks.add(created)
      await db.auditLogs.add({ id: crypto.randomUUID(), recordId: created.id, action: 'created', timestamp: now, details: 'Added a new activity.' })
      setToast('Activity added to your planner.')
      triggerSound('taskAdded')
    }
    if (!navigator.onLine) await recordGameAction('offline_action', crypto.randomUUID(), 'Updated the Planner while offline.')
    const newAchievements = await evaluateProgress()
    if (newAchievements.length) triggerSound('achievement')
    await reloadData()
    setTaskEditorOpen(false)
    await checkReminders()
  }

  const completeTask = async (task: Task) => {
    if (task.completedAt || task.deletedAt) return
    const result = await completeTaskWithReward(task.id)
    if (!navigator.onLine) {
      await recordGameAction('offline_action', crypto.randomUUID(), 'Completed an activity while offline.')
      await db.auditLogs.add({ id: crypto.randomUUID(), recordId: result.task.id, action: 'offline_task_completed', timestamp: Date.now(), details: 'Completed an activity while offline.' })
    }
    const newAchievements = await evaluateProgress()
    if (result.task.status === 'on_time') triggerSound('taskOnTime')
    else triggerSound('latePassed')
    if (newAchievements.length) triggerSound('achievement')
    await reloadData()
    setDuckReaction(result.task.status === 'on_time' ? 'celebrate' : 'late')
    if (result.coins > 0) setRewardFlight(result.coins)
    window.setTimeout(() => setDuckReaction('idle'), 1800)
    window.setTimeout(() => setRewardFlight(0), 900)
    setToast(result.eligible ? `Lovely work · +${result.xp} XP · +${result.coins} coins` : 'Activity saved. Rewards unlock after the task has been on your planner for one minute.')
  }

  const softDelete = async (task: Task) => {
    const now = Date.now()
    await db.tasks.update(task.id, { deletedAt: now, deletionReason: 'Moved to trash', updatedAt: now, calendarSequence: task.calendarSequence + 1 })
    await db.auditLogs.add({ id: crypto.randomUUID(), recordId: task.id, action: 'deleted', timestamp: now, details: 'Moved activity to recoverable trash.' })
    triggerSound('trash')
    await reloadData()
    setToast('Moved to trash. You can restore it from Planner.')
  }

  const restoreTask = async (task: Task) => {
    const now = Date.now()
    await db.tasks.update(task.id, { deletedAt: undefined, deletionReason: undefined, updatedAt: now, calendarSequence: task.calendarSequence + 1 })
    await db.auditLogs.add({ id: crypto.randomUUID(), recordId: task.id, action: 'restored', timestamp: now, details: 'Restored activity from trash.' })
    triggerSound('restore')
    await reloadData()
  }

  const deleteTaskForever = async (task: Task) => {
    if (!task.deletedAt) throw new Error('Move this activity to Trash before deleting it permanently.')
    await db.transaction('rw', [db.tasks, db.notifications, db.auditLogs], async () => {
      await db.notifications.where('taskId').equals(task.id).delete()
      await db.tasks.delete(task.id)
      await db.auditLogs.add({ id: crypto.randomUUID(), recordId: task.id, action: 'deleted_forever', timestamp: Date.now(), details: 'Permanently removed activity from the planner.' })
    })
    triggerSound('trash')
    await reloadData()
    setToast('Activity permanently deleted.')
  }

  const saveWorkBlock = async (input: { taskId?: string; startedAt: number; endedAt: number; accomplishmentNote: string }) => {
    const chunk = await finishWorkBlock(input)
    if (!navigator.onLine) await recordGameAction('offline_action', chunk.id, 'Saved a verified focus block while offline.')
    const newAchievements = await evaluateProgress()
    triggerSound('workBlock')
    if (newAchievements.length) triggerSound('achievement')
    await reloadData()
    setWorkTask(undefined)
    setToast(`Focus block saved · +${chunk.xpAwarded} XP`)
  }

  const saveProfile = async (next: Profile) => {
    const title = titleCatalog.find(item => item.name === next.activeTitle || item.id === next.activeTitle)
    if (!title || !await db.titles.get(title.id)) throw new Error('That title has not been unlocked yet.')
    const updated = { ...next, activeTitle: title.name }
    await db.transaction('rw', [db.profile, db.titles], async () => {
      await db.titles.toCollection().modify(item => { item.equipped = item.id === title.id })
      await db.profile.put(updated)
    })
    setProfile(updated)
    setProfileEditorOpen(false)
  }

  const equipTitle = async (titleId: string) => {
    const title = titleCatalog.find(item => item.id === titleId)
    if (!title || !await db.titles.get(titleId)) throw new Error('That title has not been unlocked yet.')
    const updatedProfile = { ...profile, activeTitle: title.name, updatedAt: Date.now() }
    await db.transaction('rw', [db.profile, db.titles], async () => {
      await db.titles.toCollection().modify(item => { item.equipped = item.id === titleId })
      await db.profile.put(updatedProfile)
    })
    setProfile(updatedProfile)
  }

  const saveSettings = async (updates: Partial<Settings>) => {
    const next = { ...settings, ...updates }
    await db.settings.put(next)
    setSettings(next)
    if (updates.theme && updates.theme !== settings.theme) await recordGameAction('theme_used', updates.theme, updates.theme)
    if (updates.batterySaver !== undefined && updates.batterySaver !== settings.batterySaver && updates.batterySaver) await recordGameAction('brownout', manilaDateKey(Date.now()), 'Brownout mode enabled.')
  }

  const saveStudyBudget = async (minutes: number) => {
    if (!Number.isSafeInteger(minutes) || minutes < 15 || minutes > 1440) throw new Error('Choose a daily study budget between 15 minutes and 24 hours.')
    await saveSettings({ dailyStudyMinutes: minutes })
  }

  const askNotificationPermission = async () => {
    if (!('Notification' in window)) { setNotificationStatus('This browser does not support web notifications'); return }
    try {
      const permission = await Notification.requestPermission()
      if (permission === 'granted') {
        await saveSettings({ webNotifications: true })
        setNotificationStatus('Browser alerts enabled')
      } else {
        await saveSettings({ webNotifications: false })
        setNotificationStatus(permission === 'denied' ? 'Browser alerts blocked in system settings' : 'Browser alerts are off')
      }
    } catch (reason) { setNotificationStatus(reason instanceof Error ? reason.message : 'Could not enable browser alerts.') }
  }

  const unlockOutfit = async (item: Outfit) => {
    const rule = item.unlock
    if (rule.type === 'free') throw new Error('Starter gear is already in your collection.')
    let source: 'coins' | 'streak' | 'achievement' | 'prestige'
    await db.transaction('rw', db.outfits, db.duckState, db.achievements, db.transactions, async () => {
      if (await db.outfits.get(item.id)) return
      const currentDuck = await db.duckState.get('main')
      if (!currentDuck) throw new Error('Companion data is unavailable.')
      if (rule.type === 'coins') {
        if (currentDuck.coins < rule.amount) throw new Error('You need more coins to unlock this outfit.')
        await db.duckState.update('main', { coins: currentDuck.coins - rule.amount })
        await db.transactions.add({ id: `outfit:${item.id}:coins`, type: 'coins', amount: -rule.amount, reason: `Unlocked ${item.name}`, sourceId: item.id, createdAt: Date.now() })
        source = 'coins'
      } else if (rule.type === 'streak') {
        if (currentDuck.streak < rule.days) throw new Error(`Keep your study streak going for ${rule.days} days to unlock this.`)
        source = 'streak'
      } else if (rule.type === 'achievement') {
        if (!await db.achievements.get(rule.achievementId)) throw new Error('Complete the required achievement to unlock this.')
        source = 'achievement'
      } else {
        if (currentDuck.xp < rule.xp) throw new Error('Earn more XP to unlock this prestige outfit.')
        source = 'prestige'
      }
      await db.outfits.add({ id: item.id, unlockedAt: Date.now(), unlockSource: source })
    })
    await evaluateProgress()
    await reloadData()
  }

  const equipOutfit = async (item: Outfit) => {
    if (!await db.outfits.get(item.id)) throw new Error('Unlock this outfit before equipping it.')
    await db.equipped.put({ slot: item.slot, outfitId: item.id, equippedAt: Date.now() })
    const newAchievements = await recordGameAction('outfit_equipped', item.id, item.name)
    triggerSound('outfitEquipped')
    if (newAchievements.length) triggerSound('achievement')
    await reloadData()
  }

  const unequipOutfit = async (item: Outfit) => {
    const equipped = await db.equipped.get(item.slot)
    if (equipped?.outfitId === item.id) await db.equipped.delete(item.slot)
    await reloadData()
  }

  const unlockBackground = async (background: BackgroundDefinition) => {
    if (background.unlock.type === 'free') throw new Error('This background is already included with your starter collection.')
    const price = background.unlock.amount
    await db.transaction('rw', [db.backgrounds, db.duckState, db.transactions], async () => {
      if (await db.backgrounds.get(background.id)) return
      const currentDuck = await db.duckState.get('main')
      if (!currentDuck) throw new Error('Companion data is unavailable.')
      if (currentDuck.coins < price) throw new Error('You need more coins to unlock this background.')
      await db.duckState.update('main', { coins: currentDuck.coins - price })
      await db.transactions.add({ id: `background:${background.id}:coins`, type: 'coins', amount: -price, reason: `Unlocked ${background.name}`, sourceId: background.id, createdAt: Date.now() })
      await db.backgrounds.add({ id: background.id, unlockedAt: Date.now(), unlockSource: 'coins' })
    })
    await reloadData()
  }

  const equipBackground = async (backgroundId: string) => {
    if (!await db.backgrounds.get(backgroundId)) throw new Error('Unlock this background before selecting it.')
    await saveSettings({ activeBackgroundId: backgroundId })
  }

  const restoreBackup = async (contents: string) => {
    await importBackup(contents)
    await reloadData()
    setToast('QuackTrack backup restored.')
  }

  const addSubject = async (name: string, courseCode?: string) => {
    const cleanName = name.trim()
    if (!cleanName) throw new Error('Enter a subject name.')
    const existing = await db.subjects.filter(subject => subject.name.toLocaleLowerCase() === cleanName.toLocaleLowerCase()).first()
    if (existing) {
      if (courseCode?.trim()) await db.subjects.update(existing.id, { courseCode: courseCode.trim(), updatedAt: Date.now() })
    } else {
      const now = Date.now()
      await db.subjects.add({ id: crypto.randomUUID(), name: cleanName, courseCode: courseCode?.trim() || undefined, createdAt: now, updatedAt: now })
    }
    await reloadData()
    await evaluateProgress()
  }

  const syncMoodle = async (site: string, token: string) => {
    const count = await syncMoodleUpcoming(site, token)
    await reloadData()
    await evaluateProgress()
    return count
  }

  const claimAchievement = async (id: string) => {
    const reward = await claimAchievementReward(id)
    if (reward.alreadyClaimed) throw new Error('This achievement reward has already been claimed.')
    setUnclaimedAchievementId(undefined)
    triggerSound('achievement')
    await evaluateProgress()
    await reloadData()
    setToast(`Achievement claimed · +${reward.xp} XP · +${reward.coins} coins`)
  }

  const claimObjective = async (id: string) => {
    const reward = await claimObjectiveReward(id)
    triggerSound('coinAdded')
    await reloadData()
    setToast(`Objective claimed · +${reward.xp} XP · +${reward.coins} coins`)
  }

  const finishArcadeRound = async (input: { roundId: string; gameId: string; category: 'mind' | 'card'; correctAnswers: number; totalQuestions: number; durationMs: number }) => {
    const reward = await saveStudyGameRound(input)
    if (reward.coins || reward.xp) triggerSound('coinAdded')
    await reloadData()
    return reward
  }

  const petDuck = () => {
    triggerSound('duckPet')
    void recordGameAction('pet', crypto.randomUUID()).then(async ids => {
      if (ids.length) triggerSound('achievement')
      await reloadData()
    }).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not save your duck interaction.'))
  }

  const exportCalendar = () => {
    downloadCalendarFile(tasks.filter(task => !task.deletedAt))
    void recordGameAction('calendar_exported', manilaDateKey(Date.now()), 'Exported the planner calendar.')
      .then(reloadData)
      .catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not record the calendar export.'))
  }

  const installApp = async () => {
    if (!installPrompt) return
    await installPrompt.prompt()
    await installPrompt.userChoice
    setInstallPrompt(undefined)
  }

  const unreadCount = useMemo(() => notifications.filter(item => !item.readAt).length, [notifications])
  const openTaskFromNotification = (id: string) => { void openNotificationTask(id) }
  const openFruitPets = () => {
    setPage('Companion')
    window.setTimeout(() => document.querySelector('.streak-pet-choice-panel')?.scrollIntoView({ behavior: settings.reducedMotion || settings.batterySaver ? 'auto' : 'smooth', block: 'center' }), 80)
  }
  const markRead = (item: ActivityNotification) => {
    const readAt = Date.now()
    void db.notifications.update(item.id, { readAt }).then(() => setNotifications(previous => previous.map(current => current.id === item.id ? { ...current, readAt } : current))).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not mark reminder as read.'))
  }
  const dismissNotification = (item: ActivityNotification) => {
    const dismissedAt = Date.now()
    void db.notifications.update(item.id, { dismissedAt }).then(() => setNotifications(previous => previous.filter(current => current.id !== item.id))).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not dismiss this reminder.'))
  }

  if (booting) return <LoadingScreen/>
  if (bootError) return <main className="fatal-screen"><div className="fatal-card"><span>QUACKTRACK</span><h1>Your study corner couldn’t open.</h1><p>{bootError}</p><button className="primary" onClick={() => window.location.reload()}>Try again</button></div></main>
  if (!profile.hasOnboarded) return <WelcomePage onStart={() => void startApp().catch(reason => setBootError(reason instanceof Error ? reason.message : 'Could not finish setting up QuackTrack.'))} canInstall={!!installPrompt} onInstall={() => void installApp().catch(reason => setBootError(reason instanceof Error ? reason.message : 'Could not open the install prompt.'))}/>

  const pageContent = page === 'Home'
    ? <HomePage tasks={tasks} profile={profile} duckState={duckState} equippedIds={equippedIds} activeBackgroundId={settings.activeBackgroundId ?? 'sunlit-study-desk'} notifications={notifications} workChunks={workChunks} reactionMood={duckReaction} onAddTask={openNewTask} onOpenPlanner={() => setPage('Planner')} onOpenTask={openTaskFromNotification} onOpenWrapped={openWeeklyWrapped} onOpenArcade={() => setArcadeOpen(true)} reducedMotion={settings.reducedMotion || settings.batterySaver} streakPetId={settings.streakPetId ?? defaultStreakPetId} onPet={petDuck}/>
    : page === 'Planner'
      ? <PlannerPage tasks={tasks} subjects={subjects} dailyStudyMinutes={settings.dailyStudyMinutes ?? 120} onSaveStudyBudget={saveStudyBudget} onAddSubject={addSubject} onSyncMoodle={syncMoodle} onAdd={openNewTask} onComplete={task => { void completeTask(task).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not complete activity.')) }} onEdit={openEditTask} onDelete={task => { void softDelete(task).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not move activity to trash.')) }} onRestore={task => { void restoreTask(task).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not restore activity.')) }} onDeleteForever={task => { void deleteTaskForever(task).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not permanently delete activity.')) }} onExport={() => downloadCalendarFile(tasks.filter(task => !task.deletedAt))} onWork={task => { setWorkTask(task); setPage('Companion') }}/>
      : page === 'Companion'
        ? <CompanionPage duckState={duckState} profile={profile} equippedIds={equippedIds} achievements={achievementIds} titles={titleCatalog.filter(title => titles.includes(title.id)).map(({ id, name, icon3d }) => ({ id, name, icon3d }))} qualifyingDates={qualifyingDates} tasks={tasks} workChunks={workChunks} workTask={workTask} onWorkBlock={saveWorkBlock} reducedMotion={settings.reducedMotion || settings.batterySaver} streakPetId={settings.streakPetId ?? defaultStreakPetId} onSelectStreakPet={(petId: StreakPetId) => { void saveSettings({ streakPetId: petId }).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not save your streak pet.')) }} onProfile={() => setProfileEditorOpen(true)} onPet={petDuck} onEquipTitle={titleId => { void equipTitle(titleId).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not equip this title.')) }} onOpenWrapped={openWeeklyWrapped} objectiveRows={objectiveRows} onClaimObjective={claimObjective} onOpenArcade={() => setArcadeOpen(true)}/>
        : <StorePage coins={duckState.coins} xp={duckState.xp} streak={duckState.streak} ownedIds={ownedIds} equippedIds={equippedIds} achievements={achievementIds} onUnlock={unlockOutfit} onEquip={equipOutfit} onUnequip={unequipOutfit} onPreview={item => { void recordGameAction('outfit_previewed', item.id, item.name).then(reloadData).catch(reason => setToast(reason instanceof Error ? reason.message : 'Could not save this preview.')) }} backgrounds={backgroundCatalog} ownedBackgroundIds={ownedBackgroundIds} activeBackgroundId={settings.activeBackgroundId ?? 'sunlit-study-desk'} onUnlockBackground={unlockBackground} onEquipBackground={equipBackground} reducedMotion={settings.reducedMotion || settings.batterySaver} onShowCharacters={() => setPage('Companion')} onShowFruitPets={openFruitPets} onOpenGames={() => setArcadeOpen(true)}/>

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="sidebar-brand" href="#" onClick={event => {event.preventDefault();setPage('Home')}}><span className="brand-duck">Q</span><span>QuackTrack<small>YOUR STUDY SIDEKICK</small></span></a>
      <div className="sidebar-label">YOUR CORNER</div>
      <nav className="primary-nav" aria-label="Primary navigation">{navigation.map(item=><button key={item.label} className={page===item.label?'active':''} aria-current={page===item.label?'page':undefined} onClick={()=>{setPage(item.label);triggerSound('buttonClick')}}><Icon3D name={item.icon} size={30}/><span>{item.label}</span>{page===item.label&&<i/>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="sidebar-duck"><Duck compact equipped={equippedIds} mood="idle" reducedMotion={settings.reducedMotion || settings.batterySaver}/></div><b>A gentle reminder</b><p>Small steps count. Your pace is the right pace.</p><span>Made with care in Albay</span></div>
    </aside>
    <main className="main-column">
      <header className="topbar"><div className="mobile-brand"><span className="brand-duck">Q</span><b>QuackTrack</b></div><div className="topbar-greeting"><span className="topbar-mark"><Sparkles size={16}/></span><div><b>{page}</b><small>{page==='Home'?'Your cozy corner, just for you':'A little progress, at your pace'}</small></div></div>
        <div className="topbar-actions"><div className="balance-chip"><span><Sparkles size={14}/>{duckState.xp} XP</span><i/><span className="coin-label"><Coins size={15}/>{duckState.coins}</span></div><span className="header-status-pill streak-status"><StreakPet petId={settings.streakPetId ?? defaultStreakPetId} size={29} reducedMotion={settings.reducedMotion || settings.batterySaver}/><span>{duckState.streak}</span></span><span className={`header-status-pill connection-status ${isOnline?'online':'offline'}`}>{isOnline?<Wifi size={14}/>:<WifiOff size={14}/>}<span>{isOnline?'Online':'Offline'}</span></span>
          <div className="header-popover-anchor"><button className={`header-icon-button ${notificationsOpen?'selected':''}`} aria-label={`Notifications, ${unreadCount} unread`} aria-expanded={notificationsOpen} onClick={()=>{setNotificationsOpen(value=>!value);setAccountMenuOpen(false)}}><Icon3D name="bell" size={27}/>{unreadCount>0&&<i>{unreadCount>9?'9+':unreadCount}</i>}</button>{notificationsOpen&&<NotificationPopover items={notifications} unreadCount={unreadCount} onRead={markRead} onDismiss={dismissNotification} onOpenTask={openTaskFromNotification}/>}</div>
          <div className="header-popover-anchor"><button className="account-button" aria-expanded={accountMenuOpen} onClick={()=>{setAccountMenuOpen(value=>!value);setNotificationsOpen(false)}}><span className={`avatar-token border-${profile.avatarBorder}`}><Icon3D name="profile" size={27}/></span><span className="account-name">{profile.nickname||'Friend'}<small>{profile.activeTitle||'Hatchling'}</small></span><ChevronDown size={14}/></button>{accountMenuOpen&&<div className="account-popover"><button onClick={()=>{setProfileEditorOpen(true);setAccountMenuOpen(false)}}><UserRound size={16}/>Edit profile</button><button onClick={()=>{setPreferencesOpen(true);setAccountMenuOpen(false)}}><SettingsIcon size={16}/>Preferences</button></div>}</div>
        </div>
      </header>
      <div className={`page-content ${page === 'Store' ? 'has-wardrobe-hud' : ''}`}>{pageContent}</div>
      <nav className="mobile-tabbar" aria-label="Primary navigation">{navigation.map(item=><button key={item.label} className={page===item.label?'active':''} aria-current={page===item.label?'page':undefined} onClick={()=>{setPage(item.label);triggerSound('buttonClick')}}><Icon3D name={item.icon} size={31}/><span>{item.label}</span></button>)}</nav>
    </main>
    {taskEditorOpen&&<TaskEditorModal task={taskEditor} subjects={subjects.map(subject=>subject.name)} onClose={()=>setTaskEditorOpen(false)} onSave={saveTask}/>}
    {profileEditorOpen&&<ProfileEditorModal profile={profile} titles={titleCatalog.filter(title => titles.includes(title.id)).map(title => title.name)} onClose={()=>setProfileEditorOpen(false)} onSave={saveProfile}/>}
    {preferencesOpen&&<PreferencesModal settings={settings} onSave={saveSettings} onClose={()=>setPreferencesOpen(false)} onNotifications={askNotificationPermission} notificationStatus={notificationStatus} onExportBackup={exportBackup} onImportBackup={restoreBackup}/>}
    {weeklyWrappedOpen&&<WeeklyWrappedModal reducedMotion={settings.reducedMotion||settings.batterySaver} onClose={()=>setWeeklyWrappedOpen(false)} onSoundError={message=>setToast(message)}/>}
    {arcadeOpen&&<ArcadeModal onClose={()=>setArcadeOpen(false)} onFinish={finishArcadeRound} reducedMotion={settings.reducedMotion || settings.batterySaver} muted={!settings.sound || !!settings.muted || !!settings.batterySaver}/>}
    {unclaimedAchievementId && achievementCatalog.find(item => item.id === unclaimedAchievementId) && <AchievementClaimModal achievement={achievementCatalog.find(item => item.id === unclaimedAchievementId)!} reducedMotion={settings.reducedMotion || settings.batterySaver} onClaim={claimAchievement} onClose={() => setUnclaimedAchievementId(undefined)}/>}
    {rewardFlight>0&&<div className="coin-flight" aria-hidden="true"><Coins size={19}/>+{rewardFlight}</div>}
    {duckReaction!=='idle'&&<div className={`reaction-popover mood-${duckReaction}`} role="status"><Duck compact mood={duckReaction} reducedMotion={settings.reducedMotion||settings.batterySaver}/><span>{duckReaction==='celebrate'?'Lovely work! · Galing!':'You made progress. Next step, when you’re ready.'}</span></div>}
    {toast&&<div className="toast-message" role="status">{toast}<button aria-label="Dismiss message" onClick={()=>setToast('')}><X size={15}/></button></div>}
  </div>
}
