import { Engine, Instance } from 'cooljs'
import { touchEventHandler } from './utils'
import { background } from './background'
import { lineAction, linePainter } from './line'
import { cloudAction, cloudPainter } from './cloud'
import { hookAction, hookPainter } from './hook'
import { tutorialAction, tutorialPainter } from './tutorial'
import * as constant from './constant'
import { startAnimate, endAnimate } from './animateFuncs'
import * as sound from './sound'

window.TowerGame = (option = {}) => {
  const {
    width,
    height,
    canvasId
  } = option
  const game = new Engine({
    canvasId,
    highResolution: false,
    width,
    height,
    // Audio is synthesised in ./sound, so the engine loads no audio files.
    soundOn: false
  })
  const pathGenerator = (path) => `./assets/${path}`

  game.addImg('background', pathGenerator('background.png'))
  game.addImg('hook', pathGenerator('hook.png'))
  game.addImg('blockRope', pathGenerator('block-rope.png'))
  game.addImg('block', pathGenerator('block.png'))
  game.addImg('block-perfect', pathGenerator('block-perfect.png'))
  for (let i = 1; i <= 8; i += 1) {
    game.addImg(`c${i}`, pathGenerator(`c${i}.png`))
  }
  game.addLayer(constant.flightLayer)
  for (let i = 1; i <= 7; i += 1) {
    game.addImg(`f${i}`, pathGenerator(`f${i}.png`))
  }
  game.swapLayer(0, 1)
  game.addImg('tutorial', pathGenerator('tutorial.png'))
  game.addImg('tutorial-arrow', pathGenerator('tutorial-arrow.png'))
  game.addImg('heart', pathGenerator('heart.png'))
  game.addImg('score', pathGenerator('score.png'))

  game.playAudio = (name, loop) => {
    if (name === 'bgm' || loop) {
      sound.startMusic()
      return
    }
    sound.playEffect(name)
  }
  game.pauseAudio = (name) => {
    if (name === 'bgm') sound.stopMusic()
  }

  // Puts every variable and instance back to the state of a fresh page load.
  const setupWorld = () => {
    game.customVariable = {}
    game.timeMovement = {}
    game.timeMovementStartArr = []
    game.timeMovementFinishArr = []
    game.layerArr.forEach((layer) => {
      game.instancesObj[layer] = []
    })
    game.setVariable(constant.blockWidth, game.width * 0.25)
    game.setVariable(constant.blockHeight, game.getVariable(constant.blockWidth) * 0.71)
    game.setVariable(constant.cloudSize, game.width * 0.3)
    game.setVariable(constant.ropeHeight, game.height * 0.4)
    game.setVariable(constant.blockCount, 0)
    game.setVariable(constant.successCount, 0)
    game.setVariable(constant.failedCount, 0)
    game.setVariable(constant.gameScore, 0)
    game.setVariable(constant.hardMode, false)
    game.setVariable(constant.gameUserOption, option)
    for (let i = 1; i <= 4; i += 1) {
      const cloud = new Instance({
        name: `cloud_${i}`,
        action: cloudAction,
        painter: cloudPainter
      })
      cloud.index = i
      cloud.count = 5 - i
      game.addInstance(cloud)
    }
    const line = new Instance({
      name: 'line',
      action: lineAction,
      painter: linePainter
    })
    game.addInstance(line)
    const hook = new Instance({
      name: 'hook',
      action: hookAction,
      painter: hookPainter
    })
    game.addInstance(hook)
  }
  setupWorld()

  // cooljs keeps looping while paused by passing an already-adjusted timestamp back into animate, so the first
  // frame after resume gets a time far in the past (negative fps, blocks thrown upwards). Idle on plain rAF
  // instead, and only hand real timestamps to the engine.
  const engineAnimate = Object.getPrototypeOf(game).animate
  game.animate = function animate(time) {
    if (this.paused) {
      window.requestAnimationFrame(t => this.animate(t))
      return
    }
    engineAnimate.call(this, time)
  }

  game.startAnimate = startAnimate
  game.endAnimate = endAnimate
  game.paintUnderInstance = background

  game.drop = () => {
    if (game.paused) return
    touchEventHandler(game)
  }

  game.playBgm = () => {
    game.playAudio('bgm', true)
  }

  game.pauseBgm = () => {
    game.pauseAudio('bgm')
  }

  game.isPlaying = () => !!game.getVariable(constant.gameStartNow)

  game.setPaused = (value) => {
    if (!!value === game.paused) return
    game.togglePaused()
    if (game.paused) game.pauseBgm()
    else if (game.isPlaying()) game.playBgm()
  }

  game.start = () => {
    const tutorial = new Instance({
      name: 'tutorial',
      action: tutorialAction,
      painter: tutorialPainter
    })
    game.addInstance(tutorial)
    const tutorialArrow = new Instance({
      name: 'tutorial-arrow',
      action: tutorialAction,
      painter: tutorialPainter
    })
    game.addInstance(tutorialArrow)
    game.setTimeMovement(constant.bgInitMovement, 500)
    game.setTimeMovement(constant.tutorialMovement, 500)
    game.setVariable(constant.gameStartNow, true)
    sound.resetMusic()
    game.playBgm()
  }

  game.restart = () => {
    game.setPaused(false)
    game.pauseBgm()
    setupWorld()
    game.start()
  }

  game.sound = sound

  return game
}
