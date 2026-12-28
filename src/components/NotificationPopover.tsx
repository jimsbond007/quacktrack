import { Bell, Check, X } from 'lucide-react'
import type { ActivityNotification } from '../types'

export default function NotificationPopover({ items, unreadCount, onRead, onDismiss, onOpenTask }: {
  items: ActivityNotification[]
  unreadCount: number
  onRead: (item: ActivityNotification) => void
  onDismiss: (item: ActivityNotification) => void
  onOpenTask: (taskId: string) => void
}) {
  return <section className="notification-popover" aria-label="Notifications">
    <header><div><small>YOUR DEADLINE BUDDIES</small><h2>Reminders <span>{unreadCount}</span></h2></div><Bell size={18}/></header>
    {items.length === 0 ? <p className="empty-note">All clear for now. We’ll remind you when a deadline is close.</p> : <div className="notification-list">{items.map(item => <article key={item.id} className={!item.readAt?'unread':''}>
      <button className="notification-copy" onClick={() => { onRead(item); onOpenTask(item.taskId) }}><small>{item.type === 'three_day' ? '3 DAYS' : item.type === 'one_day' ? 'TOMORROW' : 'DUE TODAY'}</small><b>{item.title}</b><span>{item.message}</span></button>
      {!item.readAt && <button className="notification-control" aria-label="Mark as read" onClick={() => onRead(item)}><Check size={15}/></button>}
      <button className="notification-control" aria-label="Dismiss reminder" onClick={() => onDismiss(item)}><X size={15}/></button>
    </article>)}</div>}
  </section>
}
