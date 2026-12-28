import { db, type Settings, type SoundPackRecord } from '../db'
import { sfxMap, type SoundAction } from '../audio/sfxMap'
import { z } from 'zod'

export const SOUND_CACHE = 'sfx-pack-v1'
export type SoundCategory = 'ui' | 'quacks' | 'alerts' | 'ambient'

export interface SoundFile {
  id: string
  label: string
  category: SoundCategory
  src: string
  sizeBytes: number
}

export interface SoundPackManifest {
  id: string
  version: number
  name: string
  optional?: boolean
  files: SoundFile[]
}

const manifestSchema = z.array(z.object({
  id: z.string().min(1),
  version: z.number().int().positive(),
  name: z.string().min(1),
  optional: z.boolean().optional(),
  files: z.array(z.object({
    id: z.string().min(1),
    label: z.string().min(1),
    category: z.enum(['ui', 'quacks', 'alerts', 'ambient']),
    src: z.string().startsWith('/'),
    sizeBytes: z.number().int().nonnegative(),
  })).min(1),
}))

export async function readSoundManifest(): Promise<SoundPackManifest[]> {
  const response = await fetch('/sound-packs/manifest.json')
  if (!response.ok) throw new Error(`Could not load sound pack manifest (${response.status}).`)
  const data: unknown = await response.json()
  const parsed = manifestSchema.safeParse(data)
  if (!parsed.success) throw new Error(`Sound pack manifest is invalid: ${parsed.error.issues[0]?.message ?? 'unknown format error'}`)
  return parsed.data
}

export async function installSoundPack(manifest: SoundPackManifest, onProgress?: (done: number, total: number) => void): Promise<SoundPackRecord> {
  if (!('caches' in globalThis)) throw new Error('Offline audio packs are not supported in this browser.')
  const cache = await caches.open(SOUND_CACHE)
  const stagingName = `${SOUND_CACHE}-staging-${manifest.id}-v${manifest.version}`
  const staging = await caches.open(stagingName)
  let totalBytes = 0
  try {
    for (let i = 0; i < manifest.files.length; i++) {
      const file = manifest.files[i]
      const response = await fetch(file.src)
      if (!response.ok) throw new Error(`Could not download ${file.label} (${response.status}).`)
      const body = await response.clone().arrayBuffer()
      if (file.sizeBytes > 0 && body.byteLength !== file.sizeBytes) {
        throw new Error(`${file.label} did not match the manifest size. No pack was marked installed.`)
      }
      totalBytes += body.byteLength
      await staging.put(file.src, response)
      onProgress?.(i + 1, manifest.files.length)
    }
    for (const file of manifest.files) {
      const stagedResponse = await staging.match(file.src)
      if (!stagedResponse) throw new Error(`${file.label} disappeared before pack installation finished.`)
      await cache.put(file.src, stagedResponse)
    }
  } catch (error) {
    await caches.delete(stagingName)
    throw error
  }
  await caches.delete(stagingName)
  const record: SoundPackRecord = {
    id: manifest.id,
    version: manifest.version,
    sizeBytes: totalBytes,
    installed: true,
    installedAt: Date.now(),
    active: (await db.soundPacks.get(manifest.id))?.active ?? false,
  }
  await db.soundPacks.put(record)
  return record
}

export async function verifySoundPack(manifest: SoundPackManifest): Promise<{ valid: boolean; missing: string[] }> {
  const cache = await caches.open(SOUND_CACHE)
  const missing: string[] = []
  for (const file of manifest.files) {
    const response = await cache.match(file.src)
    if (!response) {
      missing.push(file.label)
      continue
    }
    if (file.sizeBytes > 0 && (await response.clone().arrayBuffer()).byteLength !== file.sizeBytes) missing.push(file.label)
  }
  const valid = missing.length === 0
  const record = await db.soundPacks.get(manifest.id)
  if (record?.installed !== valid) await db.soundPacks.update(manifest.id, { installed: valid, active: valid && !!record?.active })
  return { valid, missing }
}

export async function deleteSoundPack(manifest: SoundPackManifest): Promise<void> {
  const cache = await caches.open(SOUND_CACHE)
  await removePackFiles(manifest, cache)
  await db.soundPacks.put({
    id: manifest.id,
    version: manifest.version,
    sizeBytes: 0,
    installed: false,
    active: false,
  })
}

async function removePackFiles(manifest: SoundPackManifest, existingCache?: Cache): Promise<void> {
  const cache = existingCache ?? await caches.open(SOUND_CACHE)
  await Promise.all(manifest.files.map(file => cache.delete(file.src)))
}

let audioContext: AudioContext | undefined
const decoded = new Map<string, AudioBuffer>()

export async function unlockAudio(): Promise<void> {
  const AudioContextConstructor = window.AudioContext
  if (!AudioContextConstructor) throw new Error('Web Audio is not available in this browser.')
  audioContext ??= new AudioContextConstructor()
  if (audioContext.state === 'suspended') await audioContext.resume()
}

export async function playPackedSound(file: SoundFile, options: { muted: boolean; volume: number }): Promise<void> {
  if (options.muted || options.volume <= 0) return
  await unlockAudio()
  if (!audioContext) return
  let buffer = decoded.get(file.src)
  if (!buffer) {
    const cache = await caches.open(SOUND_CACHE)
    const response = await cache.match(file.src) ?? await fetch(file.src)
    if (!response.ok) throw new Error(`“${file.label}” is not available offline. Install or verify its pack first.`)
    buffer = await audioContext.decodeAudioData(await response.arrayBuffer())
    decoded.set(file.src, buffer)
  }
  const source = audioContext.createBufferSource()
  const gain = audioContext.createGain()
  source.buffer = buffer
  if (file.category === 'quacks') source.playbackRate.value = .95 + Math.random() * .1
  gain.gain.value = Math.max(0, Math.min(1, options.volume))
  source.connect(gain)
  gain.connect(audioContext.destination)
  source.start()
}

export async function playSoundAction(action: SoundAction, options: { muted: boolean; sound: boolean; volumes?: Settings['volumes']; activeSoundPackId?: string; batterySaver?: boolean }): Promise<boolean> {
  if (options.muted || !options.sound || options.batterySaver) return false
  const packs = await readSoundManifest()
  const cue = sfxMap[action]
  const preferredId = options.activeSoundPackId ?? 'duck-essentials'
  const preferred = packs.find(pack => pack.id === preferredId)
  const fallback = packs.find(pack => pack.id === 'duck-essentials')
  const fileId = cue.files[preferredId as keyof typeof cue.files]
  const file = preferred?.files.find(item => item.id === fileId && item.category === cue.category)
    ?? fallback?.files.find(item => item.id === cue.files['duck-essentials'] && item.category === cue.category)
  if (!file) return false
  const volume = options.volumes?.[cue.category] ?? (cue.category === 'quacks' ? .8 : cue.category === 'ambient' ? .3 : .65)
  await playPackedSound(file, { muted: false, volume })
  return true
}
