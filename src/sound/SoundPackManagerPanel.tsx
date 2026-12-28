import { useEffect, useState } from 'react'
import { Check, Download, HardDrive, Music2, Play, RotateCw, ShieldCheck, Trash2, Volume2, VolumeX } from 'lucide-react'
import { db, type Settings, type SoundPackRecord } from '../db'
import { recordGameAction } from '../services/achievementEngine'
import { deleteSoundPack, installSoundPack, playPackedSound, playSoundAction, readSoundManifest, unlockAudio, verifySoundPack, type SoundCategory, type SoundPackManifest } from './SoundPackManager'

const categories: { id: SoundCategory; label: string }[] = [
  { id: 'ui', label: 'Interface SFX' }, { id: 'quacks', label: 'Duck quacks' }, { id: 'alerts', label: 'Rewards & alerts' }, { id: 'ambient', label: 'Ambient' },
]
const defaultVolumes = { ui: 0.65, quacks: 0.8, alerts: 0.7, ambient: 0.3 }
const formatSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`

export default function SoundPackManagerPanel({ onBatterySaverChange }: { onBatterySaverChange: (enabled: boolean) => void }) {
  const [packs, setPacks] = useState<SoundPackManifest[]>([])
  const [records, setRecords] = useState<Record<string, SoundPackRecord>>({})
  const [settings, setSettings] = useState<Settings | undefined>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState('')
  const [progress, setProgress] = useState<Record<string, number>>({})
  const volumes = { ...defaultVolumes, ...settings?.volumes, quacks: settings?.volumes?.quacks ?? settings?.volumes?.duck ?? defaultVolumes.quacks }
  const muted = !!settings?.muted

  const refresh = async () => {
    const saved = await db.soundPacks.toArray()
    setRecords(Object.fromEntries(saved.map(item => [item.id, item])))
    setSettings(await db.settings.get('main'))
  }

  useEffect(() => {
    readSoundManifest().then(setPacks).catch(reason => setError(reason instanceof Error ? reason.message : 'Could not load sound packs.'))
    refresh().catch(reason => setError(reason instanceof Error ? reason.message : 'Could not read sound pack data.'))
  }, [])

  const saveSettings = async (updates: Partial<Settings>) => {
    const next: Settings = { ...(settings ?? { id: 'main', theme: 'dark' as const, sound: true, batterySaver: false, reducedMotion: false, volumes: defaultVolumes }), ...updates }
    await db.settings.put(next)
    setSettings(next)
    if (updates.batterySaver !== undefined) onBatterySaverChange(next.batterySaver)
  }

  const install = async (pack: SoundPackManifest) => {
    setBusy(pack.id); setError(''); setNotice('')
    try {
      await unlockAudio()
      await installSoundPack(pack, (done, total) => setProgress(value => ({ ...value, [pack.id]: Math.round(done / total * 100) })))
      await refresh()
      setNotice(`${pack.name} is installed and ready offline.`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Pack download failed. Check your connection and try again.')
    } finally { setBusy(''); setProgress(value => ({ ...value, [pack.id]: 0 })) }
  }

  const verify = async (pack: SoundPackManifest) => {
    setBusy(pack.id); setError(''); setNotice('')
    try {
      const result = await verifySoundPack(pack)
      if (result.valid) {
        const unlocked = await recordGameAction('sound_pack_verified', pack.id, `Verified ${pack.name} offline.`)
        if (unlocked.length) {
          await playSoundAction('achievement', { sound: settings?.sound ?? true, muted: !!settings?.muted, volumes: settings?.volumes, activeSoundPackId: settings?.activeSoundPackId, batterySaver: settings?.batterySaver })
        }
        setNotice(`${pack.name} passed offline verification.`)
      }
      else setError(`Some clips are missing: ${result.missing.join(', ')}. Re-download this pack to repair it.`)
      await refresh()
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not verify this pack.') }
    finally { setBusy('') }
  }

  const remove = async (pack: SoundPackManifest) => {
    setBusy(pack.id); setError('')
    try {
      await deleteSoundPack(pack)
      await refresh()
      setNotice(`${pack.name} removed from this device.`)
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not remove this pack.') }
    finally { setBusy('') }
  }

  const activate = async (pack: SoundPackManifest) => {
    const record = records[pack.id]
    if (!record?.installed) return
    await db.transaction('rw', db.soundPacks, async () => {
      await db.soundPacks.toCollection().modify({ active: false })
      await db.soundPacks.update(pack.id, { active: true })
    })
    await saveSettings({ activeSoundPackId: pack.id })
    await refresh()
  }

  const playSample = async (pack: SoundPackManifest) => {
    const first = pack.files[0]
    if (!first) return
    try {
      await playPackedSound(first, { muted, volume: volumes[first.category] })
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not play the sample.') }
  }

  return <div className="sound-page">
    <header className="sound-hero"><div className="sound-hero-icon"><Music2 size={26}/></div><div><small>OFFLINE AUDIO</small><h2>Sound packs</h2><p>Download once, play locally. No streaming, accounts, or network needed after install.</p></div><button className={`sound-mute ${muted ? 'is-muted' : ''}`} onClick={() => void saveSettings({ muted: !muted })}>{muted ? <VolumeX size={17}/> : <Volume2 size={17}/>}<span>{muted ? 'Muted' : 'Sound on'}</span></button></header>
    {(error || notice) && <div role="status" className={`sound-message ${error ? 'error' : 'success'}`}>{error || notice}</div>}
    <section className="sound-pack-list"><div className="sound-section-head"><div><small>ON THIS DEVICE</small><h2>Available packs</h2></div><span className="sound-cache"><HardDrive size={15}/> Cache Storage</span></div>
      {packs.map(pack => {
        const record = records[pack.id]
        const installed = !!record?.installed
        const updateAvailable = installed && record.version < pack.version
        const percent = progress[pack.id] ?? 0
        return <article className="sound-pack-card" key={pack.id}>
          <div className={`sound-pack-icon pack-${pack.id}`}><Music2 size={20}/></div>
          <div className="sound-pack-info">                    <div className="sound-pack-title"><h3>{pack.name}</h3>{pack.id === 'duck-essentials' && <span>FREE STARTER</span>}{pack.id === 'retro-rpg' && <span>PACK 2</span>}{pack.id === 'cozy-desk' && <span>PACK 3</span>}{pack.optional && <span>OPTIONAL</span>}{record?.active && <span className="active-tag">ACTIVE</span>}{updateAvailable && <span className="update-tag">UPDATE AVAILABLE</span>}</div>
            <p>{pack.files.length} clips · {formatSize(record?.sizeBytes || pack.files.reduce((sum, file) => sum + file.sizeBytes, 0))} · v{pack.version}</p>
            <div className="sound-file-list">{pack.files.map(file => <span key={file.id}>{file.label}</span>)}</div>
            {busy === pack.id && percent > 0 && <div className="sound-progress"><i style={{ width: `${percent}%` }}/></div>}
            <div className="sound-pack-actions">
              {!installed || updateAvailable ? <button className="primary" disabled={busy === pack.id} onClick={() => void install(pack)}><Download size={15}/>{busy === pack.id ? `Downloading ${percent || ''}%` : updateAvailable ? 'Update pack' : 'Download pack'}</button> :
                <><button className="secondary" disabled={busy === pack.id} onClick={() => void verify(pack)}><ShieldCheck size={15}/>Verify offline</button><button className="secondary" onClick={() => void activate(pack)}><Check size={15}/>{record.active ? 'Active' : 'Use pack'}</button><button className="icon-button" aria-label={`Delete ${pack.name}`} onClick={() => void remove(pack)}><Trash2 size={16}/></button></>}
              <button className="icon-button" aria-label={`Play ${pack.name} sample`} disabled={!installed} onClick={() => void playSample(pack)}><Play size={15}/></button>
            </div>
          </div>
        </article>
      })}
    </section>
    <section className="sound-controls"><div className="sound-section-head"><div><small>LISTENING PREFERENCES</small><h2>Volume controls</h2></div></div>
      {categories.map(category => <label className="volume-row" key={category.id}><span>{category.label}</span><input type="range" min="0" max="1" step=".05" value={volumes[category.id]} onChange={event => void saveSettings({ volumes: { ...volumes, [category.id]: Number(event.target.value) } })}/><b>{Math.round(volumes[category.id] * 100)}%</b></label>)}
      <div className="brownout-row"><div><b>Brownout / Silent mode</b><small>Mute sound and pause decorative animation to save power.</small></div><button className={`toggle ${settings?.batterySaver && muted ? 'on' : ''}`} aria-pressed={settings?.batterySaver && muted} onClick={() => { const enable = !(settings?.batterySaver && muted); void saveSettings({ muted: enable, batterySaver: enable }) }}><i/></button></div>
      <p className="sound-note"><RotateCw size={14}/> If browser storage is cleared, verify the packs again and re-download missing clips.</p>
    </section>
  </div>
}
