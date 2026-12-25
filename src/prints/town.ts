import { clamp, lerp, seeded } from '@/lib/random'
import { C, cartouche, plate, slip, TAU, type PrintMaker } from './kit'

interface Crossing {
  x: number
  y: number
  to: { n: number; cost: number }[]
}

/** Min-heap of [priority, node]. */
class Heap {
  private readonly a: [number, number][] = []
  get size() {
    return this.a.length
  }
  push(p: number, n: number) {
    const { a } = this
    let i = a.push([p, n]) - 1
    while (i > 0) {
      const up = (i - 1) >> 1
      if (a[up][0] <= a[i][0]) break
      ;[a[up], a[i]] = [a[i], a[up]]
      i = up
    }
  }
  pop() {
    const { a } = this
    const top = a[0]
    const last = a.pop()!
    if (a.length) {
      a[0] = last
      for (let i = 0; ; ) {
        const l = i * 2 + 1
        const r = l + 1
        let m = i
        if (l < a.length && a[l][0] < a[m][0]) m = l
        if (r < a.length && a[r][0] < a[m][0]) m = r
        if (m === i) break
        ;[a[m], a[i]] = [a[i], a[m]]
        i = m
      }
    }
    return top[1]
  }
}

/** One search, advanced a few crossings at a time so it can be watched. `weight` 0 makes it Dijkstra. */
class Search {
  readonly from = new Map<number, number>()
  readonly looked: number[] = []
  private readonly cost = new Map<number, number>()
  private readonly closed = new Set<number>()
  private readonly heap = new Heap()
  done = false
  route: number[] = []

  constructor(private readonly map: Crossing[], start: number, private readonly goal: number, private readonly weight = 1) {
    this.cost.set(start, 0)
    this.heap.push(0, start)
  }

  step() {
    while (this.heap.size && !this.done) {
      const n = this.heap.pop()
      if (this.closed.has(n)) continue
      this.closed.add(n)
      this.looked.push(n)
      if (n === this.goal) {
        this.done = true
        for (let k: number | undefined = n; k !== undefined; k = this.from.get(k)) this.route.unshift(k)
        return
      }
      const g = this.map[this.goal]
      for (const e of this.map[n].to) {
        const c = this.cost.get(n)! + e.cost
        if (c >= (this.cost.get(e.n) ?? Infinity)) continue
        this.cost.set(e.n, c)
        this.from.set(e.n, n)
        this.heap.push(c + this.weight * Math.hypot(this.map[e.n].x - g.x, this.map[e.n].y - g.y), e.n)
      }
      return
    }
    this.done = true
  }

  run() {
    while (!this.done) this.step()
    return this
  }
}

/** A walled town in the manner of an Edo ward map, and a courier who has to cross it. */
export const town: PrintMaker = (ctx) => {
  let w = 1
  let h = 1
  let u = 1
  let map: Crossing[] = []
  let ground: HTMLCanvasElement
  let stain: HTMLCanvasElement
  let sctx: CanvasRenderingContext2D
  let start = 0
  let goal = 0
  let search: Search
  let plain = 0
  let drawn = 0
  let rest = 0
  let owed = 0
  let turn = 0
  const river = (y: number) => w * (0.6 + 0.1 * Math.sin((y / h) * 4.2 + 0.6) + 0.03 * Math.sin((y / h) * 11))

  const nearest = (x: number, y: number) => {
    let best = 0
    let d = Infinity
    map.forEach((c, i) => {
      const q = Math.hypot(c.x - x, c.y - y)
      if (c.to.length && q < d) [d, best] = [q, i]
    })
    return best
  }

  const send = (to: number) => {
    if (to === start) return
    goal = to
    search = new Search(map, start, goal)
    plain = new Search(map, start, goal, 0).run().looked.length
    drawn = 0
    rest = 0
    owed = 0
    sctx.clearRect(0, 0, w, h)
  }

  return {
    resize(nw, nh) {
      w = nw
      h = nh
      u = Math.min(w, h * 0.85)
      const rnd = seeded(58)
      const cols = Math.max(13, Math.round(w / (u * 0.054)))
      const rows = Math.round(h / (u * 0.054))
      const gx = (w * 1.04) / (cols - 1)
      const gy = (h * 1.04) / (rows - 1)
      const id = (c: number, r: number) => r * cols + c
      map = Array.from({ length: cols * rows }, (_, i) => {
        const c = i % cols
        const r = Math.floor(i / cols)
        const bend = Math.sin((r / rows) * 5 + c * 0.12) * gx * 0.7
        return { x: c * gx - w * 0.02 + bend + lerp(-0.16, 0.16, rnd()) * gx, y: r * gy - h * 0.02 + Math.sin((c / cols) * 4 + r * 0.1) * gy * 0.8 + lerp(-0.16, 0.16, rnd()) * gy, to: [] }
      })
      const bridges = new Set([Math.round(rows * 0.2), Math.round(rows * 0.52), Math.round(rows * 0.8)])
      const wide = (c: number, r: number, along: 'x' | 'y') => (along === 'x' ? bridges.has(r) : c === Math.round(cols * 0.3) || c === Math.round(cols * 0.82))
      const join = (a: number, b: number, quick: boolean) => {
        const A = map[a]
        const B = map[b]
        const cost = Math.hypot(A.x - B.x, A.y - B.y) * (quick ? 1 : 1.55)
        A.to.push({ n: b, cost })
        B.to.push({ n: a, cost })
      }
      const roads: [number, number, boolean][] = []
      const wet = (i: number) => Math.abs(map[i].x - river(map[i].y)) < u * 0.048
      for (let r = 0; r < rows; r++)
        for (let c = 0; c < cols; c++) {
          const a = id(c, r)
          for (const [b, along] of [[c + 1 < cols ? id(c + 1, r) : -1, 'x'], [r + 1 < rows ? id(c, r + 1) : -1, 'y']] as [number, 'x' | 'y'][]) {
            if (b < 0) continue
            const quick = wide(c, r, along)
            const crosses = (map[a].x - river(map[a].y)) * (map[b].x - river(map[b].y)) < 0 || wet(a) || wet(b)
            if (crosses && !(along === 'x' && bridges.has(r))) continue
            if (!quick && !crosses && rnd() < 0.2) continue
            roads.push([a, b, quick])
            join(a, b, quick)
          }
        }

      ground = plate(w, h, (c) => {
        // Streets are the paper itself, stained yellow; the wards are laid on top.
        c.fillStyle = '#DDB97A'
        c.fillRect(0, 0, w, h)
        const linked = new Set(roads.map(([a, b]) => `${a}-${b}`))
        const corner = (i: number, cx: number, cy: number, k: number) => [lerp(map[i].x, cx, k), lerp(map[i].y, cy, k)] as const
        for (let r = 0; r < rows - 1; r++)
          for (let q = 0; q < cols - 1; q++) {
            const ids = [id(q, r), id(q + 1, r), id(q + 1, r + 1), id(q, r + 1)]
            const cx = ids.reduce((s, i) => s + map[i].x, 0) / 4
            const cy = ids.reduce((s, i) => s + map[i].y, 0) / 4
            const tone = rnd()
            const park = Math.hypot(cx - w * 0.2, cy - h * 0.72) < u * 0.13 || Math.hypot(cx - w * 0.88, cy - h * 0.3) < u * 0.09
            const castle = Math.hypot(cx - w * 0.3, cy - h * 0.34) < u * 0.1
            c.fillStyle = park ? '#6F8F6C' : castle ? '#F3E8CF' : tone < 0.1 ? C.red : tone < 0.24 ? '#B9B49A' : tone < 0.34 ? '#CA8769' : '#EFE2C4'
            // Where a street was left out, the ward swallows it.
            const open = [linked.has(`${ids[0]}-${ids[1]}`), linked.has(`${ids[1]}-${ids[2]}`), linked.has(`${ids[3]}-${ids[2]}`), linked.has(`${ids[0]}-${ids[3]}`)]
            const kTop = open[0] ? 0.125 : 0
            const kRight = open[1] ? 0.125 : 0
            const kBottom = open[2] ? 0.125 : 0
            const kLeft = open[3] ? 0.125 : 0
            const pt = (i: number, kx: number, ky: number) => {
              const [x] = corner(ids[i], cx, cy, kx * 1.9)
              const [, y] = corner(ids[i], cx, cy, ky * 1.9)
              return [x, y] as const
            }
            c.beginPath()
            c.moveTo(...pt(0, kLeft, kTop))
            c.lineTo(...pt(1, kRight, kTop))
            c.lineTo(...pt(2, kRight, kBottom))
            c.lineTo(...pt(3, kLeft, kBottom))
            c.closePath()
            c.fill()
            c.strokeStyle = C.sumi
            c.lineWidth = 1
            c.stroke()
            if (park && rnd() < 0.8) {
              c.strokeStyle = '#2F4B40'
              c.beginPath()
              c.arc(cx, cy, u * 0.009, Math.PI, 0)
              c.moveTo(cx + u * 0.013, cy + u * 0.008)
              c.arc(cx + u * 0.005, cy + u * 0.008, u * 0.008, 0, Math.PI, true)
              c.stroke()
            } else if (!castle && rnd() < 0.5) {
              // Names on the wards, written too small to read.
              c.strokeStyle = tone < 0.1 ? C.cream : '#51493C'
              c.lineWidth = 1.1
              for (let k = 0; k < 2 + rnd() * 2; k++) {
                c.beginPath()
                c.moveTo(cx - u * 0.003 + rnd() * u * 0.004, cy - u * 0.009 + k * u * 0.0065)
                c.lineTo(cx + u * 0.004, cy - u * 0.009 + k * u * 0.0065 + rnd() * 1.5)
                c.stroke()
              }
            }
          }
        // River, with its current drawn in.
        const bank = (off: number) => Array.from({ length: 50 }, (_, i) => [river((i / 49) * h) + off, (i / 49) * h] as const)
        c.beginPath()
        bank(-u * 0.042).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
        bank(u * 0.042).reverse().forEach(([x, y]) => c.lineTo(x, y))
        c.closePath()
        c.fillStyle = '#2B6A6B'
        c.fill()
        c.strokeStyle = C.sumi
        c.lineWidth = 2
        c.stroke()
        c.strokeStyle = '#8DB5A6'
        c.lineWidth = 1.3
        for (const off of [-0.024, -0.008, 0.009, 0.026]) {
          c.setLineDash([u * lerp(0.03, 0.1, rnd()), u * 0.03])
          c.beginPath()
          bank(off * u).forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
          c.stroke()
        }
        c.setLineDash([])
        for (const [a, b, quick] of roads) {
          if (!quick) continue
          const crosses = (map[a].x - river(map[a].y)) * (map[b].x - river(map[b].y)) < 0 || wet(a) || wet(b)
          if (!crosses) continue
          c.strokeStyle = C.sumi
          c.lineWidth = u * 0.026
          c.beginPath()
          c.moveTo(map[a].x, map[a].y)
          c.lineTo(map[b].x, map[b].y)
          c.stroke()
          c.strokeStyle = '#DDB97A'
          c.lineWidth = u * 0.019
          c.stroke()
        }
        // Castle moat
        c.strokeStyle = '#2B6A6B'
        c.lineWidth = u * 0.017
        c.beginPath()
        for (let i = 0; i <= 8; i++) {
          const a = (i / 8) * TAU + 0.39
          const r = u * 0.108
          c[i ? 'lineTo' : 'moveTo'](w * 0.3 + Math.cos(a) * r, h * 0.34 + Math.sin(a) * r)
        }
        c.closePath()
        c.stroke()
        c.fillStyle = C.sumi
        c.fillRect(w * 0.3 - u * 0.03, h * 0.34 - u * 0.012, u * 0.06, u * 0.028)
        c.beginPath()
        c.moveTo(w * 0.3 - u * 0.045, h * 0.34 - u * 0.01)
        c.quadraticCurveTo(w * 0.3 - u * 0.02, h * 0.34 - u * 0.02, w * 0.3, h * 0.34 - u * 0.045)
        c.quadraticCurveTo(w * 0.3 + u * 0.02, h * 0.34 - u * 0.02, w * 0.3 + u * 0.045, h * 0.34 - u * 0.01)
        c.fill()
      })
      stain = plate(w, h, () => undefined)
      sctx = stain.getContext('2d')!
      start = nearest(w * 0.13, h * 0.88)
      send(nearest(w * 0.86, h * 0.16))
    },

    tap(x, y) {
      send(nearest(x * w, y * h))
    },

    draw({ t, dt }) {
      ctx.drawImage(ground, 0, 0, w, h)
      // Ink spreads along every street the search has looked down.
      owed += dt * clamp(map.length * 0.16, 40, 130)
      while (owed > 1 && !search.done) {
        owed--
        search.step()
        const n = search.looked[search.looked.length - 1]
        const back = search.from.get(n)
        const c = map[n]
        sctx.strokeStyle = sctx.fillStyle = '#143C46'
        sctx.globalAlpha = 0.85
        sctx.lineWidth = u * 0.0075
        sctx.lineCap = 'round'
        if (back !== undefined) {
          sctx.beginPath()
          sctx.moveTo(map[back].x, map[back].y)
          sctx.lineTo(c.x, c.y)
          sctx.stroke()
        }
        sctx.beginPath()
        sctx.arc(c.x, c.y, u * 0.0075, 0, TAU)
        sctx.fill()
      }
      ctx.drawImage(stain, 0, 0, w, h)

      const r = search.route
      if (search.done && r.length) {
        drawn = Math.min(drawn + dt * 0.9, 1)
        rest += dt
        const upto = drawn * (r.length - 1)
        const line = () => {
          ctx.beginPath()
          ctx.moveTo(map[r[0]].x, map[r[0]].y)
          for (let i = 1; i <= Math.floor(upto); i++) ctx.lineTo(map[r[i]].x, map[r[i]].y)
          const i = Math.floor(upto)
          if (i < r.length - 1) ctx.lineTo(lerp(map[r[i]].x, map[r[i + 1]].x, upto % 1), lerp(map[r[i]].y, map[r[i + 1]].y, upto % 1))
          ctx.stroke()
        }
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.strokeStyle = C.cream
        ctx.lineWidth = u * 0.023
        line()
        ctx.strokeStyle = C.red
        ctx.lineWidth = u * 0.0135
        line()
      }

      const flag = (n: number, colour: string, lift: number) => {
        const { x, y } = map[n]
        ctx.strokeStyle = C.sumi
        ctx.lineWidth = 2.4
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(x, y - u * 0.1 - lift)
        ctx.stroke()
        ctx.fillStyle = colour
        ctx.beginPath()
        const f = Math.sin(t * 2.2 + n) * u * 0.004
        ctx.moveTo(x, y - u * 0.1 - lift)
        ctx.quadraticCurveTo(x + u * 0.025, y - u * 0.104 - lift + f, x + u * 0.05, y - u * 0.098 - lift - f)
        ctx.lineTo(x + u * 0.05, y - u * 0.052 - lift - f)
        ctx.quadraticCurveTo(x + u * 0.025, y - u * 0.058 - lift + f, x, y - u * 0.054 - lift)
        ctx.closePath()
        ctx.fill()
        ctx.lineWidth = 1.6
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, u * 0.012, 0, TAU)
        ctx.fill()
        ctx.stroke()
      }
      flag(start, C.cream, 0)
      flag(goal, C.red, 0)

      const fs = clamp(u * 0.028, 13, 16)
      const pad = u * 0.045
      slip(ctx, pad, h - pad - fs * 1.95, search.done ? `Dijkstra would have looked at ${plain}` : 'searching', fs, { fill: C.cream })
      slip(ctx, pad, h - pad - fs * 3.95, `A* looked at ${search.looked.length} crossings`, fs, { fill: C.cream })
      cartouche(ctx, pad, pad, '最短経路', clamp(u * 0.044, 19, 28))

      if (search.done && rest > 5.5) {
        const spots = [[0.8, 0.86], [0.16, 0.12], [0.9, 0.5], [0.42, 0.62], [0.86, 0.14]]
        const s = spots[turn++ % spots.length]
        start = goal
        send(nearest(s[0] * w, s[1] * h))
      }
    },
  }
}
