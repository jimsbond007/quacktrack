import Dexie, { type Table } from 'dexie'
import type { ActivityNotification, AuditLog, EconomyTransaction, Task, WorkChunk } from './types'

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
  webNotifications?: boolean
  inAppReminders?: boolean
  muted?: boolean
  volumes?: { ui: number; quacks: number; duck?: number; alerts: number; ambient: number }
  activeSoundPackId?: string
  activeBackgroundId?: string
  weeklyWrappedAutoShownWeek?: string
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
  }
}

export const db = new BibeDatabase()
