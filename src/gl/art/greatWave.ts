import { seeded, lerp, smooth } from '@/lib/random'
import { Curve, polygon, type Pt } from './curve'
import { brush, curl, pile, sprig, type Inks } from './foam'

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export const GREAT_WAVE = { w: 1900, h: 1500 }

/** The breaking wave that stands on the right of the opening print and curls over the name. */
export function drawGreatWave(ctx: Ctx, ink: Inks) {
  const { w: W, h: H } = GREAT_WAVE
  const rnd = seeded(31)

  // Back of the wave, from the right margin up to the crest and over to the lip.
  const back = new Curve([
    [W + 60, 760], [1760, 560], [1610, 390], [1430, 250], [1230, 150], [1040, 110], [860, 130], [700, 205], [570, 330], [500, 470],
  ])
  // Face of the wave, from the trough on the left up the hollow to under the lip.
  const face = new Curve([
    [-60, 1440], [180, 1400], [430, 1310], [650, 1180], [820, 1010], [920, 820], [945, 650], [900, 520], [790, 450], [640, 450], [500, 470],
  ])

  const body = polygon([...back.sample(90), ...face.sample(110).reverse(), [-60, H + 40], [W + 60, H + 40]])
  pile(ctx, [body], ink.deep, ink.key, 5)

  ctx.save()
  ctx.clip(body)

  // Water drawn up the face: ribbons between the face and the back of the wave.
  const back2 = new Curve([
    [W + 60, H + 60], [W + 40, 1180], [1800, 900], [1650, 640], [1450, 430], [1220, 300], [1000, 250], [800, 290], [640, 380], [500, 470],
  ])
  const ribbon = (u: number, spread: number, t0: number, t1: number, weight: number): Path2D => {
    const pts: Pt[] = []
    for (let i = 0; i <= 46; i++) {
      const t = lerp(t0, t1, i / 46)
      const a = face.at(t)
      const b = back2.at(t)
      const k = Math.min(1, u + spread * Math.sin(t * 3.1))
      const e = smooth(0, 1, k)
      pts.push([lerp(a[0], b[0], e), lerp(a[1], b[1], e)])
    }
    return brush(pts, weight, 0.42)
  }
  const mids: Path2D[] = []
  const papers: Path2D[] = []
  for (let i = 0; i < 15; i++) {
    const u = 0.05 + i * 0.066
    mids.push(ribbon(u, 0.03, lerp(0.0, 0.2, rnd()), lerp(0.72, 0.96, rnd()), lerp(26, 52, rnd())))
    if (i % 2 === 0 || i > 9) papers.push(ribbon(u + 0.018, 0.03, lerp(0.02, 0.3, rnd()), lerp(0.6, 0.9, rnd()), lerp(12, 30, rnd())))
  }
  pile(ctx, mids, ink.mid, ink.key, 0)
  pile(ctx, papers, ink.paper, ink.key, 0)

  // The shoulder of the wave stays bare paper, the way the printers left it.
  const shoulder = polygon([
    ...back.sample(60, 0, 0.72),
    ...new Curve([[1010, 200], [1180, 270], [1330, 390], [1480, 470], [1560, 640], [1700, 720], [1790, 930], [W + 60, 1040]]).sample(40),
  ])
  pile(ctx, [shoulder], ink.paper, ink.key, 3)
  ctx.restore()

  // Foam. Every row is set along a hand-drawn line with a heading that turns as the wave does.
  type RowOptions = {
    jitter?: number; scatter?: number; bend?: number; depth?: number; weight?: number; shade?: number; girth?: number
    /** Radius of the paper laid over the roots of the claws, as a share of their size. */
    cover?: number
  }
  const row = (line: Curve, count: number, size: [number, number], heading: (t: number) => number, options: RowOptions = {}) => {
    const { jitter = 0.3, scatter = 12, bend = -1.5, cover = 0.3, ...rest } = options
    const roots: { x: number; y: number; s: number; a: number }[] = []
    for (let i = 0; i < count; i++) {
      const t = (i + lerp(0.2, 0.8, rnd())) / count
      const p = line.at(t)
      const s = lerp(size[0], size[1], Math.pow(rnd(), 1.3)) * lerp(0.7, 1, Math.sin(Math.PI * lerp(0.1, 0.9, t)))
      const a = heading(t) + lerp(-jitter, jitter, rnd())
      const x = p[0] + lerp(-scatter, scatter, rnd())
      const y = p[1] + lerp(-scatter, scatter, rnd())
      sprig(ctx, ink, rnd, x, y, a, s, bend * lerp(0.75, 1.25, rnd()) * (rnd() < 0.85 ? 1 : -0.8), rest)
      roots.push({ x, y, s, a: heading(t) })
    }
    if (cover <= 0) return
    ctx.fillStyle = ink.paper
    for (const r of roots) {
      ctx.beginPath()
      ctx.ellipse(r.x, r.y, r.s * cover, r.s * cover * 0.8, r.a, 0, 7)
      ctx.fill()
    }
    // Grain on top of the join: short curls in both inks, all running the way the foam falls.
    for (const r of roots) {
      for (let k = 0; k < 3; k++) {
        const off = lerp(-0.34, 0.3, rnd()) * r.s
        const across = lerp(-0.3, 0.3, rnd()) * r.s
        const x = r.x + Math.cos(r.a) * off - Math.sin(r.a) * across
        const y = r.y + Math.sin(r.a) * off + Math.cos(r.a) * across
        ctx.fillStyle = k === 0 ? ink.mid : ink.key
        ctx.fill(curl(x, y, r.a + lerp(-0.6, 0.2, rnd()), r.s * lerp(0.2, 0.42, rnd()), Math.sign(bend) * lerp(1, 2.4, rnd()), k === 0 ? r.s * 0.12 : 4))
      }
    }
  }
  const bed = (line: Curve, r: (t: number) => number, weight: number) => {
    const shapes: Path2D[] = []
    for (let i = 0; i <= 60; i++) {
      const p = line.at(i / 60)
      const c = new Path2D()
      c.arc(p[0], p[1], r(i / 60), 0, 7)
      shapes.push(c)
    }
    pile(ctx, shapes, ink.paper, ink.key, weight)
  }

  ctx.save()
  ctx.clip(body)
  const inner2 = new Curve([[1860, 1190], [1690, 1130], [1540, 1010], [1390, 930], [1270, 810], [1180, 730]])
  bed(inner2, (t) => 30 * Math.sin(Math.PI * (0.12 + t * 0.8)), 3)
  row(inner2, 34, [80, 132], (t) => lerp(1.95, 2.35, t), { bend: 1.2 })
  const inner1 = new Curve([[1790, 860], [1630, 770], [1500, 620], [1360, 520], [1210, 450], [1080, 430], [980, 470]])
  bed(inner1, (t) => 40 * Math.sin(Math.PI * (0.1 + t * 0.8)), 3)
  row(inner1, 44, [92, 160], (t) => lerp(1.85, 2.3, t), { bend: 1.2 })
  ctx.restore()

  // The crest: a smooth paper mass on top, claws reaching forward and down from its edge.
  const ridge = new Curve([[1570, 345], [1410, 235], [1230, 170], [1050, 152], [880, 185], [740, 262], [640, 365]])
  bed(ridge, (t) => lerp(12, 88, Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.04))), 4.5)
  const under = new Curve([[1520, 390], [1350, 310], [1180, 280], [1020, 300], [900, 360], [820, 440], [780, 520]])
  row(under, 44, [100, 172], (t) => lerp(1.75, 2.35, t), { bend: 1.25, scatter: 16 })
  const heart = new Curve([[900, 230], [790, 300], [710, 390], [690, 470], [760, 510], [860, 540]])
  bed(heart, (t) => lerp(92, 58, t), 4)
  const lip = new Curve([[880, 150], [770, 205], [672, 290], [606, 385], [588, 470], [628, 535], [720, 560], [830, 580], [915, 640]])
  row(lip, 40, [120, 205], (t) => lerp(3.05, 1.5, smooth(0, 0.78, t)), { bend: -1.25, scatter: 14, weight: 3.6, jitter: 0.24 })
  const brow = new Curve([[1240, 215], [1060, 212], [910, 255], [796, 330], [726, 420], [712, 500]])
  row(brow, 32, [84, 140], (t) => lerp(2.9, 1.9, t), { bend: -1.2, scatter: 26, shade: 0.8 })

  // Spray thrown ahead of the lip.
  ctx.fillStyle = ink.paper
  ctx.strokeStyle = ink.key
  ctx.lineWidth = 2
  for (let i = 0; i < 210; i++) {
    const p = lip.at(rnd() * 0.75)
    const d = Math.pow(rnd(), 1.5) * 400 + 190
    const a = lerp(2.5, 3.75, rnd())
    const r = lerp(2, 9, Math.pow(rnd(), 2.6))
    ctx.beginPath()
    ctx.arc(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * -d * 0.55 + d * 0.1, r, 0, 7)
    if (r > 5) ctx.stroke()
    ctx.fill()
  }
}
