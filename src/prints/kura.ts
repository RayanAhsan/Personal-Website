import { clamp, lerp, seeded } from '@/lib/random'
import { bokashi, C, cartouche, mist, plate, TAU, type Ctx, type PrintMaker } from './kit'

const START = [3, 5, 2, 4, 6]
const MOST = 6

/** A merchant's storehouse. The straw-wrapped barrels out front are the stock levels. */
export const kura: PrintMaker = (ctx) => {
  let w = 1
  let h = 1
  let u = 1
  let ground: HTMLCanvasElement
  let barrel: HTMLCanvasElement
  const want = [...START]
  const have: number[] = START.map(() => 0)
  let last = -1
  let idle = 0
  let turn = 0

  const floorY = () => h * 0.93
  const size = () => Math.min((w * 0.9) / START.length, (h * 0.6) / MOST)

  const paintBarrel = (c: Ctx, s: number) => {
    const bw = s * 0.9
    const bh = s * 0.94
    c.translate(s / 2, s)
    const body = new Path2D()
    body.moveTo(-bw * 0.43, 0)
    body.quadraticCurveTo(-bw * 0.54, -bh * 0.5, -bw * 0.46, -bh)
    body.lineTo(bw * 0.46, -bh)
    body.quadraticCurveTo(bw * 0.54, -bh * 0.5, bw * 0.43, 0)
    body.closePath()
    c.fillStyle = '#EFE0BC'
    c.fill(body)
    c.save()
    c.clip(body)
    // Straw matting
    const rnd = seeded(5)
    c.strokeStyle = '#C9AE7C'
    c.lineWidth = 1
    c.beginPath()
    for (let i = 0; i < 44; i++) {
      const x = lerp(-bw * 0.52, bw * 0.52, i / 43)
      c.moveTo(x, -bh * lerp(0.9, 1, rnd()))
      c.lineTo(x * 0.96, -bh * lerp(0, 0.1, rnd()))
    }
    c.stroke()
    c.fillStyle = '#B98B5C55'
    c.fillRect(bw * 0.27, -bh, bw * 0.3, bh)
    // Rope: two bands and a cross
    const rope = (x0: number, y0: number, x1: number, y1: number) => {
      c.strokeStyle = C.sumi
      c.lineWidth = s * 0.05
      c.beginPath()
      c.moveTo(x0, y0)
      c.lineTo(x1, y1)
      c.stroke()
      c.strokeStyle = '#D9BC83'
      c.lineWidth = s * 0.027
      c.stroke()
    }
    for (const y of [0.09, 0.2, 0.8, 0.91]) rope(-bw * 0.6, -bh * y, bw * 0.6, -bh * y)
    c.restore()
    // Label: a printed roundel on the matting
    c.beginPath()
    c.arc(0, -bh * 0.5, s * 0.215, 0, TAU)
    c.fillStyle = C.red
    c.fill()
    c.lineWidth = Math.max(1, s * 0.016)
    c.strokeStyle = C.sumi
    c.stroke()
    c.fillStyle = C.cream
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU - Math.PI / 2
      c.beginPath()
      c.ellipse(Math.cos(a) * s * 0.095, -bh * 0.5 + Math.sin(a) * s * 0.095, s * 0.062, s * 0.048, a, 0, TAU)
      c.fill()
    }
    c.strokeStyle = C.sumi
    c.lineWidth = Math.max(1.4, s * 0.026)
    c.lineJoin = 'round'
    c.stroke(body)
  }

  return {
    resize(nw, nh) {
      w = nw
      h = nh
      u = Math.min(w, h * 0.85)
      const s = size()
      barrel = plate(s, s * 1.02, (c) => paintBarrel(c, s))
      ground = plate(w, h, (c) => {
        const rnd = seeded(40)
        c.fillStyle = '#A9BFA9'
        c.fillRect(0, 0, w, h)
        bokashi(c, w, 0, h * 0.36, '#2B6A6B', 0.95)
        c.fillStyle = '#E8D9B4'
        c.beginPath()
        c.arc(w * 0.2, h * 0.21, u * 0.085, 0, TAU)
        c.fill()
        mist(c, [[w * 0.08, h * 0.235, w * 0.34, h * 0.015], [-w * 0.1, h * 0.255, w * 0.36, h * 0.013]], '#D5DCC4')
        // Hills behind the yard
        c.beginPath()
        c.moveTo(0, h * 0.5)
        for (let i = 0; i <= 40; i++) c.lineTo((i / 40) * w, h * (0.45 - 0.05 * Math.sin(i * 0.17 + 0.4) - 0.02 * Math.sin(i * 0.5)))
        c.lineTo(w, h)
        c.lineTo(0, h)
        c.fillStyle = '#6F8F7C'
        c.fill()
        c.strokeStyle = '#2B3A36'
        c.lineWidth = 1.6
        c.stroke()

        const base = h * 0.8
        const x0 = w * 0.3
        const x1 = w * 1.04
        const eave = h * 0.37
        const ridgeY = h * 0.17
        const mid = (x0 + x1) / 2
        // Gable wall, white plaster
        c.beginPath()
        c.moveTo(x0, base)
        c.lineTo(x0, eave)
        c.lineTo(mid, ridgeY + h * 0.02)
        c.lineTo(x1, eave)
        c.lineTo(x1, base)
        c.closePath()
        c.fillStyle = '#F3E8CF'
        c.fill()
        c.lineWidth = 2.6
        c.strokeStyle = C.sumi
        c.stroke()
        c.save()
        c.clip()
        // Namako wall: dark tiles set diagonally, with raised white joints.
        const top = h * 0.545
        c.fillStyle = '#3A4A48'
        c.fillRect(x0, top, x1 - x0, base - top)
        const g = u * 0.092
        c.strokeStyle = C.sumi
        const lattice = () => {
          c.beginPath()
          for (let k = -12; k < 30; k++) {
            c.moveTo(x0 + k * g, top)
            c.lineTo(x0 + k * g + (base - top), base)
            c.moveTo(x0 + k * g, top)
            c.lineTo(x0 + k * g - (base - top), base)
          }
          c.stroke()
        }
        c.save()
        c.beginPath()
        c.rect(x0, top, x1 - x0, base - top)
        c.clip()
        c.lineWidth = u * 0.023
        lattice()
        c.strokeStyle = '#F3E8CF'
        c.lineWidth = u * 0.0165
        lattice()
        c.restore()
        c.fillStyle = '#F3E8CF'
        c.fillRect(x0, top - u * 0.012, x1 - x0, u * 0.024)
        c.strokeStyle = C.sumi
        c.lineWidth = 1.6
        c.strokeRect(x0 - 5, top - u * 0.012, x1 - x0 + 10, u * 0.024)
        c.restore()
        // Shuttered window, and the house crest above it
        const wx = mid - u * 0.07
        c.fillStyle = C.sumi
        c.fillRect(wx - 3, h * 0.42 - 3, u * 0.14 + 6, u * 0.1 + 6)
        c.fillStyle = '#2B3A36'
        c.fillRect(wx, h * 0.42, u * 0.14, u * 0.1)
        c.fillStyle = '#EFE0BC'
        for (let i = 0; i < 5; i++) c.fillRect(wx + u * 0.014 + i * u * 0.026, h * 0.42, u * 0.009, u * 0.1)
        for (const sgn of [-1, 1]) {
          const px = sgn < 0 ? wx - u * 0.082 : wx + u * 0.145
          c.fillStyle = '#EADFC5'
          c.fillRect(px, h * 0.42 - u * 0.008, u * 0.077, u * 0.116)
          c.strokeStyle = C.sumi
          c.lineWidth = 1.8
          c.strokeRect(px, h * 0.42 - u * 0.008, u * 0.077, u * 0.116)
          c.strokeRect(px + u * 0.012, h * 0.42 + u * 0.004, u * 0.053, u * 0.092)
        }
        c.fillStyle = C.sumi
        c.beginPath()
        c.arc(mid, h * 0.325, u * 0.05, 0, TAU)
        c.fill()
        c.strokeStyle = '#F3E8CF'
        c.lineWidth = u * 0.008
        for (const r of [0.036, 0.02]) {
          c.beginPath()
          c.arc(mid, h * 0.325, u * r, 0, TAU)
          c.stroke()
        }
        // Tiled gable roof
        for (const sgn of [-1, 1]) {
          const ex = sgn < 0 ? x0 - w * 0.075 : x1 + w * 0.075
          const ey = eave + h * 0.032
          const n = 13
          c.beginPath()
          c.moveTo(mid, ridgeY - h * 0.022)
          c.lineTo(ex, ey - h * 0.018)
          c.lineTo(ex, ey + h * 0.02)
          c.lineTo(mid, ridgeY + h * 0.026)
          c.closePath()
          c.fillStyle = '#33474A'
          c.fill()
          c.strokeStyle = C.sumi
          c.lineWidth = 2.6
          c.stroke()
          for (let i = 0; i <= n; i++) {
            const k = i / n
            const x = lerp(mid, ex, k)
            const y = lerp(ridgeY + h * 0.004, ey + h * 0.001, k)
            c.beginPath()
            c.arc(x, y, u * 0.0155, 0, TAU)
            c.fillStyle = i % 2 ? '#5E7A78' : '#4A6466'
            c.fill()
            c.lineWidth = 1.5
            c.stroke()
          }
        }
        c.fillStyle = '#33474A'
        c.beginPath()
        c.roundRect(mid - u * 0.045, ridgeY - h * 0.05, u * 0.09, h * 0.048, 5)
        c.fill()
        c.lineWidth = 2.4
        c.stroke()

        // Pine leaning in from the left
        c.strokeStyle = '#3A2A22'
        c.lineCap = 'round'
        c.lineWidth = u * 0.026
        c.beginPath()
        c.moveTo(w * 0.1, base + h * 0.02)
        c.bezierCurveTo(w * 0.17, h * 0.7, w * 0.03, h * 0.6, w * 0.13, h * 0.47)
        c.stroke()
        for (const [px, py, pw] of [[0.12, 0.455, 0.17], [0.02, 0.535, 0.15], [0.19, 0.555, 0.13], [0.05, 0.64, 0.16]] as const) {
          const pad = new Path2D()
          for (let i = 0; i < 7; i++) {
            const x = w * px + (i / 6 - 0.5) * u * pw * 1.6
            const rr = u * 0.03 * (1 - Math.abs(i / 6 - 0.5) * 0.9) + u * 0.012
            pad.moveTo(x + rr, h * py)
            pad.arc(x, h * py - Math.sin((i / 6) * Math.PI) * u * 0.016, rr, 0, TAU)
          }
          c.strokeStyle = C.sumi
          c.lineWidth = 3
          c.stroke(pad)
          c.fillStyle = '#3F6654'
          c.fill(pad)
          c.strokeStyle = '#86A585'
          c.lineWidth = 1.2
          c.beginPath()
          for (let i = 0; i < 22; i++) {
            const x = w * px + (rnd() - 0.5) * u * pw * 1.5
            const y = h * py - u * 0.018 + rnd() * u * 0.03
            c.moveTo(x, y)
            c.lineTo(x + (rnd() - 0.5) * u * 0.02, y - u * 0.012)
          }
          c.stroke()
        }
        // Yard
        c.fillStyle = '#C9A877'
        c.fillRect(0, base, w, h - base)
        c.fillStyle = C.sumi
        c.fillRect(0, base - 1, w, 2.4)
        bokashi(c, w, h, base, '#8D6449', 0.75)
        c.strokeStyle = '#8D6449'
        c.lineWidth = 1.2
        c.beginPath()
        for (let i = 0; i < 40; i++) {
          const x = rnd() * w
          const y = lerp(base + 6, h, rnd())
          c.moveTo(x, y)
          c.lineTo(x + u * lerp(0.01, 0.05, rnd()), y)
        }
        c.stroke()
      })
    },

    tap(x) {
      const i = Math.floor(clamp((x * w - (w - size() * START.length) / 2) / size(), 0, START.length - 0.01))
      want[i] = want[i] >= MOST ? 1 : want[i] + 1
      last = i
    },

    draw({ dt, at }) {
      const s = size()
      const left = (w - s * START.length) / 2
      const i = at ? Math.floor((at.x * w - left) / s) : -1
      if (at && i >= 0 && i < START.length) {
        idle = 0
        // Raise the pointer and the stock follows it up.
        if (i !== last || at.y > 0.3) want[i] = clamp(Math.round((floorY() - at.y * h) / s + 0.5), 1, MOST)
        last = i
      } else {
        idle += dt
        if (idle > 2.4) {
          idle = 0
          const k = (turn * 2 + 1) % START.length
          want[k] = 1 + ((want[k] + 2 + (turn % 2)) % MOST)
          turn++
        }
      }
      ctx.drawImage(ground, 0, 0, w, h)
      const fy = floorY()
      ctx.fillStyle = '#4E382655'
      START.forEach((_, k) => {
        ctx.beginPath()
        ctx.ellipse(left + s * (k + 0.56), fy, s * 0.52, s * 0.09, 0, 0, TAU)
        ctx.fill()
      })
      START.forEach((_, k) => {
        have[k] += clamp(want[k] - have[k], -dt * 9, dt * 5.5)
        const full = Math.floor(have[k] + 1e-6)
        const part = have[k] - full
        for (let j = 0; j < full; j++) ctx.drawImage(barrel, left + k * s, fy - (j + 1) * s * 0.955, s, s * 1.02)
        if (part > 0.01) {
          // Barrels are lowered in, never bounced.
          const drop = Math.pow(1 - part, 2) * s * 1.6
          ctx.globalAlpha = clamp(part * 2.4)
          ctx.drawImage(barrel, left + k * s, fy - (full + 1) * s * 0.955 - drop, s, s * 1.02)
          ctx.globalAlpha = 1
        }
      })
      cartouche(ctx, u * 0.045, u * 0.045, '蔵', clamp(u * 0.05, 21, 30))
    },
  }
}
