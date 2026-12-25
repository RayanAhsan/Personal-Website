import type { Random } from '@/lib/random'
import { lerp } from '@/lib/random'
import { polygon, type Pt } from './curve'

export interface Inks {
  /** Outline block. */
  key: string
  /** Darkest colour block. */
  deep: string
  /** Second colour block. */
  mid: string
  /** Bare paper. */
  paper: string
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D

/**
 * One finger of foam: a tapering hook that sprouts smaller hooks along its outer edge.
 * Calling it recursively gives the clawed spray of an ukiyo-e wave.
 */
export function claw(
  out: Path2D[],
  rnd: Random,
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  bend: number,
  depth: number,
) {
  const steps = 18
  const left: Pt[] = []
  const right: Pt[] = []
  let px = x
  let py = y
  let a = angle
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    // Blunt and fat for most of its length, then it hooks over to a point.
    const w = width * Math.pow(1 - t, 0.7) * (0.92 + 0.5 * Math.sin(t * Math.PI))
    const nx = Math.cos(a + Math.PI / 2)
    const ny = Math.sin(a + Math.PI / 2)
    left.push([px + nx * w, py + ny * w])
    right.push([px - nx * w, py - ny * w])
    if (depth > 0 && (i === 5 || i === 9 || i === 13)) {
      const side = i === 9 ? -Math.sign(bend) : Math.sign(bend)
      const k = lerp(0.4, 0.62, rnd())
      claw(
        out, rnd, px + nx * w * 0.35 * side, py + ny * w * 0.35 * side,
        a + side * lerp(0.5, 0.9, rnd()), length * k, width * k * 1.08,
        bend * lerp(0.7, 1.2, rnd()) * (side === Math.sign(bend) ? 1 : -0.85), depth - 1,
      )
    }
    const step = length / steps
    a += (bend / steps) * (0.3 + 2.1 * t * t)
    px += Math.cos(a) * step
    py += Math.sin(a) * step
  }
  out.push(polygon([...left, ...right.reverse()]))
}

/**
 * Lays a pile of shapes down as one silhouette: every outline first, then every fill,
 * so the seams between overlapping shapes disappear.
 */
export function pile(ctx: Ctx, shapes: Path2D[], fill: string, line: string, weight: number) {
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  if (weight > 0) {
    ctx.strokeStyle = line
    ctx.lineWidth = weight * 2
    for (const s of shapes) ctx.stroke(s)
  }
  ctx.fillStyle = fill
  for (const s of shapes) ctx.fill(s)
}

/**
 * A sprig of foam: one claw with its hooks, outlined, sometimes with a shaded core.
 * Sprigs are laid over each other along a row, like roof tiles.
 */
export function sprig(
  ctx: Ctx, ink: Inks, rnd: Random,
  x: number, y: number, angle: number, size: number, bend: number,
  { depth = 2, weight = 3, shade = 0.5, girth = 0.13 } = {},
) {
  const shapes: Path2D[] = []
  claw(shapes, rnd, x, y, angle, size, size * girth, bend, depth)
  pile(ctx, shapes, ink.paper, ink.key, weight)
  if (rnd() < shade) {
    const core: Path2D[] = []
    claw(core, rnd, x + Math.cos(angle) * size * 0.05, y + Math.sin(angle) * size * 0.05, angle, size * 0.72, size * girth * 0.5, bend * 0.95, 1)
    pile(ctx, core, ink.mid, ink.key, 0)
  }
}

/** A curled knife cut, used to give the foam its grain. */
export function curl(x: number, y: number, angle: number, size: number, turn: number, weight: number): Path2D {
  const pts: Pt[] = []
  let a = angle
  for (let i = 0; i <= 14; i++) {
    pts.push([x, y])
    a += (turn / 14) * (0.4 + (1.2 * i) / 14)
    x += (Math.cos(a) * size) / 14
    y += (Math.sin(a) * size) / 14
  }
  return brush(pts, weight, 0.35)
}

/** A brush line that swells in the middle and tapers to nothing at both ends. */
export function brush(pts: Pt[], weight: number, bias = 0.5): Path2D {
  const l: Pt[] = []
  const r: Pt[] = []
  const n = pts.length - 1
  for (let i = 0; i <= n; i++) {
    const a = pts[Math.max(i - 1, 0)]
    const b = pts[Math.min(i + 1, n)]
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    const t = i / n
    const swell = t < bias ? t / bias : (1 - t) / (1 - bias)
    const w = weight * Math.pow(Math.max(swell, 0), 0.6) * 0.5
    const nx = (-(b[1] - a[1]) / d) * w
    const ny = ((b[0] - a[0]) / d) * w
    l.push([pts[i][0] + nx, pts[i][1] + ny])
    r.push([pts[i][0] - nx, pts[i][1] - ny])
  }
  return polygon([...l, ...r.reverse()])
}
