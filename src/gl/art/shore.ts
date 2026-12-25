import { lerp, seeded } from '@/lib/random'
import { Curve, polygon, type Pt } from './curve'
import { brush, pile, type Inks } from './foam'

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export const MOUNTAINS = { w: 2400, h: 760 }
export const VILLAGE = { w: 1500, h: 520 }

/** Three ranges printed one behind the other, each fading out at the foot. */
export function drawMountains(ctx: Ctx, ink: Inks, fade: (hex: 'deep' | 'mid') => [string, string]) {
  const { w: W, h: H } = MOUNTAINS
  const range = (seed: number, base: number, amp: number, step: number, tone: 'deep' | 'mid', top: number, line: number) => {
    const rnd = seeded(seed)
    const pts: Pt[] = [[-80, base]]
    let x = -80
    let up = true
    while (x < W + 80) {
      x += step * lerp(0.6, 1.4, rnd())
      pts.push([x, base - (up ? lerp(0.55, 1, rnd()) : lerp(0.12, 0.42, rnd())) * amp])
      up = !up
    }
    const ridge = new Curve(pts).sample(420)
    const shape = polygon([...ridge, [W + 90, H + 10], [-90, H + 10]])
    const g = ctx.createLinearGradient(0, top, 0, base + 40)
    const [strong, clear] = fade(tone)
    g.addColorStop(0, strong)
    g.addColorStop(1, clear)
    pile(ctx, [shape], ink.paper, ink.key, line)
    ctx.fillStyle = g
    ctx.fill(shape)
    // Gullies cut into the slope.
    ctx.save()
    ctx.clip(shape)
    ctx.fillStyle = ink.key
    for (let i = 8; i < ridge.length - 8; i += Math.round(lerp(7, 15, rnd()))) {
      const slope = ridge[i + 3][1] - ridge[i - 3][1]
      const len = lerp(20, 76, rnd()) * (amp / 260)
      const lean = Math.sign(slope || 1)
      const g0 = ridge[i]
      ctx.globalAlpha = 0.55
      ctx.fill(brush([[g0[0], g0[1] + 5], [g0[0] + lean * len * 0.35, g0[1] + len * 0.6], [g0[0] + lean * len * 0.5, g0[1] + len]], 2.6, 0.25))
    }
    ctx.restore()
    ctx.globalAlpha = 1
  }
  // One quiet peak stands behind the ranges.
  const peak = new Curve([[820, 560], [1010, 430], [1150, 280], [1236, 150], [1278, 118], [1322, 120], [1366, 156], [1470, 300], [1630, 440], [1840, 560]])
  const cone = polygon([...peak.sample(120), [1840, H], [820, H]])
  const [deep, clear] = fade('mid')
  const pg = ctx.createLinearGradient(0, 200, 0, 600)
  pg.addColorStop(0, deep)
  pg.addColorStop(1, clear)
  pile(ctx, [cone], ink.paper, ink.key, 2.6)
  ctx.save()
  ctx.clip(cone)
  ctx.fillStyle = pg
  // The snow line is the paper left uninked.
  const snow: Pt[] = [[800, 420], [1090, 372], [1130, 318], [1158, 352], [1196, 262], [1224, 322], [1262, 236], [1294, 312], [1330, 240], [1362, 322], [1398, 270], [1430, 352], [1476, 334], [1530, 392], [1860, 430], [1860, H], [800, H]]
  ctx.fill(polygon(snow))
  ctx.restore()
  range(5, 560, 210, 210, 'mid', 330, 2.4)
  range(12, 640, 240, 260, 'deep', 380, 2.8)
}

/** A fishing village on a spit of land, with two boats working offshore. */
export function drawVillage(ctx: Ctx, ink: Inks) {
  const H = VILLAGE.h
  const land = new Curve([[-40, 390], [160, 352], [380, 344], [600, 356], [800, 388], [960, 430], [1090, 452]])
  const shape = polygon([...land.sample(80), [1090, 470], [700, 500], [-40, H]])
  pile(ctx, [shape], ink.mid, ink.key, 3)

  const pine = (x: number, y: number, h: number, lean: number) => {
    const trunk = new Curve([[x, y], [x + lean * h * 0.2, y - h * 0.35], [x + lean * h * 0.08, y - h * 0.65], [x + lean * h * 0.34, y - h]])
    ctx.fillStyle = ink.key
    ctx.fill(brush(trunk.sample(20), h * 0.075, 0.2))
    const pads: Path2D[] = []
    for (let i = 0; i < 6; i++) {
      const p = trunk.at(lerp(0.42, 1, i / 5))
      const r = h * lerp(0.3, 0.15, i / 5)
      const pad = new Path2D()
      const dx = (i % 2 ? 1 : -1) * r * 0.55
      pad.moveTo(p[0] + dx - r, p[1] + r * 0.12)
      pad.bezierCurveTo(p[0] + dx - r * 0.8, p[1] - r * 0.5, p[0] + dx + r * 0.8, p[1] - r * 0.5, p[0] + dx + r, p[1] + r * 0.12)
      pad.closePath()
      pads.push(pad)
    }
    pile(ctx, pads, ink.deep, ink.key, 2.2)
  }
  const hut = (x: number, y: number, w: number) => {
    const h = w * 0.36
    const wall = new Path2D()
    wall.rect(x - w * 0.36, y - h, w * 0.72, h)
    pile(ctx, [wall], ink.paper, ink.key, 2.4)
    ctx.fillStyle = ink.key
    for (let i = 0; i < 4; i++) ctx.fillRect(x - w * 0.3 + i * w * 0.18, y - h * 0.86, w * 0.045, h * 0.86)
    const roof = polygon([[x - w * 0.56, y - h * 0.86], [x - w * 0.3, y - h * 1.95], [x + w * 0.3, y - h * 1.95], [x + w * 0.56, y - h * 0.86]])
    pile(ctx, [roof], ink.deep, ink.key, 2.6)
    ctx.save()
    ctx.clip(roof)
    ctx.strokeStyle = ink.mid
    ctx.lineWidth = 2
    for (let i = -7; i <= 7; i++) {
      ctx.beginPath()
      ctx.moveTo(x + i * w * 0.045, y - h * 1.95)
      ctx.lineTo(x + i * w * 0.082, y - h * 0.8)
      ctx.stroke()
    }
    ctx.restore()
    const cap = new Path2D()
    cap.rect(x - w * 0.33, y - h * 2.08, w * 0.66, h * 0.2)
    pile(ctx, [cap], ink.paper, ink.key, 2.2)
  }
  pine(70, 372, 210, 1)
  pine(330, 350, 168, -1)
  hut(200, 366, 128)
  hut(438, 358, 150)
  hut(570, 366, 118)
  pine(520, 352, 230, 1)
  hut(690, 384, 132)
  pine(790, 392, 128, -1)

  const boat = (x: number, y: number, s: number) => {
    const hull = polygon([[x - 74 * s, y - 14 * s], [x - 50 * s, y + 9 * s], [x + 42 * s, y + 9 * s], [x + 82 * s, y - 24 * s], [x + 38 * s, y - 7 * s], [x - 46 * s, y - 7 * s]])
    const sail = new Path2D()
    sail.moveTo(x - 34 * s, y - 122 * s)
    sail.lineTo(x + 30 * s, y - 128 * s)
    sail.quadraticCurveTo(x + 48 * s, y - 72 * s, x + 32 * s, y - 20 * s)
    sail.lineTo(x - 32 * s, y - 18 * s)
    sail.quadraticCurveTo(x - 20 * s, y - 70 * s, x - 34 * s, y - 122 * s)
    pile(ctx, [sail], ink.paper, ink.key, 2.2)
    ctx.strokeStyle = ink.key
    ctx.lineWidth = 1.5
    for (let i = 1; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo(x + (-34 + i * 16) * s, y - 123 * s)
      ctx.quadraticCurveTo(x + (-20 + i * 17) * s, y - 70 * s, x + (-32 + i * 16) * s, y - 19 * s)
      ctx.stroke()
    }
    pile(ctx, [hull], ink.mid, ink.key, 2.4)
  }
  boat(1130, 402, 0.72)
  boat(1330, 436, 1)
}
