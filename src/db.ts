import Dexie, { type Table } from 'dexie'
import type { ActivityNotification, AuditLog, EconomyTransaction, StreakPetId, Task, WorkChunk } from './types'

export interface Profile {
  id: string
  nickname: string
  course: string
  yearLevel: string
  bio: string
  avatarBorder: string
  activeTitle: string
  hasOnboarded: boolean
  createdAt: number
  updatedAt: number
  timezone: string
  studentId?: string
}

export interface DuckState {
  id: string
  level: number
  xp: number
  coins: number
  streak: number
  lastQualifyingDate?: string
  equippedItems: string[]
}

export interface Settings {
  id: string
  theme: 'dark' | 'light'
  sound: boolean
  batterySaver: boolean
  reducedMotion: boolean
  dailyStudyMinutes?: number
  streakPetId?: StreakPetId
  webNotifications?: boolean
  inAppReminders?: boolean
  muted?: boolean
  volumes?: { ui: number; quacks: number; duck?: number; alerts: number; ambient: number }
  activeSoundPackId?: string
  activeBackgroundId?: string
  weeklyWrappedAutoShownWeek?: string
  typographyScale?: 'compact' | 'cozy' | 'large'
  highContrast?: boolean
  backgroundMusic?: boolean
}

export interface SubjectRecord {
  id: string
  name: string
  courseCode?: string
  createdAt: number
  updatedAt: number
}

export interface LMSActivityRecord {
  id: string
  source: string
  title: string
  subject: string
  courseCode?: string
  deadline: number
  url?: string
  syncedAt: number
  completedAt?: number
}

export interface ObjectiveRecord {
  id: string
  progress: number
  claimedAt?: number
  periodKey: string
  updatedAt: number
}

export interface GameStatRecord {
  id: string
  gameId: string
  category: 'mind' | 'card'
  playedAt: number
  score: number
  correctAnswers: number
  totalQuestions: number
  durationMs: number
  offline: boolean
}

export interface WrappedSnapshotRecord {
  id: string
  weekKey: string
  createdAt: number
  stats: Record<string, unknown>
}

export interface NotificationLogRecord {
  id: string
  taskId: string
  type: 'three_day' | 'one_day' | 'day_of'
  scheduledAt: number
  status: 'pending' | 'delivered' | 'blocked' | 'dismissed'
  deliveredAt?: number
}

export interface OutfitRecord {
  id: string
  unlockedAt: number
  unlockSource: 'starter' | 'coins' | 'streak' | 'achievement' | 'prestige'
}

export interface BackgroundRecord {
  id: string
  unlockedAt: number
  unlockSource: 'starter' | 'coins'
}

export interface EquippedRecord {
  slot: 'head' | 'body' | 'prop'
  outfitId: string
  equippedAt?: number
}

export interface AchievementRecord {
  id: string
  unlockedAt?: number
  claimed: boolean
}

export interface TitleRecord {
  id: string
  unlockedAt: number
  equipped: boolean
}

export interface SoundPackRecord {
  id: string
  version: number
  sizeBytes: number
  installed: boolean
  installedAt?: number
  active: boolean
}

class BibeDatabase extends Dexie {
  tasks!: Table<Task, string>
  profile!: Table<Profile, string>
  duckState!: Table<DuckState, string>
  settings!: Table<Settings, string>
  notifications!: Table<ActivityNotification, string>
  workChunks!: Table<WorkChunk, string>
  auditLogs!: Table<AuditLog, string>
  transactions!: Table<EconomyTransaction, string>
  outfits!: Table<OutfitRecord, string>
  backgrounds!: Table<BackgroundRecord, string>
  equipped!: Table<EquippedRecord, string>
  achievements!: Table<AchievementRecord, string>
  titles!: Table<TitleRecord, string>
  soundPacks!: Table<SoundPackRecord, string>
  subjects!: Table<SubjectRecord, string>
  lmsActivities!: Table<LMSActivityRecord, string>
  objectives!: Table<ObjectiveRecord, string>
  gamesStats!: Table<GameStatRecord, string>
  wrappedSnapshots!: Table<WrappedSnapshotRecord, string>
  notificationLogs!: Table<NotificationLogRecord, string>

  constructor() {
    super('BIBE_DATABASE')
    this.version(1).stores({
      tasks: 'id, status, deadline, deletedAt, updatedAt',
      profile: 'id',
      duckState: 'id',
      settings: 'id',
    })
    this.version(2).stores({
      tasks: 'id, status, deadline, deletedAt, updatedAt',
      profile: 'id',
      duckState: 'id',
      settings: 'id',
      outfits: 'id, unlockSource, unlockedAt',
      equipped: 'slot, outfitId',
      achievements: 'id, unlockedAt, claimed',
      titles: 'id, unlockedAt, equipped',
      soundPacks: 'id, installed, active',
    })
    this.version(3).stores({
      tasks: 'id, status, deadline, deletedAt, updatedAt',
      profile: 'id',
      duckState: 'id',
      settings: 'id',
      outfits: 'id, unlockSource, unlockedAt',
      equipped: 'slot, outfitId',
      achievements: 'id, unlockedAt, claimed',
      titles: 'id, unlockedAt, equipped',
      soundPacks: 'id, installed, active',
      notifications: 'id, taskId, triggerAt, readAt, dismissedAt',
      workChunks: 'id, taskId, startedAt, endedAt',
      auditLogs: 'id, recordId, action, timestamp',
      transactions: 'id, type, createdAt, sourceId',
    })
    this.version(4).stores({
      tasks: 'id, status, deadline, deletedAt, updatedAt',
      profile: 'id',
      duckState: 'id',
      settings: 'id',
      outfits: 'id, unlockSource, unlockedAt',
      backgrounds: 'id, unlockSource, unlockedAt',
      equipped: 'slot, outfitId',
      achievements: 'id, unlockedAt, claimed',
      titles: 'id, unlockedAt, equipped',
      soundPacks: 'id, installed, active',
      notifications: 'id, taskId, triggerAt, readAt, dismissedAt',
      workChunks: 'id, taskId, startedAt, endedAt',
      auditLogs: 'id, recordId, action, timestamp',
      transactions: 'id, type, createdAt, sourceId',
    })
    this.version(5).stores({
      tasks: 'id, status, deadline, deletedAt, updatedAt, subject, lmsActivityId',
      profile: 'id',
      duckState: 'id',
      settings: 'id',
      outfits: 'id, unlockSource, unlockedAt',
      backgrounds: 'id, unlockSource, unlockedAt',
      equipped: 'slot, outfitId',
      achievements: 'id, unlockedAt, claimed',
      titles: 'id, unlockedAt, equipped',
      soundPacks: 'id, installed, active',
      notifications: 'id, taskId, triggerAt, readAt, dismissedAt',
      workChunks: 'id, taskId, startedAt, endedAt',
      auditLogs: 'id, recordId, action, timestamp',
      transactions: 'id, type, createdAt, sourceId',
      subjects: 'id, name, courseCode, createdAt',
      lmsActivities: 'id, source, deadline, subject, syncedAt',
      objectives: 'id, periodKey, claimedAt',
      gamesStats: 'id, gameId, category, playedAt, score',
      wrappedSnapshots: 'id, weekKey, createdAt',
      notificationLogs: 'id, taskId, scheduledAt, status',
    })
  }
}

export const db = new BibeDatabase()
