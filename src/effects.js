// Visual juice for the Open Web Arcade edition: floating score/perfect callouts,
// landing dust & golden sparkle bursts, and subtle camera micro-shake on tip-offs.
import * as constant from './constant'

const popups = []
const particles = []
let shakeMag = 0
let shakeX = 0
let shakeY = 0
let lastTime = 0

export const resetEffects = () => {
  popups.length = 0
  particles.length = 0
  shakeMag = 0
  shakeX = 0
  shakeY = 0
  lastTime = 0
}

export const shiftEffectsX = (dx) => {
  if (!dx) return
  for (let i = 0; i < popups.length; i += 1) popups[i].x += dx
  for (let i = 0; i < particles.length; i += 1) particles[i].x += dx
}

export const triggerShake = (amount) => {
  shakeMag = Math.max(shakeMag, amount)
}

export const spawnLandEffect = (engine, x, y, deltaScore) => {
  const u = engine.getVariable(constant.playWidth, engine.width)
  // Soft warm dust puffs along the landing seam
  for (let i = 0; i < 8; i += 1) {
    const dir = i < 4 ? -1 : 1
    const spread = (Math.random() * 0.7 + 0.3) * dir
    particles.push({
      kind: 'dust',
      x: x + (spread * u * 0.08),
      y: y - (Math.random() * u * 0.01),
      vx: spread * u * (0.14 + Math.random() * 0.14),
      vy: -u * (0.04 + Math.random() * 0.07),
      r: u * (0.011 + Math.random() * 0.01),
      life: 0,
      maxLife: 0.36 + Math.random() * 0.16,
      color: 'rgba(255, 246, 232, 0.75)'
    })
  }
  popups.push({
    x,
    y: y - u * 0.08,
    text: `+${deltaScore}`,
    sub: '',
    perfect: false,
    life: 0,
    maxLife: 0.72
  })
}

export const spawnPerfectEffect = (engine, x, y, combo, deltaScore) => {
  const u = engine.getVariable(constant.playWidth, engine.width)
  // Expanding golden glow ring
  particles.push({
    kind: 'ring',
    x,
    y,
    r: u * 0.06,
    maxR: u * 0.28,
    life: 0,
    maxLife: 0.42
  })
  // Golden & warm-white sparkle motes
  const count = Math.min(18, 10 + combo * 2)
  for (let i = 0; i < count; i += 1) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35
    const speed = u * (0.22 + Math.random() * 0.28)
    particles.push({
      kind: 'spark',
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - u * 0.08,
      r: u * (0.012 + Math.random() * 0.011),
      life: 0,
      maxLife: 0.46 + Math.random() * 0.22,
      color: i % 3 === 0 ? '#FFF8D6' : (i % 2 === 0 ? '#FAD961' : '#FF9642')
    })
  }
  popups.push({
    x,
    y: y - u * 0.05,
    text: combo >= 2 ? `PERFECT ×${combo}!` : 'PERFECT!',
    sub: `+${deltaScore}`,
    perfect: true,
    life: 0,
    maxLife: 1.05
  })
}

export const stepShake = (time) => {
  const dt = lastTime ? Math.min(Math.max((time - lastTime) / 1000, 0.001), 0.05) : 0.016
  lastTime = time
  if (shakeMag > 0.2) {
    shakeX = (Math.random() * 2 - 1) * shakeMag
    shakeY = (Math.random() * 2 - 1) * shakeMag * 0.65
    shakeMag *= Math.pow(0.0015, dt)
  } else {
    shakeMag = 0
    shakeX = 0
    shakeY = 0
  }
  return { dt, shakeX, shakeY }
}

export const getShakeOffset = () => ({ x: shakeX, y: shakeY })

export const updateAndDrawEffects = (engine, dt) => {
  const { ctx } = engine
  const u = engine.getVariable(constant.playWidth, engine.width)

  // Update & paint particles
  for (let i = particles.length - 1; i >= 0; i -= 1) {
    const p = particles[i]
    p.life += dt
    if (p.life >= p.maxLife) {
      particles.splice(i, 1)
      continue
    }
    const t = p.life / p.maxLife
    const alpha = 1 - t
    ctx.save()
    if (p.kind === 'ring') {
      const ease = 1 - ((1 - t) ** 3)
      const rad = p.r + (p.maxR - p.r) * ease
      ctx.globalAlpha = alpha * 0.72
      ctx.strokeStyle = '#FFE985'
      ctx.lineWidth = Math.max(2, u * 0.014 * (1 - t * 0.6))
      ctx.beginPath()
      ctx.ellipse(p.x, p.y, rad, rad * 0.42, 0, 0, Math.PI * 2)
      ctx.stroke()
    } else if (p.kind === 'dust') {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= 0.92
      p.vy += u * 0.14 * dt
      ctx.globalAlpha = alpha * 0.75
      ctx.fillStyle = p.color
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r * (0.65 + t * 0.8), 0, Math.PI * 2)
      ctx.fill()
    } else {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += u * 0.55 * dt
      ctx.globalAlpha = Math.min(1, alpha * 1.25)
      ctx.fillStyle = p.color
      const sz = p.r * (1 - t * 0.45)
      ctx.translate(p.x, p.y)
      ctx.rotate(t * 4)
      ctx.beginPath()
      ctx.moveTo(0, -sz * 1.3)
      ctx.lineTo(sz * 0.5, -sz * 0.5)
      ctx.lineTo(sz * 1.3, 0)
      ctx.lineTo(sz * 0.5, sz * 0.5)
      ctx.lineTo(0, sz * 1.3)
      ctx.lineTo(-sz * 0.5, sz * 0.5)
      ctx.lineTo(-sz * 1.3, 0)
      ctx.lineTo(-sz * 0.5, -sz * 0.5)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }

  // Update & paint floating score/combo popups
  for (let i = popups.length - 1; i >= 0; i -= 1) {
    const pop = popups[i]
    pop.life += dt
    if (pop.life >= pop.maxLife) {
      popups.splice(i, 1)
      continue
    }
    const t = pop.life / pop.maxLife
    const rise = (1 - ((1 - t) ** 3)) * u * (pop.perfect ? 0.24 : 0.15)
    const alpha = t < 0.65 ? 1 : Math.max(0, 1 - ((t - 0.65) / 0.35))
    const popScale = t < 0.16 ? 0.75 + (t / 0.16) * 0.38 : (t < 0.3 ? 1.13 - ((t - 0.16) / 0.14) * 0.13 : 1)

    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(pop.x, pop.y - rise)
    ctx.scale(popScale, popScale)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineJoin = 'round'

    const mainSize = Math.round(u * (pop.perfect ? 0.082 : 0.064))
    ctx.font = `700 ${mainSize}px Fredoka, "Arial Rounded MT Bold", Arial, sans-serif`
    ctx.lineWidth = Math.max(3, mainSize * 0.18)
    ctx.strokeStyle = pop.perfect ? '#8E3810' : 'rgba(110, 48, 20, 0.85)'
    ctx.strokeText(pop.text, 0, 0)

    const grad = ctx.createLinearGradient(0, -mainSize * 0.5, 0, mainSize * 0.5)
    if (pop.perfect) {
      grad.addColorStop(0, '#FFF8C4')
      grad.addColorStop(0.55, '#FAD961')
      grad.addColorStop(1, '#F76B1C')
    } else {
      grad.addColorStop(0, '#FFFFFF')
      grad.addColorStop(1, '#FFE8A3')
    }
    ctx.fillStyle = grad
    ctx.fillText(pop.text, 0, 0)

    if (pop.sub) {
      const subSize = Math.round(u * 0.056)
      ctx.font = `700 ${subSize}px Fredoka, "Arial Rounded MT Bold", Arial, sans-serif`
      ctx.lineWidth = Math.max(2.5, subSize * 0.18)
      ctx.strokeStyle = 'rgba(110, 48, 20, 0.85)'
      ctx.strokeText(pop.sub, 0, mainSize * 0.92)
      ctx.fillStyle = '#FFFFFF'
      ctx.fillText(pop.sub, 0, mainSize * 0.92)
    }
    ctx.restore()
  }
}
