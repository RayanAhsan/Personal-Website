import { clamp, lerp, seeded } from '@/lib/random'
import { bokashi, C, cartouche, plate, slip, TAU, type Ctx, type PrintMaker } from './kit'

interface Thing {
  kind: 'person' | 'bench' | 'potted plant'
  x: number
  y: number
  r: number
  turn: number
  colour: string
  found: number
}

const UMBRELLAS = [C.red, '#C98F45', C.teal, C.cream, C.clay]

/** Night rain, seen from straight above. The cane sweeps; what falls inside the sweep is named. */
export const cane: PrintMaker = (ctx) => {
  let w = 1
  let h = 1
  let u = 1
  let ground: HTMLCanvasElement
  let tile = 1
  let walked = 0
  let aim = 0
  let things: Thing[] = []
  const rnd = seeded(12)
  const drops = Array.from({ length: 34 }, () => ({ x: rnd(), y: rnd(), at: rnd() * 2 }))

  const spawn = (y: number, i: number): Thing => {
    const kind = i % 4 === 1 ? 'bench' : i % 4 === 3 ? 'potted plant' : 'person'
    const side = i % 2 ? 1 : -1
    return {
      kind, y, r: u * (kind === 'person' ? lerp(0.105, 0.135, rnd()) : kind === 'bench' ? 0.1 : 0.07),
      x: kind === 'person' ? w * lerp(0.26, 0.74, rnd()) : w * (0.5 + side * lerp(0.27, 0.31, rnd())),
      turn: rnd() * TAU, colour: UMBRELLAS[Math.floor(rnd() * UMBRELLAS.length)], found: 0,
    }
  }

  const umbrella = (c: Ctx, o: Thing, t: number) => {
    c.save()
    c.translate(o.x, o.y)
    c.rotate(o.turn + Math.sin(t * 0.8 + o.turn) * 0.05)
    const n = 16
    c.beginPath()
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU
      const b = ((i - 0.5) / n) * TAU
      if (i === 0) c.moveTo(o.r, 0)
      else c.quadraticCurveTo(Math.cos(b) * o.r * 0.955, Math.sin(b) * o.r * 0.955, Math.cos(a) * o.r, Math.sin(a) * o.r)
    }
    c.closePath()
    c.fillStyle = o.colour
    c.fill()
    // The pale ring of a janome, a snake's-eye umbrella.
    c.beginPath()
    c.arc(0, 0, o.r * 0.6, 0, TAU)
    c.arc(0, 0, o.r * 0.36, 0, TAU, true)
    c.fillStyle = o.colour === C.cream ? C.red : C.cream
    c.fill()
    c.strokeStyle = C.sumi
    c.lineWidth = 1.1
    c.beginPath()
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU
      c.moveTo(Math.cos(a) * o.r * 0.08, Math.sin(a) * o.r * 0.08)
      c.lineTo(Math.cos(a) * o.r, Math.sin(a) * o.r)
    }
    c.stroke()
    c.lineWidth = 2
    c.beginPath()
    c.arc(0, 0, o.r * 0.985, 0, TAU)
    c.stroke()
    c.fillStyle = C.sumi
    c.beginPath()
    c.arc(0, 0, o.r * 0.1, 0, TAU)
    c.fill()
    c.restore()
  }

  const bench = (c: Ctx, o: Thing) => {
    const bw = o.r * 0.95
    const bh = o.r * 2.5
    c.fillStyle = C.sumi
    c.fillRect(o.x - bw / 2 - 2, o.y - bh / 2 - 2, bw + 4, bh + 4)
    for (let i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? '#B98B5C' : '#A87849'
      c.fillRect(o.x - bw / 2 + (i * bw) / 4 + 1, o.y - bh / 2, bw / 4 - 2, bh)
    }
  }

  const plant = (c: Ctx, o: Thing) => {
    c.beginPath()
    c.arc(o.x, o.y, o.r * 0.62, 0, TAU)
    c.fillStyle = C.clay
    c.fill()
    c.strokeStyle = C.sumi
    c.lineWidth = 2
    c.stroke()
    for (let i = 0; i < 11; i++) {
      const a = o.turn + (i / 11) * TAU
      const l = o.r * (i % 2 ? 1.25 : 0.95)
      const nx = -Math.sin(a) * o.r * 0.22
      const ny = Math.cos(a) * o.r * 0.22
      c.beginPath()
      c.moveTo(o.x, o.y)
      c.quadraticCurveTo(o.x + Math.cos(a) * l * 0.5 + nx, o.y + Math.sin(a) * l * 0.5 + ny, o.x + Math.cos(a) * l, o.y + Math.sin(a) * l)
      c.quadraticCurveTo(o.x + Math.cos(a) * l * 0.5 - nx, o.y + Math.sin(a) * l * 0.5 - ny, o.x, o.y)
      c.fillStyle = i % 2 ? '#6F9272' : '#53786A'
      c.fill()
      c.lineWidth = 1.1
      c.stroke()
    }
  }

  return {
    resize(nw, nh) {
      w = nw
      h = nh
      u = Math.min(w, h * 0.85)
      tile = Math.ceil(h * 0.9)
      // Wet paving that repeats down the street.
      ground = plate(w, tile, (c) => {
        const r = seeded(4)
        c.fillStyle = '#1A4049'
        c.fillRect(0, 0, w, tile)
        const rows = Math.round(tile / (u * 0.085))
        const rh = tile / rows
        for (let i = 0; i < rows; i++) {
          let x = -r() * u * 0.12
          while (x < w) {
            const sw = u * lerp(0.1, 0.24, r())
            const tone = r()
            c.fillStyle = tone < 0.26 ? '#235661' : tone < 0.36 ? '#2F6B70' : tone < 0.7 ? '#1C4650' : '#173B44'
            c.beginPath()
            c.roundRect(x + 1.5, i * rh + 1.5, sw - 3, rh - 3, 3)
            c.fill()
            x += sw
          }
        }
        // Eaves along both sides of the street, tiled.
        const ew = w * 0.12
        for (const side of [0, 1]) {
          const x0 = side ? w - ew : 0
          c.fillStyle = '#0F2A31'
          c.fillRect(x0, 0, ew, tile)
          const n = Math.round(tile / (ew * 0.3))
          c.strokeStyle = '#3E6F72'
          c.lineWidth = 1.3
          c.beginPath()
          for (let i = 0; i < n; i++) {
            const y = (i / n) * tile
            c.moveTo(x0, y)
            c.lineTo(x0 + ew, y)
            for (let k = 0; k < 2; k++) {
              const cx = side ? x0 + ew * (0.22 + k * 0.42) : x0 + ew * (0.78 - k * 0.42)
              c.moveTo(cx + ew * 0.1, y + 1)
              c.arc(cx, y + 1, ew * 0.1, 0, Math.PI)
            }
          }
          c.stroke()
          c.fillStyle = '#0A1F25'
          c.fillRect(side ? x0 - 4 : x0 + ew, 0, 4, tile)
        }
      })
      things = Array.from({ length: 6 }, (_, i) => spawn(h * (0.02 + i * 0.24) - h * 0.35, i))
      things.forEach((o, i) => (o.y = h * (0.6 - i * 0.24)))
    },

    draw({ t, dt, at }) {
      const pace = h * 0.045
      walked += pace * dt
      ctx.drawImage(ground, 0, 0, ground.width, ground.height, 0, (walked % tile) - tile, w, tile)
      ctx.drawImage(ground, 0, 0, ground.width, ground.height, 0, walked % tile, w, tile)

      // Shop light spilling across the stones.
      for (const [x, y, r] of [[0.1, 0.24, 0.3], [0.92, 0.6, 0.34]] as const) {
        const g = ctx.createRadialGradient(x * w, y * h, 0, x * w, y * h, r * u)
        g.addColorStop(0, '#E7A45CAA')
        g.addColorStop(0.5, '#C2582F55')
        g.addColorStop(1, '#C2582F00')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, w, h)
      }

      const hand = { x: w * 0.6, y: h * 1.04 }
      const sweep = at ? Math.atan2(at.x * w - hand.x, hand.y - at.y * h) : Math.sin(t * 0.9) * 0.36 - 0.12
      aim += (clamp(sweep, -0.75, 0.62) - aim) * (1 - Math.exp(-dt * 6))
      const len = h * 0.43
      const tip = { x: hand.x + Math.sin(aim) * len, y: hand.y - Math.cos(aim) * len }
      const reach = h * 0.56
      const spread = 0.52

      for (const o of things) {
        o.y += pace * dt * (o.kind === 'person' ? 1.35 : 1)
        if (o.y - o.r > h * 1.02) Object.assign(o, spawn(Math.min(-o.r, ...things.map((q) => q.y)) - h * 0.24, Math.floor(rnd() * 4)))
        const d = Math.hypot(o.x - tip.x, o.y - tip.y)
        const a = Math.atan2(o.x - tip.x, tip.y - o.y)
        const inside = d < reach + o.r * 0.4 && Math.abs(Math.atan2(Math.sin(a - aim), Math.cos(a - aim))) < spread && o.y > o.r * 0.6
        o.found = clamp(o.found + (inside ? dt * 5 : -dt * 3))
      }

      // Sound going out from the tip, drawn as seigaiha, the overlapping arcs that stand for the sea.
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(tip.x, tip.y)
      ctx.arc(tip.x, tip.y, reach * 1.02, aim - Math.PI / 2 - spread, aim - Math.PI / 2 + spread)
      ctx.closePath()
      ctx.clip()
      ctx.fillStyle = '#F3E8CF1A'
      ctx.fillRect(0, 0, w, h)
      const gap = reach / 7
      for (let i = 0; i < 8; i++) {
        const r = ((i + ((t * 0.9) % 1)) * gap)
        const n = 3 + i
        ctx.strokeStyle = C.cream
        ctx.globalAlpha = Math.max(0, 1 - r / reach) * 0.85
        ctx.lineWidth = 1.5
        ctx.beginPath()
        for (let k = 0; k <= n; k++) {
          const a = aim - spread + ((k + (i % 2) * 0.5) / n) * spread * 2
          const x = tip.x + Math.sin(a) * r
          const y = tip.y - Math.cos(a) * r
          for (const s of [0.52, 0.34, 0.16]) {
            const rr = gap * s * 1.15
            ctx.moveTo(x - Math.cos(a) * rr, y - Math.sin(a) * rr)
            ctx.arc(x, y, rr, a - Math.PI, a)
          }
        }
        ctx.stroke()
      }
      ctx.restore()
      ctx.globalAlpha = 1

      for (const o of things) {
        if (o.y < -o.r * 2) continue
        ctx.fillStyle = '#0A1F2588'
        ctx.beginPath()
        ctx.ellipse(o.x + o.r * 0.22, o.y + o.r * 0.3, o.r, o.r, 0, 0, TAU)
        if (o.kind !== 'bench') ctx.fill()
        if (o.kind === 'person') umbrella(ctx, o, t)
        else if (o.kind === 'bench') bench(ctx, o)
        else plant(ctx, o)
      }

      // Rain, cut as straight knife lines, and the rings where it lands.
      ctx.strokeStyle = C.cream
      ctx.lineWidth = 1
      for (const d of drops) {
        const age = ((t + d.at) % 1.4) / 1.4
        const x = ((d.x * 7.3 + Math.floor((t + d.at) / 1.4) * 0.37) % 1) * w
        const y = ((d.y * 5.1 + Math.floor((t + d.at) / 1.4) * 0.61) % 1) * h
        ctx.globalAlpha = (1 - age) * 0.6
        ctx.beginPath()
        ctx.ellipse(x, y, age * u * 0.035, age * u * 0.035, 0, 0, TAU)
        ctx.stroke()
      }
      ctx.globalAlpha = 0.34
      ctx.beginPath()
      for (let i = 0; i < 46; i++) {
        const f = (i * 0.618) % 1
        const y = ((f * 3.7 + t * (1.5 + f)) % 1.3) * h - h * 0.15
        const x = ((i * 0.377) % 1.2) * w - y * 0.16
        ctx.moveTo(x, y)
        ctx.lineTo(x - h * 0.021, y + h * 0.13)
      }
      ctx.stroke()
      ctx.globalAlpha = 1

      // The cane: white, with its red foot.
      const at01 = (k: number) => [lerp(hand.x, tip.x, k), lerp(hand.y, tip.y, k)] as const
      const seg = (a: number, b: number, colour: string, lw: number) => {
        ctx.strokeStyle = colour
        ctx.lineWidth = lw
        ctx.beginPath()
        ctx.moveTo(...at01(a))
        ctx.lineTo(...at01(b))
        ctx.stroke()
      }
      ctx.lineCap = 'round'
      seg(0, 1, C.sumi, u * 0.03)
      seg(0, 0.995, C.cream, u * 0.021)
      ctx.lineCap = 'butt'
      seg(0.74, 0.96, C.red, u * 0.021)
      ctx.lineCap = 'round'

      for (const o of things) {
        if (o.found < 0.05) continue
        const s = o.r * lerp(1.7, 1.16, o.found)
        ctx.globalAlpha = o.found
        ctx.strokeStyle = C.cream
        ctx.lineWidth = 2
        ctx.beginPath()
        for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          ctx.moveTo(o.x + sx * s, o.y + sy * s * 0.5)
          ctx.lineTo(o.x + sx * s, o.y + sy * s)
          ctx.lineTo(o.x + sx * s * 0.5, o.y + sy * s)
        }
        ctx.stroke()
        const size = clamp(u * 0.032, 13, 18)
        ctx.font = `700 ${size}px "Zen Kaku Gothic New"`
        const tw = ctx.measureText(`${o.kind} ahead`).width + size * 1.5
        slip(ctx, clamp(o.x - tw / 2, 6, w - tw - 6), o.y - s - size * 2.3, `${o.kind} ahead`, size)
        ctx.globalAlpha = 1
      }

      bokashi(ctx, w, 0, h * 0.2, '#081A20', 0.9)
      cartouche(ctx, w - u * 0.045 - clamp(u * 0.044, 19, 28) * 1.7, u * 0.045, '夜雨', clamp(u * 0.044, 19, 28))
    },
  }
}
