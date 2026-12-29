export type GameSoundAction = 'tap' | 'jump' | 'angry' | 'celebrate' | 'cardSnap' | 'catch'

let audioContext: AudioContext | undefined
let musicTimer: number | undefined
let musicIndex = 0
const musicNodes = new Set<OscillatorNode>()
const melody = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23]

function getContext(): AudioContext | undefined {
  if (typeof window === 'undefined' || !window.AudioContext) return undefined
  audioContext ??= new window.AudioContext()
  return audioContext
}

export function playGameSound(action: GameSoundAction, options: { muted?: boolean; reducedMotion?: boolean } = {}): boolean {
  if (options.muted) return false
  const context = getContext()
  if (!context) return false
  if (context.state === 'suspended') void context.resume()
  const config: Record<GameSoundAction, { frequency: number; duration: number; type: OscillatorType; gain: number; endFrequency?: number }> = {
    tap: { frequency: 480, duration: .055, type: 'square', gain: .035 },
    jump: { frequency: 250, endFrequency: 590, duration: .19, type: 'triangle', gain: .06 },
    angry: { frequency: 190, endFrequency: 95, duration: .2, type: 'sawtooth', gain: .035 },
    celebrate: { frequency: 440, endFrequency: 880, duration: .28, type: 'triangle', gain: .055 },
    cardSnap: { frequency: 690, endFrequency: 330, duration: .09, type: 'square', gain: .04 },
    catch: { frequency: 370, endFrequency: 740, duration: .16, type: 'sine', gain: .055 },
  }
  const sound = config[action]
  const oscillator = context.createOscillator()
  const gain = context.createGain()
  oscillator.type = sound.type
  oscillator.frequency.setValueAtTime(sound.frequency, context.currentTime)
  if (sound.endFrequency) oscillator.frequency.exponentialRampToValueAtTime(sound.endFrequency, context.currentTime + sound.duration)
  gain.gain.setValueAtTime(sound.gain, context.currentTime)
  gain.gain.exponentialRampToValueAtTime(.001, context.currentTime + sound.duration)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start()
  oscillator.stop(context.currentTime + sound.duration)
  if (!options.reducedMotion && action === 'celebrate') {
    window.setTimeout(() => playGameSound('catch', options), 85)
  }
  return true
}

export function setBackgroundMusic(enabled: boolean, muted = false): boolean {
  const stop = () => {
    if (musicTimer !== undefined) window.clearInterval(musicTimer)
    musicTimer = undefined
    for (const node of musicNodes) {
      try { node.stop() } catch { /* Oscillators may already have stopped. */ }
    }
    musicNodes.clear()
  }
  stop()
  if (!enabled || muted) return true
  const context = getContext()
  if (!context) return false
  if (context.state === 'suspended') void context.resume()
  const playNote = () => {
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    const now = context.currentTime
    oscillator.type = 'sine'
    oscillator.frequency.value = melody[musicIndex++ % melody.length]
    gain.gain.setValueAtTime(.0001, now)
    gain.gain.exponentialRampToValueAtTime(.018, now + .06)
    gain.gain.exponentialRampToValueAtTime(.0001, now + .42)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(now)
    oscillator.stop(now + .44)
    musicNodes.add(oscillator)
    oscillator.onended = () => musicNodes.delete(oscillator)
  }
  playNote()
  musicTimer = window.setInterval(playNote, 480)
  return true
}
