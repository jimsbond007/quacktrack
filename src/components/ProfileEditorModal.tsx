import { useState } from 'react'
import { X } from 'lucide-react'
import type { Profile } from '../db'

const borders = ['gold', 'berry', 'teal', 'violet']
export default function ProfileEditorModal({ profile, titles, onClose, onSave }: { profile: Profile; titles: string[]; onClose: () => void; onSave: (profile: Profile) => Promise<void> }) {
  const [error, setError] = useState('')
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    try {
      await onSave({ ...profile, nickname: String(form.get('nickname')).trim(), course: String(form.get('course')).trim(), yearLevel: String(form.get('yearLevel')).trim(), bio: String(form.get('bio')).trim(), avatarBorder: String(form.get('avatarBorder')), activeTitle: String(form.get('activeTitle')), updatedAt: Date.now() })
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not save your profile.') }
  }
  return <div className="modal-backdrop" onMouseDown={onClose}><form className="modal" onSubmit={submit} onMouseDown={event => event.stopPropagation()}>
    <header className="modal-head"><div><small>YOUR LITTLE PROFILE</small><h2>Edit profile</h2></div><button type="button" className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></header>
    {error && <p className="form-error">{error}</p>}
    <label>Display name<input name="nickname" required maxLength={24} defaultValue={profile.nickname}/></label>
    <div className="form-grid"><label>Course<input name="course" maxLength={60} defaultValue={profile.course} placeholder="BSIT"/></label><label>Year level<input name="yearLevel" maxLength={20} defaultValue={profile.yearLevel} placeholder="2nd year"/></label></div>
    <label>Bio<textarea name="bio" rows={3} maxLength={140} defaultValue={profile.bio} placeholder="A little about you…"/></label>
    <div className="form-grid"><label>Avatar border<select name="avatarBorder" defaultValue={profile.avatarBorder}>{borders.map(border => <option value={border} key={border}>{border[0].toUpperCase()+border.slice(1)}</option>)}</select></label>
      <label>Active title<select name="activeTitle" defaultValue={profile.activeTitle}>{titles.map(title => <option key={title}>{title}</option>)}</select></label></div>
    <button className="primary big-button full" type="submit">Save my profile</button>
  </form></div>
}
