import { db, type AchievementRecord, type BackgroundRecord, type DuckState, type EquippedRecord, type OutfitRecord, type Profile, type Settings, type SoundPackRecord, type TitleRecord } from '../db'
import type { ActivityNotification, AuditLog, EconomyTransaction, Task, WorkChunk } from '../types'

interface BackupTables {
  tasks: Task[]
  profile: Profile[]
  duckState: DuckState[]
  settings: Settings[]
  notifications: ActivityNotification[]
  workChunks: WorkChunk[]
  auditLogs: AuditLog[]
  transactions: EconomyTransaction[]
  outfits: OutfitRecord[]
  backgrounds: BackgroundRecord[]
  equipped: EquippedRecord[]
  achievements: AchievementRecord[]
  titles: TitleRecord[]
  soundPacks: SoundPackRecord[]
}

interface BackupFile {
  format: 'quacktrack-backup'
  version: 1
  exportedAt: string
  tables: BackupTables
}

const tableNames = [
  'tasks', 'profile', 'duckState', 'settings', 'notifications', 'workChunks',
  'auditLogs', 'transactions', 'outfits', 'backgrounds', 'equipped',
  'achievements', 'titles', 'soundPacks',
] as const

export async function exportBackup(): Promise<void> {
  const file: BackupFile = {
    format: 'quacktrack-backup',
    version: 1,
    exportedAt: new Date().toISOString(),
    tables: {
      tasks: await db.tasks.toArray(),
      profile: await db.profile.toArray(),
      duckState: await db.duckState.toArray(),
      settings: await db.settings.toArray(),
      notifications: await db.notifications.toArray(),
      workChunks: await db.workChunks.toArray(),
      auditLogs: await db.auditLogs.toArray(),
      transactions: await db.transactions.toArray(),
      outfits: await db.outfits.toArray(),
      backgrounds: await db.backgrounds.toArray(),
      equipped: await db.equipped.toArray(),
      achievements: await db.achievements.toArray(),
      titles: await db.titles.toArray(),
      soundPacks: await db.soundPacks.toArray(),
    },
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }))
  link.download = `quacktrack-backup-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(link.href)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validateBackup(value: unknown): BackupFile {
  if (!isRecord(value) || value.format !== 'quacktrack-backup' || value.version !== 1 || !isRecord(value.tables)) {
    throw new Error('This is not a supported QuackTrack backup.')
  }
  for (const name of tableNames) {
    const records = value.tables[name]
    const key = name === 'equipped' ? 'slot' : 'id'
    if (!Array.isArray(records) || !records.every(record => isRecord(record) && typeof record[key] === 'string')) {
      throw new Error(`The backup has invalid ${name} data.`)
    }
  }
  return value as unknown as BackupFile
}

export async function importBackup(contents: string): Promise<void> {
  let parsed: unknown
  try {
    parsed = JSON.parse(contents)
  } catch {
    throw new Error('The selected file is not valid JSON.')
  }
  const backup = validateBackup(parsed)
  await db.transaction(
    'rw',
    [db.tasks, db.profile, db.duckState, db.settings, db.notifications, db.workChunks, db.auditLogs, db.transactions,
      db.outfits, db.backgrounds, db.equipped, db.achievements, db.titles, db.soundPacks],
    async () => {
      await Promise.all([
        db.tasks.clear(), db.profile.clear(), db.duckState.clear(), db.settings.clear(),
        db.notifications.clear(), db.workChunks.clear(), db.auditLogs.clear(), db.transactions.clear(),
        db.outfits.clear(), db.backgrounds.clear(), db.equipped.clear(), db.achievements.clear(),
        db.titles.clear(), db.soundPacks.clear(),
      ])
      const tables: BackupTables = backup.tables
      await Promise.all([
        tables.tasks.length && db.tasks.bulkPut(tables.tasks),
        tables.profile.length && db.profile.bulkPut(tables.profile),
        tables.duckState.length && db.duckState.bulkPut(tables.duckState),
        tables.settings.length && db.settings.bulkPut(tables.settings),
        tables.notifications.length && db.notifications.bulkPut(tables.notifications),
        tables.workChunks.length && db.workChunks.bulkPut(tables.workChunks),
        tables.auditLogs.length && db.auditLogs.bulkPut(tables.auditLogs),
        tables.transactions.length && db.transactions.bulkPut(tables.transactions),
        tables.outfits.length && db.outfits.bulkPut(tables.outfits),
        tables.backgrounds.length && db.backgrounds.bulkPut(tables.backgrounds),
        tables.equipped.length && db.equipped.bulkPut(tables.equipped),
        tables.achievements.length && db.achievements.bulkPut(tables.achievements),
        tables.titles.length && db.titles.bulkPut(tables.titles),
        tables.soundPacks.length && db.soundPacks.bulkPut(tables.soundPacks),
      ])
    },
  )
}
