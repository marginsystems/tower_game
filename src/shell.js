// Page shell for the Open Web Arcade edition: sizing, screens, input, pause, mute, restart and score reporting.
import './index'
import * as sound from './sound'

const $ = id => document.getElementById(id)
const stage = $('stage')
const canvas = $('canvas')
const screens = {
  loading: $('loading'),
  landing: $('landing'),
  pause: $('pause'),
  over: $('over')
}
const btnPause = $('btn-pause')
const btnMute = $('btn-mute')

const show = (el, visible) => el.classList.toggle('is-hidden', !visible)

// Desktop/landscape fills the entire widescreen viewport seamlessly while keeping the
// gameplay column locked to 2:3 physics proportions. Portrait/mobile stays identical to original.
const viewW = () => window.innerWidth || document.documentElement.clientWidth || 480
const viewH = () => window.innerHeight || document.documentElement.clientHeight || 720
const dpr = Math.min(window.devicePixelRatio || 1, 2)
const initW = viewW()
const initH = viewH()
const initWide = initW > initH * 1.05
const portraitAspect = Math.min(Math.max(initH / initW, 1.5), 2.17)

let GAME_HEIGHT
let GAME_WIDTH
let PLAY_WIDTH

if (initWide) {
  const wideRatio = Math.min(Math.max(initW / initH, 1.05), 2.6)
  GAME_HEIGHT = Math.round(Math.min(Math.max(initH * dpr, 1080), 1500))
  PLAY_WIDTH = Math.round(GAME_HEIGHT / 1.5)
  GAME_WIDTH = Math.round(GAME_HEIGHT * wideRatio)
} else {
  const screenStageWidth = Math.min(window.screen.width || 800, (window.screen.height || 1200) / portraitAspect)
  GAME_WIDTH = Math.round(Math.min(Math.max(screenStageWidth * dpr, 800), 1600))
  GAME_HEIGHT = Math.round(GAME_WIDTH * portraitAspect)
  PLAY_WIDTH = GAME_WIDTH
}

let game = null

const fit = () => {
  const vw = viewW()
  const vh = viewH()
  const wide = vw > vh * 1.05
  stage.classList.toggle('is-wide', wide)
  if (wide) {
    const playCssW = vh / 1.5
    stage.style.width = `${vw}px`
    stage.style.height = `${vh}px`
    stage.style.fontSize = `${playCssW * 0.26}px`
    if (game && typeof game.resizeWidth === 'function') {
      const ratio = Math.min(Math.max(vw / vh, 1.05), 2.6)
      const targetPlayW = Math.round(game.height / 1.5)
      game.resizeWidth(Math.round(game.height * ratio), targetPlayW)
    }
  } else {
    const asp = initWide ? 1.5 : portraitAspect
    const h = Math.min(vh, vw * asp)
    const w = h / asp
    stage.style.width = `${w}px`
    stage.style.height = `${h}px`
    stage.style.fontSize = `${w * 0.26}px`
    if (game && typeof game.resizeWidth === 'function') {
      const targetPlayW = Math.round(game.height / asp)
      game.resizeWidth(targetPlayW, targetPlayW)
    }
  }
}
fit()
window.addEventListener('resize', fit)

let state = 'loading' // loading | landing | starting | playing | over
let score = 0
let floors = 0
let reported = false
let overShownAt = 0

const BEST_KEY = 'tower_game_best'
const readBest = () => {
  try {
    const n = parseInt(window.localStorage.getItem(BEST_KEY) || '0', 10)
    return Number.isFinite(n) && n > 0 ? n : 0
  } catch (e) {
    return 0
  }
}
const writeBest = (val) => {
  try {
    window.localStorage.setItem(BEST_KEY, String(val))
  } catch (e) {
    // storage unavailable
  }
}

const report = () => {
  if (reported) return
  reported = true
  if (score > 0) {
    try {
      window.OWA?.score?.(score, { unit: 'pts' })
    } catch (e) {
      // the arcade bridge is optional outside Open Web Arcade
    }
  }
}

const showGameOver = () => {
  state = 'over'
  report()
  show(btnPause, false)
  $('over-score').textContent = String(score)
  $('over-floors').textContent = `${floors} ${floors === 1 ? 'floor' : 'floors'}`
  const bestEl = $('over-best')
  if (bestEl) {
    const prevBest = readBest()
    if (score > 0 && score > prevBest) {
      writeBest(score)
      bestEl.textContent = prevBest > 0 ? `★ New Best! (prev ${prevBest})` : '★ New Best!'
      bestEl.classList.add('is-new')
      bestEl.classList.remove('is-hidden')
    } else if (prevBest > 0) {
      bestEl.textContent = `Best: ${prevBest}`
      bestEl.classList.remove('is-new')
      bestEl.classList.remove('is-hidden')
    } else {
      bestEl.classList.add('is-hidden')
    }
  }
  window.setTimeout(() => {
    if (state !== 'over') return
    overShownAt = performance.now()
    show(screens.over, true)
  }, 700)
}

const option = {
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  playWidth: PLAY_WIDTH,
  canvasId: 'canvas',
  setGameScore: (s) => {
    score = s
  },
  setGameSuccess: (s) => {
    floors = s
  },
  setGameFailed: (f) => {
    if (f >= 3 && state === 'playing') showGameOver()
  }
}

const setPaused = (value) => {
  if (state !== 'playing' || !game) return
  game.setPaused(value)
  show(screens.pause, game.paused)
}

const resetRun = () => {
  score = 0
  floors = 0
  reported = false
}

const start = () => {
  if (state !== 'landing') return
  state = 'starting'
  sound.unlockAudio()
  resetRun()
  show(screens.landing, false)
  window.setTimeout(() => {
    game.start()
    state = 'playing'
    show(btnPause, true)
  }, 400)
}

const restart = () => {
  if (state === 'landing') {
    start()
    return
  }
  if (state !== 'playing' && state !== 'over') return
  sound.unlockAudio()
  resetRun()
  show(screens.over, false)
  show(screens.pause, false)
  game.restart()
  state = 'playing'
  show(btnPause, true)
}

const primaryAction = () => {
  if (state === 'landing') start()
  else if (state === 'playing') {
    if (game.paused) setPaused(false)
    else game.drop()
  } else if (state === 'over' && overShownAt && performance.now() - overShownAt > 600) {
    restart()
  }
}

const updateMuteButton = () => {
  btnMute.classList.toggle('is-muted', sound.isMuted())
  btnMute.setAttribute('aria-label', sound.isMuted() ? 'Unmute (M)' : 'Mute (M)')
}
const toggleMute = () => {
  sound.setMuted(!sound.isMuted())
  updateMuteButton()
}
updateMuteButton()

// Input: one pointer path for mouse, pen and touch (cooljs listens to touch or mouse, never both).
stage.addEventListener('pointerdown', (e) => {
  sound.unlockAudio()
  if (e.button !== 0) return
  if (e.target.closest('button')) return
  if (state === 'over') return // use Replay, so frantic tapping does not skip the result
  e.preventDefault()
  window.focus() // keep keyboard input working inside the arcade iframe
  primaryAction()
})

$('start').addEventListener('click', start)
$('replay').addEventListener('click', restart)
btnMute.addEventListener('click', toggleMute)
btnPause.addEventListener('click', () => setPaused(!game.paused))

const BLOCKED_KEYS = new Set([' ', 'Spacebar', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'])

document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if (BLOCKED_KEYS.has(e.key)) e.preventDefault()
  sound.unlockAudio()
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
  switch (key) {
    case ' ':
    case 'Spacebar':
    case 'Enter':
    case 'ArrowDown':
    case 's':
      if (!e.repeat) primaryAction()
      break
    case 'p':
    case 'Escape':
      if (state === 'playing') setPaused(!game.paused)
      break
    case 'm':
      toggleMute()
      break
    case 'r':
      if (!e.repeat) restart()
      break
    default:
      break
  }
})

document.addEventListener('visibilitychange', () => {
  if (document.hidden) setPaused(true)
})

const updateLoading = ({ success, total, failed }) => {
  if (failed > 0) {
    $('loading-text').textContent = 'Could not load the game files. Reload to try again.'
    return
  }
  const percent = Math.min(Math.floor((success / Math.max(total, 1)) * 100), 99)
  screens.loading.querySelector('.loading-percent').textContent = `${percent}%`
  screens.loading.querySelector('.loading-fill').style.width = `${percent}%`
}

const boot = () => {
  game = window.TowerGame(option)
  game.load(() => {
    game.init()
    screens.loading.querySelector('.loading-percent').textContent = '100%'
    screens.loading.querySelector('.loading-fill').style.width = '100%'
    window.setTimeout(() => {
      show(screens.loading, false)
      show(screens.landing, true)
      state = 'landing'
    }, 400)
  }, updateLoading)
}

// Canvas text needs the self-hosted font before the first frame draws the score.
const fontReady = document.fonts && document.fonts.load
  ? document.fonts.load('700 40px Fredoka').catch(() => {})
  : Promise.resolve()
Promise.race([fontReady, new Promise(r => window.setTimeout(r, 3000))]).then(boot)

canvas.addEventListener('contextmenu', e => e.preventDefault())
