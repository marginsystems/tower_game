import { Instance } from 'cooljs'
import { blockAction, blockPainter } from './block'
import {
  checkMoveDown,
  getMoveDownValue,
  drawYellowString,
  getAngleBase
} from './utils'
import { addFlight } from './flight'
import * as constant from './constant'

export const endAnimate = (engine) => {
  const gameStartNow = engine.getVariable(constant.gameStartNow)
  if (!gameStartNow) return
  const successCount = engine.getVariable(constant.successCount, 0)
  const failedCount = engine.getVariable(constant.failedCount)
  const gameScore = engine.getVariable(constant.gameScore, 0)
  const perfectCount = engine.getVariable(constant.perfectCount, 0)
  const u = engine.getVariable(constant.playWidth, engine.width)
  const playL = engine.getVariable(constant.playLeft, 0)

  // Keep original portrait HUD positions unchanged; on desktop widescreen frame
  // comfortably around the central play column (well clear of top-left arcade badge).
  const isWide = playL >= 1
  const hudPad = isWide ? Math.min(playL * 0.52, u * 0.38) : 0
  const baseLeft = isWide ? Math.max(u * 0.14, playL - hudPad) : 0
  const baseRight = isWide ? Math.min(engine.width - u * 0.06, playL + u + hudPad) : u

  const threeFiguresOffset = Number(successCount) > 99 ? u * 0.1 : 0

  drawYellowString(engine, {
    string: 'floor',
    size: u * 0.06,
    x: baseLeft + (u * 0.24) + threeFiguresOffset,
    y: u * 0.12,
    textAlign: 'left'
  })
  drawYellowString(engine, {
    string: successCount,
    size: u * 0.17,
    x: baseLeft + (u * 0.22) + threeFiguresOffset,
    y: u * 0.2,
    textAlign: 'right'
  })

  if (perfectCount >= 2) {
    drawYellowString(engine, {
      string: `STREAK ×${perfectCount}`,
      size: u * 0.048,
      x: baseLeft + (u * 0.12),
      y: u * 0.275,
      textAlign: 'left'
    })
  }

  const score = engine.getImg('score')
  const scoreWidth = score.width
  const scoreHeight = score.height
  const zoomedWidth = u * 0.35
  const zoomedHeight = (scoreHeight * zoomedWidth) / scoreWidth
  const scoreX = baseRight - (u * 0.39)
  engine.ctx.drawImage(
    score,
    scoreX,
    u * 0.038,
    zoomedWidth,
    zoomedHeight
  )
  drawYellowString(engine, {
    string: gameScore,
    size: u * 0.06,
    x: scoreX + (u * 0.29),
    y: u * 0.11,
    textAlign: 'right',
    // keep long scores clear of the SCORE label art
    maxWidth: u * 0.11
  })
  const { ctx } = engine
  const heart = engine.getImg('heart')
  const heartWidth = heart.width
  const heartHeight = heart.height
  const zoomedHeartWidth = u * 0.08
  const zoomedHeartHeight = (heartHeight * zoomedHeartWidth) / heartWidth
  for (let i = 1; i <= 3; i += 1) {
    ctx.save()
    if (i <= failedCount) {
      ctx.globalAlpha = 0.2
    }
    ctx.drawImage(
      heart,
      scoreX + (u * 0.05) + ((i - 1) * zoomedHeartWidth),
      u * 0.16,
      zoomedHeartWidth,
      zoomedHeartHeight
    )
    ctx.restore()
  }
}

export const startAnimate = (engine) => {
  const gameStartNow = engine.getVariable(constant.gameStartNow)
  if (!gameStartNow) return
  const lastBlock = engine.getInstance(`block_${engine.getVariable(constant.blockCount)}`)
  if (!lastBlock || [constant.land, constant.out].indexOf(lastBlock.status) > -1) {
    if (checkMoveDown(engine) && getMoveDownValue(engine)) return
    if (engine.checkTimeMovement(constant.hookUpMovement)) return
    const angleBase = getAngleBase(engine)
    const initialAngle = (Math.PI
        * engine.utils.random(angleBase, angleBase + 5)
        * engine.utils.randomPositiveNegative()
    ) / 180
    engine.setVariable(constant.blockCount, engine.getVariable(constant.blockCount) + 1)
    engine.setVariable(constant.initialAngle, initialAngle)
    engine.setTimeMovement(constant.hookDownMovement, 500)
    const block = new Instance({
      name: `block_${engine.getVariable(constant.blockCount)}`,
      action: blockAction,
      painter: blockPainter
    })
    engine.addInstance(block)
  }
  const successCount = Number(engine.getVariable(constant.successCount, 0))
  switch (successCount) {
    case 2:
      addFlight(engine, 1, 'leftToRight')
      break
    case 6:
      addFlight(engine, 2, 'rightToLeft')
      break
    case 8:
      addFlight(engine, 3, 'leftToRight')
      break
    case 14:
      addFlight(engine, 4, 'bottomToTop')
      break
    case 18:
      addFlight(engine, 5, 'bottomToTop')
      break
    case 22:
      addFlight(engine, 6, 'bottomToTop')
      break
    case 25:
      addFlight(engine, 7, 'rightTopToLeft')
      break
    default:
      break
  }
}

