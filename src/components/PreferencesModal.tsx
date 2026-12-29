import { useRef, useState } from 'react'
import { BellRing, Download, Moon, Sun, Upload, Volume2, X } from 'lucide-react'
import type { Settings } from '../db'
import SoundPackManagerPanel from '../sound/SoundPackManagerPanel'
import { setBackgroundMusic } from '../audio/gameAudio'

export default function PreferencesModal({ settings, onSave, onClose, onNotifications, notificationStatus, onExportBackup, onImportBackup }: {
  settings: Settings
  onSave: (updates: Partial<Settings>) => Promise<void>
  onClose: () => void
  onNotifications: () => Promise<void>
  notificationStatus: string
  onExportBackup: () => Promise<void>
  onImportBackup: (contents: string) => Promise<void>
}) {
  const [error, setError] = useState('')
  const [backupMessage, setBackupMessage] = useState('')
  const backupInput = useRef<HTMLInputElement>(null)
  const set = (updates: Partial<Settings>) => { setError(''); void onSave(updates).catch(reason => setError(reason instanceof Error ? reason.message : 'Could not save this preference.')) }
  const importFile = async (file?: File) => {
    if (!file) return
    if (!window.confirm('Restoring this backup replaces all QuackTrack data on this device. Continue?')) {
      if (backupInput.current) backupInput.current.value = ''
      return
    }
    try {
      await onImportBackup(await file.text())
      setBackupMessage('Backup restored on this device.')
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Could not restore this backup.')
      setBackupMessage('')
    } finally {
      if (backupInput.current) backupInput.current.value = ''
    }
  }
  return <div className="modal-backdrop" onMouseDown={onClose}><section className="modal preferences-modal" onMouseDown={event => event.stopPropagation()}>
    <header className="modal-head"><div><small>MAKE IT YOURS</small><h2>Preferences</h2></div><button className="icon-button" onClick={onClose} aria-label="Close"><X size={19}/></button></header>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="preference-group"><div className="preference-title"><span className="preference-icon"><Sun size={17}/></span><div><b>Display</b><small>Choose the feel of your study corner.</small></div></div>
      <div className="theme-choice">{(['dark','light'] as const).map(theme => <button key={theme} className={settings.theme === theme ? 'selected' : ''} onClick={() => set({ theme })}>{theme === 'dark' ? <Moon size={16}/> : <Sun size={16}/>} Cozy {theme === 'dark' ? 'Dark' : 'Light'}</button>)}</div>
      <label className="preference-scale"><span>Text size</span><select value={settings.typographyScale ?? 'cozy'} onChange={event => set({ typographyScale: event.target.value as NonNullable<Settings['typographyScale']> })}><option value="compact">Compact</option><option value="cozy">Cozy</option><option value="large">Large</option></select></label>
      <label className="preference-toggle"><span><b>Reduced motion / brownout mode</b><small>Pause ambient animation and particles.</small></span><button className={`toggle ${settings.reducedMotion ? 'on' : ''}`} aria-pressed={settings.reducedMotion} onClick={() => set({ reducedMotion: !settings.reducedMotion, batterySaver: !settings.reducedMotion })}><i/></button></label>
      <label className="preference-toggle"><span><b>High contrast</b><small>Strengthen borders and focus outlines.</small></span><button className={`toggle ${settings.highContrast ? 'on' : ''}`} aria-pressed={!!settings.highContrast} onClick={() => set({ highContrast: !settings.highContrast })}><i/></button></label>
      <label className="preference-toggle"><span><b>Arcade background music</b><small>Soft synthesized notes; no download or streaming.</small></span><button className={`toggle ${settings.backgroundMusic ? 'on' : ''}`} aria-pressed={!!settings.backgroundMusic} onClick={() => { const enabled = !settings.backgroundMusic; setBackgroundMusic(enabled, !!settings.muted); set({ backgroundMusic: enabled }) }}><i/></button></label>
    </div>
    <div className="preference-group"><div className="preference-title"><span className="preference-icon"><BellRing size={17}/></span><div><b>Notifications</b><small>Reminders are also kept in your in-app bell.</small></div></div>
      <button className="secondary notification-permission" onClick={() => void onNotifications()}>{notificationStatus}<span>Enable browser alerts</span></button>
    </div>
    <div className="preference-group"><div className="preference-title"><span className="preference-icon"><Download size={17}/></span><div><b>Local backup</b><small>Export or restore your planner and companion data as JSON.</small></div></div>
      <div className="theme-choice backup-actions"><button onClick={() => void onExportBackup().catch(reason => setError(reason instanceof Error ? reason.message : 'Could not export your backup.'))}><Download size={15}/>Export JSON</button><button onClick={() => backupInput.current?.click()}><Upload size={15}/>Restore JSON</button><input ref={backupInput} type="file" accept="application/json,.json" hidden onChange={event => void importFile(event.target.files?.[0])}/></div>
      {backupMessage && <small className="backup-success" role="status">{backupMessage}</small>}
    </div>
    <div className="preference-group sound-preference"><div className="preference-title"><span className="preference-icon"><Volume2 size={17}/></span><div><b>Offline sound packs</b><small>Download packs once to use them without a connection.</small></div></div><SoundPackManagerPanel onBatterySaverChange={enabled => set({ batterySaver: enabled, reducedMotion: enabled })}/></div>
  </section></div>
}
