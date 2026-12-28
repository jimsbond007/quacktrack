import { useState } from 'react'
import { X } from 'lucide-react'
import type { Task } from '../types'

export interface TaskDraft {
  title: string
  subject: string
  description: string
  deadline: number
  difficulty: Task['difficulty']
  estimatedMinutes: number
}

function localInputDate(timestamp: number): string {
  const date = new Date(timestamp - new Date(timestamp).getTimezoneOffset() * 60_000)
  return date.toISOString().slice(0, 16)
}

export default function TaskEditorModal({ task, onClose, onSave }: { task?: Task; onClose: () => void; onSave: (draft: TaskDraft) => Promise<void> }) {
  const [error, setError] = useState('')
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const deadline = new Date(String(form.get('deadline'))).getTime()
    if (!Number.isFinite(deadline)) { setError('Choose a valid deadline.'); return }
    try {
      await onSave({
        title: String(form.get('title')).trim(),
        subject: String(form.get('subject') || 'Schoolwork').trim(),
        description: String(form.get('description') || '').trim(),
        deadline,
        difficulty: String(form.get('difficulty')) as Task['difficulty'],
        estimatedMinutes: Math.max(5, Number(form.get('minutes')) || 25),
      })
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save this task.') }
  }
  return <div className="modal-backdrop" onMouseDown={onClose}><form className="modal task-modal" onSubmit={submit} onMouseDown={event => event.stopPropagation()}>
    <header className="modal-head"><div><small>{task ? 'UPDATE YOUR PLAN' : 'A NEW LITTLE QUEST'}</small><h2>{task ? 'Edit activity' : 'Add activity'}</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></header>
    {error && <p className="form-error" role="alert">{error}</p>}
    <label>What needs doing?<input name="title" required maxLength={100} defaultValue={task?.title} placeholder="e.g. Read biology notes"/></label>
    <label>Subject<input name="subject" maxLength={48} defaultValue={task?.subject} placeholder="General Biology"/></label>
    <div className="form-grid"><label>Due date & time<input name="deadline" type="datetime-local" required defaultValue={task ? localInputDate(task.deadline) : localInputDate(Date.now() + 86_400_000)}/></label>
      <label>Effort<select name="difficulty" defaultValue={task?.difficulty ?? 'medium'}><option value="easy">Light</option><option value="medium">Steady</option><option value="hard">Big quest</option></select></label></div>
    <label>Suggested minutes<input name="minutes" type="number" min="5" max="480" defaultValue={task?.estimatedMinutes ?? 25}/></label>
    <label>Notes<textarea name="description" rows={3} defaultValue={task?.description} placeholder="Add helpful details (optional)"/></label>
    <button className="primary big-button full" type="submit">{task ? 'Save changes' : 'Add to my planner'}</button>
  </form></div>
}
