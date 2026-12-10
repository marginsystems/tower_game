import { checkMoveDown, getMoveDownValue } from './utils'
import * as constant from './constant'

// Deterministic starfield for high-altitude twilight / space skies
const STARS = Array.from({ length: 70 }, (_, i) => ({
  u: ((i * 73.137) % 100) / 100,
  v: ((i * 41.913) % 100) / 100,
  r: (i % 3 === 0 ? 1.9 : 1.15),
  phase: i * 1.7
}))

const drawSkylineWing = (ctx, x0, x1, yTop, h, side) => {
  const dir = side === 'left' ? -1 : 1
  const edgeX = side === 'left' ? x1 : x0
  const span = Math.abs(x1 - x0)
  if (span <= 0) return
  const baseY = yTop + h * 0.695

  // Layer 1: Far translucent skyline silhouettes matching background.png (#2bace5 @ 30.2%)
  ctx.save()
  ctx.fillStyle = 'rgba(43, 172, 229, 0.302)'
  ctx.beginPath()
  ctx.moveTo(edgeX, baseY)
  const startFrac = side === 'left' ? 0.1943 : 0.1067
  const farSteps = side === 'left'
    ? [
        [0.00, startFrac], [0.10, startFrac],
        [0.10, 0.255], [0.22, 0.255], [0.22, 0.165], [0.35, 0.165],
        [0.35, 0.295], [0.46, 0.295], [0.46, 0.215], [0.58, 0.215],
        [0.58, 0.145], [0.71, 0.145], [0.71, 0.265], [0.85, 0.265],
        [0.85, 0.205], [1.02, 0.205]
      ]
    : [
        [0.00, startFrac], [0.09, startFrac],
        [0.09, 0.235], [0.21, 0.235], [0.21, 0.175], [0.34, 0.175],
        [0.34, 0.285], [0.47, 0.285], [0.47, 0.155], [0.60, 0.155],
        [0.60, 0.245], [0.73, 0.245], [0.73, 0.190], [0.87, 0.190],
        [0.87, 0.270], [1.02, 0.270]
      ]
  const unit = Math.max(span, h * 0.65)
  for (let i = 0; i < farSteps.length; i += 1) {
    const px = edgeX + dir * farSteps[i][0] * unit
    const py = yTop + h * farSteps[i][1]
    ctx.lineTo(px, py)
  }
  ctx.lineTo(edgeX + dir * (span + 4), baseY)
  ctx.closePath()
  ctx.fill()

  // Layer 2: Midground flat-illustrated office towers (matching background.png palette)
  const midTowers = side === 'left'
    ? [
        { dist: 0.14, w: 0.19, top: 0.34, style: 'grid' },
        { dist: 0.40, w: 0.22, top: 0.29, style: 'stripes' },
        { dist: 0.69, w: 0.18, top: 0.38, style: 'grid' },
        { dist: 0.94, w: 0.22, top: 0.32, style: 'stripes' }
      ]
    : [
        { dist: 0.13, w: 0.21, top: 0.31, style: 'stripes' },
        { dist: 0.41, w: 0.18, top: 0.37, style: 'grid' },
        { dist: 0.67, w: 0.21, top: 0.28, style: 'stripes' },
        { dist: 0.94, w: 0.20, top: 0.35, style: 'grid' }
      ]

  midTowers.forEach((t) => {
    const tw = t.w * h * 0.72
    const bx = side === 'left'
      ? edgeX - (t.dist * h * 0.72) - tw
      : edgeX + (t.dist * h * 0.72)
    if (bx + tw < x0 - 4 || bx > x1 + 4) return
    const by = yTop + h * t.top
    const bh = baseY - by
    if (t.style === 'stripes') {
      ctx.fillStyle = 'rgba(130, 198, 224, 0.72)'
      ctx.fillRect(bx, by, tw, bh)
      ctx.fillStyle = 'rgba(218, 244, 255, 0.65)'
      const stripeH = Math.max(3, h * 0.011)
      const gap = stripeH * 2.05
      for (let sy = by + stripeH; sy < baseY - stripeH; sy += gap) {
        ctx.fillRect(bx + tw * 0.08, sy, tw * 0.84, stripeH)
      }
    } else {
      ctx.fillStyle = 'rgba(104, 152, 180, 0.68)'
      ctx.fillRect(bx, by, tw, bh)
      ctx.fillStyle = 'rgba(176, 217, 236, 0.58)'
      const cols = 4
      const padX = tw * 0.12
      const winW = (tw - padX * 2) / (cols * 1.45)
      const winH = Math.max(3, h * 0.009)
      const stepY = winH * 2.4
      const stepX = (tw - padX * 2 - winW) / Math.max(1, cols - 1)
      for (let sy = by + stepY * 0.7; sy < baseY - winH; sy += stepY) {
        for (let c = 0; c < cols; c += 1) {
          ctx.fillRect(bx + padX + c * stepX, sy, winW, winH)
        }
      }
    }
  })

  // Layer 3: Soft park foliage & distant flat-illustrated trees
  const bushTopY = yTop + h * (side === 'left' ? 0.648 : 0.665)
  const plazaY = yTop + h * 0.682
  const bushGrad = ctx.createLinearGradient(0, bushTopY - h * 0.03, 0, plazaY + 4)
  bushGrad.addColorStop(0, '#78b867')
  bushGrad.addColorStop(0.55, '#5da273')
  bushGrad.addColorStop(1, '#4a8d72')
  ctx.fillStyle = bushGrad
  ctx.beginPath()
  ctx.moveTo(edgeX, plazaY + 6)
  ctx.lineTo(edgeX, bushTopY)
  const bumps = Math.max(4, Math.ceil(span / (h * 0.13)))
  for (let b = 0; b < bumps; b += 1) {
    const t0 = b / bumps
    const t1 = (b + 1) / bumps
    const px0 = edgeX + dir * (t0 * (span + 16))
    const px1 = edgeX + dir * (t1 * (span + 16))
    const midX = (px0 + px1) * 0.5
    const peakY = yTop + h * (0.635 + ((b % 3) * 0.011))
    ctx.quadraticCurveTo(midX, peakY, px1, yTop + h * 0.668)
  }
  ctx.lineTo(edgeX + dir * (span + 16), plazaY + 6)
  ctx.closePath()
  ctx.fill()

  // Subtle distant park trees spaced across the wings
  const treeOffsets = side === 'left' ? [0.30, 0.68] : [0.28, 0.65]
  treeOffsets.forEach((f, idx) => {
    const tx = edgeX + dir * (f * Math.max(span, h * 0.45))
    if (tx < x0 - h * 0.08 || tx > x1 + h * 0.08) return
    const sc = idx === 0 ? 0.72 : 0.62
    const trunkW = h * 0.022 * sc
    const trunkH = h * 0.11 * sc
    const baseTreeY = plazaY + h * 0.008
    ctx.fillStyle = '#b48763'
    ctx.fillRect(tx - trunkW * 0.5, baseTreeY - trunkH, trunkW, trunkH)
    const r = h * 0.062 * sc
    const cy = baseTreeY - trunkH - r * 0.35
    const fillCircle = (cx, cy2, rad) => {
      ctx.beginPath()
      ctx.arc(cx, cy2, rad, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = '#75855e'
    fillCircle(tx - r * 0.42, cy + r * 0.22, r * 0.68)
    fillCircle(tx + r * 0.42, cy + r * 0.22, r * 0.68)
    ctx.fillStyle = '#98b95d'
    fillCircle(tx, cy - r * 0.24, r * 0.78)
    fillCircle(tx - r * 0.46, cy + r * 0.08, r * 0.62)
    fillCircle(tx + r * 0.46, cy + r * 0.08, r * 0.62)
  })

  // Layer 4: Continuous plaza ground matching background.png's exact left/right edge pixels
  const groundBottom = Math.max(yTop + h + 4, ctx.canvas.height + 4)
  const gGrad = ctx.createLinearGradient(0, plazaY, 0, yTop + h * 0.825)
  gGrad.addColorStop(0.00, '#707a91')
  gGrad.addColorStop(0.36, '#707a91')
  gGrad.addColorStop(0.52, '#68738c')
  gGrad.addColorStop(0.68, '#646e89')
  gGrad.addColorStop(0.84, '#616b87')
  gGrad.addColorStop(1.00, '#5a6482')
  ctx.fillStyle = gGrad
  ctx.fillRect(x0 - 1, plazaY, (x1 - x0) + 2, groundBottom - plazaY)

  // Subtle matching paving ovals on the extended plaza
  ctx.fillStyle = 'rgba(72, 80, 106, 0.34)'
  const stones = [
    { d: 0.24, y: 0.745, rx: 0.055, ry: 0.015 },
    { d: 0.56, y: 0.815, rx: 0.072, ry: 0.019 },
    { d: 0.82, y: 0.735, rx: 0.044, ry: 0.013 }
  ]
  stones.forEach((st) => {
    const sx = edgeX + dir * (st.d * Math.max(span, h * 0.5))
    if (sx < x0 - 40 || sx > x1 + 40) return
    ctx.beginPath()
    ctx.ellipse(sx, yTop + h * st.y, h * st.rx, h * st.ry, 0, 0, Math.PI * 2)
    ctx.fill()
  })

  ctx.restore()
}

// Rounds off the two clipped tree canopies at the left and right edges of background.png
const drawSeamTreeCaps = (ctx, playL, playR, yTop, h) => {
  ctx.save()
  const capW = h * 0.018
  const drawCap = (edgeX, dir) => {
    // Upper canopy puff: y = 0.449 .. 0.478 (#98b95d)
    const uCy = yTop + h * 0.4635
    const uRy = h * 0.0148
    ctx.fillStyle = '#98b95d'
    ctx.beginPath()
    ctx.ellipse(edgeX - dir * 1, uCy, capW, uRy, 0, dir < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, dir < 0 ? Math.PI * 1.5 : Math.PI * 0.5)
    ctx.fill()

    // Lower canopy puff: y = 0.506 .. 0.579 (top #98b95d, shadow band 0.557..0.579 #75855e)
    const lCy = yTop + h * 0.5425
    const lRy = h * 0.0365
    const lRx = h * 0.025
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(edgeX - dir * 1, lCy, lRx, lRy, 0, dir < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, dir < 0 ? Math.PI * 1.5 : Math.PI * 0.5)
    ctx.clip()
    ctx.fillStyle = '#98b95d'
    ctx.fillRect(edgeX - lRx - 2, yTop + h * 0.504, lRx * 2 + 4, h * 0.053)
    ctx.fillStyle = '#75855e'
    ctx.fillRect(edgeX - lRx - 2, yTop + h * 0.5565, lRx * 2 + 4, h * 0.026)
    ctx.restore()
  }
  drawCap(playL, -1)
  drawCap(playR, 1)
  ctx.restore()
}

export const backgroundImg = (engine) => {
  const bg = engine.getImg('background')
  const bgWidth = bg.width
  const bgHeight = bg.height
  const playW = engine.getVariable(constant.playWidth, engine.width)
  const playL = engine.getVariable(constant.playLeft, 0)
  const zoomedHeight = (bgHeight * playW) / bgWidth
  let offsetHeight = engine.getVariable(constant.bgImgOffset, engine.height - zoomedHeight)
  if (offsetHeight > engine.height) {
    return
  }
  engine.getTimeMovement(
    constant.moveDownMovement,
    [[offsetHeight, offsetHeight + (getMoveDownValue(engine, { pixelsPerFrame: s => s / 2 }))]],
    (value) => {
      offsetHeight = value
    },
    {
      name: 'background'
    }
  )
  engine.getTimeMovement(
    constant.bgInitMovement,
    [[offsetHeight, offsetHeight + (zoomedHeight / 4)]],
    (value) => {
      offsetHeight = value
    }
  )
  engine.setVariable(constant.bgImgOffset, offsetHeight)
  engine.setVariable(constant.lineInitialOffset, engine.height - (zoomedHeight * 0.394))

  const { ctx } = engine
  if (playL > 1) {
    drawSkylineWing(ctx, 0, playL, offsetHeight, zoomedHeight, 'left')
    drawSkylineWing(ctx, playL + playW, engine.width, offsetHeight, zoomedHeight, 'right')
  }
  ctx.drawImage(
    bg,
    playL, offsetHeight,
    playW, zoomedHeight
  )
  if (playL > 1) {
    drawSeamTreeCaps(ctx, playL, playL + playW, offsetHeight, zoomedHeight)
  }
}

const getLinearGradientColorRgb = (colorArr, colorIndex, proportion) => {
  const currentIndex = colorIndex + 1 >= colorArr.length ? colorArr.length - 1 : colorIndex
  const colorCurrent = colorArr[currentIndex]
  const nextIndex = currentIndex + 1 >= colorArr.length - 1 ? currentIndex : currentIndex + 1
  const colorNext = colorArr[nextIndex]
  const calRgbValue = (index) => {
    const current = colorCurrent[index]
    const next = colorNext[index]
    return Math.round(current + ((next - current) * proportion))
  }
  return `rgb(${calRgbValue(0)}, ${calRgbValue(1)}, ${calRgbValue(2)})`
}

export const backgroundLinearGradient = (engine) => {
  const grad = engine.ctx.createLinearGradient(0, 0, 0, engine.height)
  const colorArr = [
    [200, 255, 150],
    [105, 230, 240],
    [90, 190, 240],
    [85, 100, 190],
    [55, 20, 35],
    [75, 25, 35],
    [25, 0, 10]
  ]
  const offsetHeight = engine.getVariable(constant.bgLinearGradientOffset, 0)
  if (checkMoveDown(engine)) {
    engine.setVariable(
      constant.bgLinearGradientOffset,
      offsetHeight + (getMoveDownValue(engine) * 1.5)
    )
  }
  const colorIndex = parseInt(offsetHeight / engine.height, 10)
  const calOffsetHeight = offsetHeight % engine.height
  const proportion = calOffsetHeight / engine.height
  const colorBase = getLinearGradientColorRgb(colorArr, colorIndex, proportion)
  const colorTop = getLinearGradientColorRgb(colorArr, colorIndex + 1, proportion)
  grad.addColorStop(0, colorTop)
  grad.addColorStop(1, colorBase)
  engine.ctx.fillStyle = grad
  engine.ctx.beginPath()
  engine.ctx.rect(0, 0, engine.width, engine.height)
  engine.ctx.fill()

  // Subtle twinkling stars appear once the tower climbs into twilight / deep space
  const starAlpha = Math.min(1, Math.max(0, (offsetHeight / engine.height) - 2.2) * 0.7)
  if (starAlpha > 0.02) {
    const t = performance.now() * 0.0022
    const { ctx } = engine
    ctx.save()
    for (let i = 0; i < STARS.length; i += 1) {
      const s = STARS[i]
      const twinkle = 0.55 + 0.45 * Math.sin(t + s.phase)
      ctx.globalAlpha = starAlpha * twinkle * (1 - s.v * 0.45)
      ctx.fillStyle = '#FFF9E8'
      ctx.beginPath()
      ctx.arc(s.u * engine.width, s.v * engine.height * 0.82, s.r * (engine.height / 1000), 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.restore()
  }

  // lightning
  const lightning = () => {
    engine.ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
    engine.ctx.fillRect(0, 0, engine.width, engine.height)
  }
  engine.getTimeMovement(
    constant.lightningMovement, [], () => {},
    {
      before: lightning,
      after: lightning
    }
  )
}

export const background = (engine) => {
  backgroundLinearGradient(engine)
  backgroundImg(engine)
}
