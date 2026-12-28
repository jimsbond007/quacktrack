import type { Task } from '../types'
import { formatManilaDateTime, formatUtcDateTime, manilaParts } from './date'

function escapeText(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/\r\n|\r|\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;')
}

function foldLine(line: string): string {
  let output = ''
  let segment = ''
  let bytes = 0
  for (const char of line) {
    const charBytes = new TextEncoder().encode(char).length
    if (bytes + charBytes > 75) {
      output += `${segment}\r\n `
      segment = ''
      bytes = 1
    }
    segment += char
    bytes += charBytes
  }
  return output + segment
}

function alertDayStart(deadline: number): number {
  const { year, month, day } = manilaParts(deadline)
  return Date.UTC(year, month - 1, day) - 8 * 60 * 60 * 1000 + 8 * 60 * 60 * 1000
}

function dueDayTrigger(deadline: number): string {
  const minutesBeforeDue = Math.max(0, Math.floor((deadline - alertDayStart(deadline)) / 60000))
  if (minutesBeforeDue === 0) return 'TRIGGER;RELATED=START:PT0M'
  return `TRIGGER;RELATED=START:-PT${minutesBeforeDue}M`
}

function eventFor(task: Task, now: number): string[] {
  const uid = task.calendarUid ?? `task-${task.id}@quacktrack.local`
  const end = task.deadline + 60_000
  const lines = [
    'BEGIN:VEVENT',
    `UID:${escapeText(uid)}`,
    `SEQUENCE:${task.calendarSequence ?? 0}`,
    `DTSTAMP:${formatUtcDateTime(now)}Z`,
    `DTSTART;TZID=Asia/Manila:${formatManilaDateTime(task.deadline)}`,
    `DTEND;TZID=Asia/Manila:${formatManilaDateTime(end)}`,
    `SUMMARY:${escapeText(task.title)}`,
    `DESCRIPTION:${escapeText([task.subject, task.description].filter(Boolean).join(' — '))}`,
  ]
  if (task.deadline > now) {
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Deadline in 3 days', 'TRIGGER;RELATED=START:-P3D', 'END:VALARM')
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Deadline tomorrow', 'TRIGGER;RELATED=START:-P1D', 'END:VALARM')
    lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Deadline today', dueDayTrigger(task.deadline), 'END:VALARM')
  }
  lines.push('END:VEVENT')
  return lines
}

export function createCalendarFile(tasks: Task[], now = Date.now()): string {
  const events = tasks.filter(task => !task.deletedAt).flatMap(task => eventFor(task, now))
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//QuackTrack//Student Activity Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Manila',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0800',
    'TZOFFSETTO:+0800',
    'TZNAME:PHT',
    'END:STANDARD',
    'END:VTIMEZONE',
    ...events,
    'END:VCALENDAR',
  ]
  return `${lines.map(foldLine).join('\r\n')}\r\n`
}

export function downloadCalendarFile(tasks: Task[]): void {
  const blob = new Blob([createCalendarFile(tasks)], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `quacktrack-deadlines-${new Date().toISOString().slice(0, 10)}.ics`
  link.click()
  URL.revokeObjectURL(url)
}
