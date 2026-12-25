import { lerp, seeded } from '@/lib/random'
import { polygon, type Pt } from './curve'
import { brush, curl, pile, sprig, type Inks } from './foam'

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

export interface SwellSpec {
  seed: number
  w: number
  h: number
  /** Still-water line, measured from the top of the strip. */
  level: number
  /** Crest positions (0..1 across the strip), heights and widths in pixels. */
  crests: { x: number; a: number; w: number }[]
  foam: boolean
  line: number
}

/**
 * A strip of sea that repeats sideways. Rows of these slide past each other
 * like the painted wave boards of the kabuki stage.
 */
export function drawSwell(ctx: Ctx, ink: Inks, s: SwellSpec) {
  const crest = (x: number) => {
    let y = 0
    for (const c of s.crests)
      for (const wrap of [-1, 0, 1]) {
        const u = (x - (c.x + wrap) * s.w) / c.w
        // Steep on the leading (left) side, long on the back.
        y += c.a * Math.exp(-Math.pow(Math.abs(u) * (u < 0 ? 1.75 : 0.85), 1.25))
      }
    return s.level - y
  }
  const N = 240
  const top: Pt[] = Array.from({ length: N + 1 }, (_, i) => {
    const x = lerp(-60, s.w + 60, i / N)
    return [x, crest(x)]
  })
  const body = polygon([...top, [s.w + 60, s.h + 20], [-60, s.h + 20]])
  pile(ctx, [body], ink.deep, ink.key, s.line)

  ctx.save()
  ctx.clip(body)
  for (const wrap of [-1, 0, 1]) {
    ctx.save()
    ctx.translate(wrap * s.w, 0)
    const rnd = seeded(s.seed)
    // Ribbons that hang from each crest and thin out into the trough.
    for (const c of s.crests) {
      const cx = c.x * s.w
      const count = Math.round(5 + c.a / 26)
      for (let i = 0; i < count; i++) {
        const depth = lerp(0.1, 1.05, i / count)
        const from = cx - c.w * lerp(0.7, 1.25, rnd())
        const to = cx + c.w * lerp(1.3, 2.5, rnd())
        const pts: Pt[] = []
        for (let k = 0; k <= 34; k++) {
          const x = lerp(from, to, k / 34)
          const y = lerp(crest(x), s.level + 40, depth * 0.45) + depth * (c.a * 0.72 + 46)
          pts.push([x, y])
        }
        ctx.fillStyle = i % 3 === 1 ? ink.paper : ink.mid
        ctx.fill(brush(pts, lerp(26, 9, i / count) * lerp(0.7, 1.2, rnd()) * (0.55 + c.a / 300), lerp(0.3, 0.46, rnd())))
      }
    }
    ctx.restore()
  }
  ctx.restore()

  if (!s.foam) return
  for (const wrap of [-1, 0, 1]) {
    ctx.save()
    ctx.translate(wrap * s.w, 0)
    const rnd = seeded(s.seed + 7)
    for (const c of s.crests) {
      const cx = c.x * s.w
      const n = Math.round(9 + c.a / 9)
      const roots: { x: number; y: number; r: number }[] = []
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1)
        const x = cx + lerp(1.05, -0.62, u) * c.w
        const y = crest(x) + lerp(10, 26, rnd())
        const size = lerp(0.24, 0.5, Math.sin(Math.PI * lerp(0.12, 0.8, u))) * c.a * lerp(0.8, 1.15, rnd())
        sprig(ctx, ink, rnd, x, y, lerp(2.0, 2.75, u) + lerp(-0.3, 0.3, rnd()), size, rnd() < 0.8 ? -1.2 : 1, {
          weight: s.line * 0.8, depth: 2, shade: 0.5,
        })
        roots.push({ x, y, r: size * 0.3 })
      }
      ctx.fillStyle = ink.paper
      for (const r of roots) {
        ctx.beginPath()
        ctx.ellipse(r.x + 4, r.y - 2, r.r * 1.1, r.r * 0.75, 0, 0, 7)
        ctx.fill()
      }
      for (const r of roots) {
        for (let k = 0; k < 2; k++) {
          ctx.fillStyle = k ? ink.key : ink.mid
          ctx.fill(curl(r.x + lerp(-r.r, r.r, rnd()), r.y + lerp(-r.r, r.r, rnd()) * 0.7, 2.6 + lerp(-0.5, 0.5, rnd()), r.r * lerp(0.7, 1.3, rnd()), -1.6, k ? s.line * 0.9 : r.r * 0.32))
        }
      }
    }
    ctx.restore()
  }
}
