import { z } from 'zod'
import { db } from '../db'
import type { Task } from '../types'

const responseSchema = z.object({
  events: z.array(z.object({
    id: z.union([z.number(), z.string()]),
    name: z.string().min(1),
    timestart: z.number().nonnegative(),
    courseid: z.union([z.number(), z.string()]).optional(),
    url: z.string().optional(),
  })),
}).passthrough()

export async function syncMoodleUpcoming(siteAddress: string, token: string): Promise<number> {
  const site = new URL(siteAddress.trim())
  if (site.protocol !== 'https:' && !(site.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(site.hostname))) {
    throw new Error('Use an HTTPS Moodle site so the temporary access token is protected in transit.')
  }
  if (!token.trim()) throw new Error('Enter a Moodle web-service token to import your upcoming activities.')

  const endpoint = new URL('/webservice/rest/server.php', site.origin)
  const body = new URLSearchParams({
    wstoken: token.trim(),
    wsfunction: 'core_calendar_get_calendar_upcoming_view',
    moodlewsrestformat: 'json',
  })
  const response = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body })
  if (!response.ok) throw new Error(`Moodle could not return upcoming activities (${response.status}).`)
  const raw: unknown = await response.json()
  if (typeof raw === 'object' && raw !== null && 'exception' in raw) throw new Error('Moodle rejected the read-only calendar request. Check the service permission and token.')
  const parsed = responseSchema.safeParse(raw)
  if (!parsed.success) throw new Error(`Moodle returned an unexpected activity list: ${parsed.error.issues[0]?.message ?? 'invalid response'}`)

  const now = Date.now()
  const source = site.host.toLowerCase()
  const events = parsed.data.events.filter(event => event.timestart > 0 && event.name.trim())
  await db.transaction('rw', [db.lmsActivities, db.tasks, db.subjects, db.auditLogs], async () => {
    for (const event of events) {
      const externalId = `moodle:${source}:${event.id}`
      const courseId = event.courseid === undefined ? undefined : String(event.courseid)
      const subject = courseId ? `Moodle course ${courseId}` : 'Moodle activities'
      const courseCode = courseId ? `MOODLE-${courseId}` : undefined
      if (courseId) {
        const subjectId = `moodle:${source}:course:${courseId}`
        if (!await db.subjects.get(subjectId)) {
          await db.subjects.add({ id: subjectId, name: subject, courseCode, createdAt: now, updatedAt: now })
        }
      }

      const activity = {
        id: externalId,
        source,
        title: event.name.trim(),
        subject,
        courseCode,
        deadline: event.timestart * 1000,
        url: event.url,
        syncedAt: now,
      }
      await db.lmsActivities.put(activity)

      const linkedTask = await db.tasks.where('lmsActivityId').equals(externalId).first()
      if (linkedTask) {
        if (!linkedTask.completedAt && !linkedTask.deletedAt) {
          await db.tasks.update(linkedTask.id, { title: activity.title, subject, deadline: activity.deadline, updatedAt: now })
        }
        continue
      }
      const id = crypto.randomUUID()
      const task: Task = {
        id,
        lmsActivityId: externalId,
        title: activity.title,
        subject,
        description: `Imported from Moodle (${source}).`,
        deadline: activity.deadline,
        createdAt: now,
        updatedAt: now,
        status: 'pending',
        difficulty: 'medium',
        estimatedMinutes: 25,
        calendarSequence: 0,
        calendarUid: `task-${id}@quacktrack.local`,
        subtasks: [],
      }
      await db.tasks.add(task)
      await db.auditLogs.add({ id: crypto.randomUUID(), recordId: id, action: 'created', timestamp: now, details: `Imported upcoming Moodle activity ${event.id}.` })
    }
  })
  window.dispatchEvent(new Event('quacktrack:data-changed'))
  return events.length
}
