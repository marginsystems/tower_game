// Procedural Web Audio sound for the Open Web Arcade edition.
// Every effect and the music loop are synthesised here, so the game ships no audio files.

const MUTE_KEY = 'tower_game_muted'

const readMuted = () => {
  try {
    return window.localStorage.getItem(MUTE_KEY) === '1'
  } catch (e) {
    return false
  }
}

const writeMuted = (value) => {
  try {
    window.localStorage.setItem(MUTE_KEY, value ? '1' : '0')
  } catch (e) {
    // storage unavailable: mute still works for this session
  }
}

let ctx = null
let master = null
let musicBus = null
let sfxBus = null
let noiseBuffer = null
let muted = readMuted()

const ensureContext = () => {
  if (ctx) return ctx
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return null
  ctx = new AC()
  master = ctx.createGain()
  master.gain.value = muted ? 0 : 0.8
  master.connect(ctx.destination)
  musicBus = ctx.createGain()
  musicBus.gain.value = 0.22
  musicBus.connect(master)
  sfxBus = ctx.createGain()
  sfxBus.gain.value = 0.9
  sfxBus.connect(master)
  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = noiseBuffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2) - 1
  return ctx
}

// Called from a user gesture: creates or resumes the context (browsers block audio before one).
export const unlockAudio = () => {
  const c = ensureContext()
  if (c && c.state === 'suspended') c.resume().catch(() => {})
}

export const isMuted = () => muted

export const setMuted = (value) => {
  muted = !!value
  writeMuted(muted)
  if (master && ctx) {
    master.gain.cancelScheduledValues(ctx.currentTime)
    master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.03)
  }
}

const tone = (freq, start, duration, {
  type = 'triangle', gain = 0.3, endFreq = null, bus = sfxBus, attack = 0.005
} = {}) => {
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, start)
  if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + duration)
  g.gain.setValueAtTime(0.0001, start)
  g.gain.exponentialRampToValueAtTime(gain, start + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  osc.connect(g)
  g.connect(bus)
  osc.start(start)
  osc.stop(start + duration + 0.05)
}

const noise = (start, duration, { gain = 0.3, freq = 800, q = 1, type = 'lowpass' } = {}) => {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer
  const filter = ctx.createBiquadFilter()
  filter.type = type
  filter.frequency.value = freq
  filter.Q.value = q
  const g = ctx.createGain()
  g.gain.setValueAtTime(gain, start)
  g.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  src.connect(filter)
  filter.connect(g)
  g.connect(sfxBus)
  src.start(start)
  src.stop(start + duration + 0.05)
}

const effects = {
  drop: (t) => {
    tone(150, t, 0.22, { type: 'sine', gain: 0.7, endFreq: 55 })
    noise(t, 0.12, { gain: 0.35, freq: 500 })
  },
  'drop-perfect': (t) => {
    effects.drop(t)
    tone(1046.5, t + 0.03, 0.25, { type: 'triangle', gain: 0.22 })
    tone(1568, t + 0.09, 0.35, { type: 'triangle', gain: 0.2 })
    tone(2093, t + 0.15, 0.45, { type: 'sine', gain: 0.14 })
  },
  rotate: (t) => {
    tone(420, t, 0.45, { type: 'sawtooth', gain: 0.08, endFreq: 110 })
    noise(t, 0.4, { gain: 0.18, freq: 1200, q: 4, type: 'bandpass' })
  },
  'game-over': (t) => {
    const notes = [392, 370, 349.2, 329.6]
    notes.forEach((f, i) => {
      const len = i === notes.length - 1 ? 0.9 : 0.3
      tone(f, t + (i * 0.32), len, { type: 'square', gain: 0.1 })
      tone(f / 2, t + (i * 0.32), len, { type: 'triangle', gain: 0.2 })
    })
  }
}

export const playEffect = (name) => {
  if (!ctx || ctx.state !== 'running') return
  const fx = effects[name]
  if (fx) fx(ctx.currentTime + 0.01)
}

// A short cheerful loop (I - V - vi - IV in C major): bass, arpeggio and a soft lead.
const BPM = 112
const STEP = 60 / BPM / 2 // eighth notes
const CHORDS = [
  [48, [60, 64, 67, 72]],
  [43, [59, 62, 67, 71]],
  [45, [60, 64, 69, 72]],
  [41, [60, 65, 69, 72]]
]
const LEAD = [
  76, null, 79, null, 76, 74, 72, null,
  74, null, 79, null, 74, 72, 71, null,
  72, null, 76, null, 81, 79, 76, null,
  77, null, 76, null, 74, null, null, null
]
const midi = n => 440 * (2 ** ((n - 69) / 12))

let musicOn = false
let musicTimer = null
let nextStepTime = 0
let step = 0

const scheduleStep = (s, t) => {
  const bar = Math.floor(s / 8) % CHORDS.length
  const inBar = s % 8
  const [bass, arp] = CHORDS[bar]
  if (inBar === 0 || inBar === 4) {
    tone(midi(bass), t, STEP * 3, { type: 'triangle', gain: 0.5, bus: musicBus })
  }
  if (inBar === 2 || inBar === 6) {
    noise(t, 0.05, { gain: 0.05, freq: 7000, type: 'highpass' })
  }
  tone(midi(arp[inBar % 4]), t, STEP * 0.9, { type: 'square', gain: 0.07, bus: musicBus })
  const lead = LEAD[s % LEAD.length]
  if (lead) tone(midi(lead), t, STEP * 1.8, { type: 'triangle', gain: 0.22, bus: musicBus, attack: 0.02 })
}

const musicTick = () => {
  if (!musicOn || !ctx) return
  while (nextStepTime < ctx.currentTime + 0.25) {
    scheduleStep(step, nextStepTime)
    step += 1
    nextStepTime += STEP
  }
}

export const startMusic = () => {
  if (!ctx || musicOn) return
  musicOn = true
  nextStepTime = ctx.currentTime + 0.05
  musicTimer = window.setInterval(musicTick, 60)
  musicTick()
}

export const stopMusic = () => {
  musicOn = false
  if (musicTimer) window.clearInterval(musicTimer)
  musicTimer = null
}

export const resetMusic = () => {
  step = 0
}
