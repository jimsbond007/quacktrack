export type TaskStatus = 'pending' | 'on_time' | 'late_passed' | 'no_submission'
export type Difficulty = 'easy' | 'medium' | 'hard'
export type StreakPetId = 'strawberry' | 'mango' | 'orange' | 'blueberry' | 'watermelon' | 'pineapple'

export interface Task {
  id: string
  lmsActivityId?: string
  title: string
  subject: string
  description: string
  deadline: number
  createdAt: number
  updatedAt: number
  completedAt?: number
  status: TaskStatus
  difficulty: Difficulty
  estimatedMinutes: number
  deletedAt?: number
  deletionReason?: string
  calendarUid?: string
  calendarSequence: number
  subtasks: string[]
}

export interface ActivityNotification {
  id: string
  taskId: string
  type: 'three_day' | 'one_day' | 'day_of'
  title: string
  message: string
  triggerAt: number
  createdAt: number
  readAt?: number
  dismissedAt?: number
}

export interface WorkChunk {
  id: string
  taskId?: string
  startedAt: number
  endedAt: number
  activeDuration: number
  accomplishmentNote: string
  xpAwarded: number
}

export interface AuditLog {
  id: string
  recordId: string
  action: 'created' | 'edited' | 'completed' | 'deleted' | 'restored' | 'deleted_forever' | 'rewarded' | 'pet' | 'outfit_equipped' | 'outfit_previewed' | 'calendar_exported' | 'offline_action' | 'brownout' | 'theme_used' | 'sound_pack_verified' | 'achievement_unlocked' | 'objective_claimed' | 'game_round' | 'offline_task_completed'
  timestamp: number
  details: string
}

export interface EconomyTransaction {
  id: string
  type: 'xp' | 'coins'
  amount: number
  reason: string
  sourceId: string
  createdAt: number
}
