/** Catmull-Rom curves through hand-placed points. The drawings are built on these. */
export type Pt = readonly [number, number]

export class Curve {
  private readonly pts: Pt[]
  private readonly table: number[] = [0]
  readonly length: number

  constructor(pts: Pt[]) {
    this.pts = pts
    const steps = pts.length * 24
    let prev = this.raw(0)
    let total = 0
    for (let i = 1; i <= steps; i++) {
      const p = this.raw(i / steps)
      total += Math.hypot(p[0] - prev[0], p[1] - prev[1])
      this.table.push(total)
      prev = p
    }
    this.length = total
  }

  private raw(t: number): Pt {
    const n = this.pts.length - 1
    const f = Math.min(Math.max(t, 0), 1) * n
    const i = Math.min(Math.floor(f), n - 1)
    const u = f - i
    const p0 = this.pts[Math.max(i - 1, 0)]
    const p1 = this.pts[i]
    const p2 = this.pts[i + 1]
    const p3 = this.pts[Math.min(i + 2, n)]
    const q = (a: number, b: number, c: number, d: number) =>
      0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u)
    return [q(p0[0], p1[0], p2[0], p3[0]), q(p0[1], p1[1], p2[1], p3[1])]
  }

  /** Point at a fraction of the arc length. */
  at(t: number): Pt {
    const target = Math.min(Math.max(t, 0), 1) * this.length
    let lo = 0
    let hi = this.table.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (this.table[mid] < target) lo = mid
      else hi = mid
    }
    const span = this.table[hi] - this.table[lo] || 1
    return this.raw((lo + (target - this.table[lo]) / span) / (this.table.length - 1))
  }

  /** Heading in radians. */
  angle(t: number): number {
    const a = this.at(t - 0.004)
    const b = this.at(t + 0.004)
    return Math.atan2(b[1] - a[1], b[0] - a[0])
  }

  sample(n: number, from = 0, to = 1): Pt[] {
    return Array.from({ length: n + 1 }, (_, i) => this.at(from + ((to - from) * i) / n))
  }
}

export function trace(path: Path2D, pts: Pt[], move = true) {
  pts.forEach((p, i) => (i === 0 && move ? path.moveTo(p[0], p[1]) : path.lineTo(p[0], p[1])))
}

export function polygon(pts: Pt[]): Path2D {
  const path = new Path2D()
  trace(path, pts)
  path.closePath()
  return path
}
