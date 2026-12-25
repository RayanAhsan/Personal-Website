import { BufferAttribute, BufferGeometry } from 'three'

/**
 * The fish is modelled straight, in its own coordinates:
 * x = side, y = up, z = distance from the snout (body length = 1).
 * The vertex shader bends it along a spine, so one mesh can swim any path.
 */

type Key = [z: number, w: number, h: number]
const PROFILE: Key[] = [
  [0, 0.004, 0.004], [0.008, 0.022, 0.018], [0.03, 0.04, 0.034], [0.07, 0.057, 0.053], [0.13, 0.076, 0.073],
  [0.2, 0.09, 0.09], [0.3, 0.101, 0.106], [0.4, 0.102, 0.112], [0.5, 0.094, 0.106], [0.6, 0.079, 0.092],
  [0.7, 0.06, 0.073], [0.8, 0.041, 0.055], [0.9, 0.026, 0.043], [0.97, 0.017, 0.043], [1.0, 0.006, 0.042],
]

export function girth(z: number): [number, number] {
  let i = 0
  while (i < PROFILE.length - 2 && PROFILE[i + 1][0] < z) i++
  const a = PROFILE[i]
  const b = PROFILE[i + 1]
  const p = PROFILE[Math.max(i - 1, 0)]
  const n = PROFILE[Math.min(i + 2, PROFILE.length - 1)]
  const t = Math.min(Math.max((z - a[0]) / (b[0] - a[0]), 0), 1)
  const h = (k: 1 | 2) => {
    const d = b[0] - a[0]
    const m0 = i === 0 ? (b[k] - a[k]) * 1.6 : ((b[k] - p[k]) / (b[0] - p[0])) * d
    const m1 = i + 2 > PROFILE.length - 1 ? b[k] - a[k] : ((n[k] - a[k]) / (n[0] - a[0])) * d
    const t2 = t * t
    const t3 = t2 * t
    return (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * m1
  }
  return [Math.max(h(1), 0.001), Math.max(h(2), 0.001)]
}

export const PART = { body: 0, fin: 1, barbel: 2 } as const

class Builder {
  pos: number[] = []
  nor: number[] = []
  uv: number[] = []
  part: number[] = []
  flex: number[] = []
  index: number[] = []

  grid(
    nu: number, nv: number, part: number,
    f: (u: number, v: number) => { p: [number, number, number]; uv?: [number, number]; flex?: number },
  ) {
    const start = this.pos.length / 3
    const P: number[][] = []
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const r = f(i / nu, j / nv)
        P.push(r.p)
        this.pos.push(...r.p)
        this.uv.push(...(r.uv ?? [i / nu, j / nv]))
        this.part.push(part)
        this.flex.push(r.flex ?? 0)
      }
    const row = nu + 1
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const c = (a: number, b: number) => P[Math.min(Math.max(b, 0), nv) * row + Math.min(Math.max(a, 0), nu)]
        const du = c(i + 1, j).map((x, k) => x - c(i - 1, j)[k])
        const dv = c(i, j + 1).map((x, k) => x - c(i, j - 1)[k])
        const n = [du[1] * dv[2] - du[2] * dv[1], du[2] * dv[0] - du[0] * dv[2], du[0] * dv[1] - du[1] * dv[0]]
        const l = Math.hypot(n[0], n[1], n[2]) || 1
        this.nor.push(n[0] / l, n[1] / l, n[2] / l)
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = start + j * row + i
        this.index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row)
      }
  }

  build() {
    const g = new BufferGeometry()
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3))
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3))
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2))
    g.setAttribute('aPart', new BufferAttribute(new Float32Array(this.part), 1))
    g.setAttribute('aFlex', new BufferAttribute(new Float32Array(this.flex), 1))
    g.setIndex(this.index)
    return g
  }
}

export function bodyGeometry(around = 40, along = 84) {
  const b = new Builder()
  b.grid(around, along, PART.body, (u, v) => {
    const z = Math.pow(v, 1.25)
    const [w, h] = girth(z)
    const a = u * Math.PI * 2
    // Slightly squared shoulders and a flatter belly than a plain ellipse.
    const c = Math.cos(a)
    const s = Math.sin(a)
    const sq = 0.86
    const x = Math.sign(c) * Math.pow(Math.abs(c), sq) * w
    let y = Math.sign(s) * Math.pow(Math.abs(s), sq) * h
    if (y < 0) y *= 0.86
    y += -0.012 * Math.exp(-z * 14)
    return { p: [x, y, z], uv: [u, z] }
  })
  return b.build()
}

/** `turn` is how far the tail opens away from upright, in radians. Its sign picks the side it shows. */
export function finGeometry(turn = 0.86) {
  const b = new Builder()
  const lerp = (a: number, c: number, t: number) => a + (c - a) * t

  // Dorsal
  b.grid(26, 6, PART.fin, (u, v) => {
    const z = 0.35 + 0.37 * u
    const h = 0.125 * Math.min(1, u * 9) * (1 - 0.68 * u) + 0.012
    return {
      p: [0.02 * Math.sin(u * 6 + v) * v, girth(z)[1] * 0.93 + v * h, z + v * lerp(0.11, 0.07, u)],
      uv: [u, v], flex: v * 0.5,
    }
  })

  // Tail: two long lobes. It leaves the body upright, like the wrist it grows from, then turns
  // so that both lobes read from above as well as from the side.
  b.grid(44, 14, PART.fin, (u, v) => {
    const k = u * 2 - 1
    const spread = k * 0.92
    const len = 0.17 + 0.33 * Math.pow(Math.abs(k), 1.25)
    const y0 = 0.036 * k
    const y = y0 + Math.sin(spread) * len * v
    const x = 0.05 * Math.sin(v * 2.6 + k * 2.2) * v
    const z = 0.935 + Math.cos(spread * (1 - 0.35 * v)) * len * v
    const twist = turn * Math.min(1, v * 2.2)
    return {
      p: [x * Math.cos(twist) - y * Math.sin(twist), x * Math.sin(twist) + y * Math.cos(twist), z],
      uv: [u, v], flex: v * 1.5,
    }
  })

  const paired = (z0: number, len: number, from: number, to: number, drop: number, inset: number, y0: number) => {
    for (const side of [-1, 1]) {
      b.grid(18, 8, PART.fin, (u, v) => {
        const a = lerp(from, to, u)
        const l = len * (0.62 + 0.38 * Math.sin(Math.PI * Math.min(1, u * 0.95 + 0.2)))
        const w = girth(z0)[0] * inset
        const root = 0.03 * (u - 0.5)
        return {
          p: [side * (w + Math.cos(a) * l * v), y0 - drop * l * v * (0.6 + 0.4 * v), z0 + root + Math.sin(a) * l * v],
          uv: [u, v], flex: v * 1.0 * side,
        }
      })
    }
  }
  paired(0.235, 0.235, -0.12, 1.22, 0.24, 0.8, -0.03)
  paired(0.52, 0.12, 0.28, 1.3, 0.3, 0.72, -0.055)

  // Anal fin
  b.grid(10, 5, PART.fin, (u, v) => {
    const z = 0.74 + 0.09 * u
    return { p: [0, -girth(z)[1] * 0.78 - v * 0.075 * (1 - 0.4 * u), z + v * 0.07], uv: [u, v], flex: v * 0.4 }
  })
  return b.build()
}

export function barbelGeometry() {
  const b = new Builder()
  for (const [x, z, len, out] of [[0.026, 0.03, 0.075, 1.0], [0.036, 0.05, 0.05, 0.8]] as const)
    for (const side of [-1, 1])
      b.grid(5, 10, PART.barbel, (u, v) => {
        const r = 0.0032 * (1 - v * 0.8)
        const a = u * Math.PI * 2
        return {
          p: [
            side * (x + len * out * v * (1 - 0.35 * v)) + Math.cos(a) * r,
            -0.018 - 0.016 * v + Math.sin(a) * r,
            z - 0.02 * Math.sin(v * 3) + len * 0.75 * v * v,
          ],
          uv: [u, v], flex: v * 0.35 * side,
        }
      })
  return b.build()
}
