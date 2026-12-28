import { useMemo, useState } from 'react'
import { CalendarDays, Check, Clock3, Download, Edit3, RotateCcw, Trash2 } from 'lucide-react'
import type { Task } from '../types'
import { visibleStatus } from './HomePage'

type Filter = 'pending' | 'due_soon' | 'on_time' | 'late_passed' | 'no_submission' | 'history' | 'trash'
const labels: Record<Exclude<Filter,'history'|'trash'>, string> = { pending: 'Pending', due_soon: 'Due Soon', on_time: 'On Time', late_passed: 'Late Passed', no_submission: 'No Submission' }
const dateText = (time:number) => new Intl.DateTimeFormat('en-PH',{weekday:'short',month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}).format(time)
const filters: {id:Filter; label:string}[] = [{id:'pending',label:'Pending'},{id:'due_soon',label:'Due Soon'},{id:'on_time',label:'On Time'},{id:'late_passed',label:'Late Passed'},{id:'no_submission',label:'No Submission'},{id:'history',label:'History (All)'},{id:'trash',label:'Trash'}]

export default function PlannerPage({ tasks, onAdd, onComplete, onEdit, onDelete, onRestore, onDeleteForever, onExport, onWork }: {
  tasks: Task[]
  onAdd: () => void
  onComplete: (task:Task) => void
  onEdit: (task:Task) => void
  onDelete: (task:Task) => void
  onRestore: (task:Task) => void
  onDeleteForever: (task:Task) => void
  onExport: () => void
  onWork: (task?:Task) => void
}) {
  const [filter,setFilter] = useState<Filter>('pending')
  const now = Date.now()
  const active = tasks.filter(task => !task.deletedAt && !task.completedAt).sort((a,b)=>a.deadline-b.deadline)
  const dueSoon = (task: Task) => !task.deletedAt && !task.completedAt && task.deadline >= now && task.deadline - now <= 3 * 86_400_000
  const displayed = useMemo(() => tasks.filter(task => {
    if(filter==='trash') return !!task.deletedAt
    if(task.deletedAt) return false
    if(filter==='history') return true
    if(filter==='due_soon') return dueSoon(task)
    return visibleStatus(task)===filter
  }).sort((a,b)=>a.deadline-b.deadline),[tasks,filter,now])
  const suggestedMinutes = active.slice(0,3).reduce((sum,task)=>sum+task.estimatedMinutes,0)
  const chunks = Math.max(1,Math.ceil(suggestedMinutes/25))
  return <div className="page-stack planner-page">
    <section className="planner-hero"><div><span className="eyebrow">YOUR QUEST BOARD</span><h1>Planner</h1><p>A clear view of what’s due, and a gentle way to get started.</p></div><div className="planner-hero-actions"><button className="secondary" onClick={onExport}><Download size={16}/>Add to Calendar (.ics)</button><button className="primary" onClick={onAdd}>＋ Add activity</button></div></section>
    <section className="planner-smart-card"><div className="smart-icon"><Clock3 size={20}/></div><div><small>A DOABLE FIRST PASS</small><h2>{active.length ? `About ${suggestedMinutes} minutes · ${chunks} cozy work ${chunks===1?'chunk':'chunks'}` : 'Your schedule has room to breathe'}</h2><p>{active.length ? `Start with “${active[0].title}”. Try ${Math.min(25,active[0].estimatedMinutes)} minutes, then take a little break.` : 'Add an activity to get a simple, flexible plan.'}</p></div>{active.length>0&&<button className="secondary" onClick={()=>onWork(active[0])}>Start a work block</button>}</section>
    <div className="planner-list-heading"><div><small>ACTIVITY BOARD</small><h2>{filter==='history'?'History (All)':filter==='trash'?'Trash':labels[filter]}</h2></div><span>{displayed.length} {displayed.length===1?'activity':'activities'}</span></div>
    <nav className="planner-filters" aria-label="Activity status filters">{filters.map(item=>{
      const count = item.id==='trash' ? tasks.filter(task=>task.deletedAt).length
        : item.id==='history' ? tasks.filter(task=>!task.deletedAt).length
        : item.id==='due_soon' ? tasks.filter(dueSoon).length
        : tasks.filter(task=>!task.deletedAt&&visibleStatus(task,now)===item.id).length
      return <button key={item.id} className={filter===item.id?'active':''} onClick={()=>setFilter(item.id)}>{item.id==='trash'&&<Trash2 size={14}/>} {item.label}<span>{count}</span></button>
    })}</nav>
    <section className="task-list">{displayed.map(task=>{
      const status = visibleStatus(task,now)
      const deleted = !!task.deletedAt
      return <article className={`task-row status-${deleted?'trash':status}`} key={task.id}>
        <div className="task-status-dot">{task.completedAt?<Check size={14}/>:deleted?<Trash2 size={14}/>:<CalendarDays size={14}/>}</div>
        <div className="task-row-main"><div className="task-row-labels"><span className={`status-pill status-${deleted?'trash':status}`}>{deleted?'Deleted':labels[status as keyof typeof labels]}</span><span>{task.subject||'Schoolwork'}</span></div><h3>{task.title}</h3>{task.description&&<p>{task.description}</p>}<div className="task-row-meta"><span><CalendarDays size={14}/>{dateText(task.deadline)}</span><span><Clock3 size={14}/>{task.estimatedMinutes} min</span></div></div>
        <div className="task-row-actions">{deleted?<><button className="secondary" onClick={()=>onRestore(task)}><RotateCcw size={15}/>Restore</button><button className="task-action-icon danger" aria-label={`Delete ${task.title} forever`} onClick={()=>{if(window.confirm(`Permanently delete "${task.title}"? This cannot be undone.`))onDeleteForever(task)}}><Trash2 size={16}/></button></>:!task.completedAt?<><button className="task-action-icon" aria-label={`Start a work block for ${task.title}`} title="Start work block" onClick={()=>onWork(task)}><Clock3 size={16}/></button><button className="task-action-icon" aria-label={`Edit ${task.title}`} onClick={()=>onEdit(task)}><Edit3 size={16}/></button><button className="task-action-icon danger" aria-label={`Move ${task.title} to trash`} onClick={()=>onDelete(task)}><Trash2 size={16}/></button><button className="primary task-done" onClick={()=>onComplete(task)}><Check size={15}/>Done</button></>:<button className="task-action-icon" aria-label={`Move ${task.title} to trash`} onClick={()=>onDelete(task)}><Trash2 size={16}/></button>}</div>
      </article>
    })}{!displayed.length&&<div className="planner-empty"><div className="empty-plan-icon">{filter==='trash'?<Trash2 size={21}/>:<CalendarDays size={21}/>}</div><h3>{filter==='trash'?'Your trash is empty':'Nothing in this view'}</h3><p>{filter==='trash'?'Deleted activities can be restored here.':'You’re all caught up. Add an activity whenever you’re ready.'}</p>{filter==='pending'&&<button className="primary" onClick={onAdd}>Add activity</button>}</div>}</section>
  </div>
}
