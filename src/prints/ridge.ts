import { clamp, lerp, seeded } from '@/lib/random'
import { bokashi, C, cartouche, mist, slip, TAU, type PrintMaker } from './kit'

const bump = (x: number, at: number, w: number) => Math.exp(-(((x - at) / w) ** 2))
/** One heartbeat over 0..1: the P wave, the QRS spike and the T wave. */
const beat = (x: number) => 0.13 * bump(x, 0.2, 0.035) - 0.12 * bump(x, 0.355, 0.012) + bump(x, 0.4, 0.016) - 0.24 * bump(x, 0.447, 0.014) + 0.27 * bump(x, 0.66, 0.055)

const mix = (a: string, b: string, t: number) => {
  const p = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16)
  return `rgb(${[0, 1, 2].map((i) => Math.round(lerp(p(a, i), p(b, i), t))).join(' ')})`
}

/** Row upon row of the same heartbeat, inked from haze to shadow until it reads as mountains. */
export const ridge: PrintMaker = (ctx) => {
  let w = 1
  let h = 1
  let u = 1
  let phase = 0.35
  let rate = 68
  const rnd = seeded(31)
  const rows = Array.from({ length: 21 }, (_, i) => ({ i, off: rnd() * 0.12 + i * 0.055, k: lerp(0.72, 1.15, rnd()), seed: rnd() * 9 }))
  const TONES = ['#D9B28A', '#C79B7C', '#A9A98E', '#7FA08C', '#4D8279', '#2B6A6B', '#1C4A52', '#12333B']

  return {
    resize(nw, nh) {
      w = nw
      h = nh
      u = Math.min(w, h * 0.85)
    },
    draw({ dt, at }) {
      rate += ((at ? lerp(52, 128, at.x) : 68) - rate) * (1 - Math.exp(-dt * 3))
      phase += (dt * rate) / 60 / 3.4
      ctx.fillStyle = '#E7D3AC'
      ctx.fillRect(0, 0, w, h)
      bokashi(ctx, w, 0, h * 0.3, C.terracotta, 0.85)

      // The sun swells very slightly on every beat.
      const thump = Math.exp(-(((phase * 3.4) % 1) * 5))
      ctx.fillStyle = C.red
      ctx.beginPath()
      ctx.arc(w * 0.63, h * 0.27, u * (0.225 + thump * 0.006), 0, TAU)
      ctx.fill()
      mist(ctx, [[w * 0.3, h * 0.3, w * 0.42, h * 0.02], [w * 0.52, h * 0.322, w * 0.5, h * 0.018], [-w * 0.1, h * 0.2, w * 0.38, h * 0.016]], '#EFE0BF')

      const n = rows.length
      const step = Math.max(2, w / 260)
      for (const r of rows) {
        const d = r.i / (n - 1)
        const base = lerp(h * 0.4, h * 1.015, Math.pow(d, 1.12))
        const amp = h * lerp(0.13, 0.2, Math.sin(d * Math.PI)) * r.k
        const tone = d * (TONES.length - 1)
        const a = TONES[Math.floor(tone)]
        const b = TONES[Math.min(Math.floor(tone) + 1, TONES.length - 1)]
        ctx.beginPath()
        ctx.moveTo(-4, h + 4)
        for (let x = -4; x <= w + step; x += step) {
          const q = x / w
          // Fading the beat at the edges is what turns a trace into a mountain.
          const env = 0.1 + 0.9 * Math.exp(-(((q - 0.5 - 0.1 * Math.sin(r.i * 0.9)) / 0.3) ** 2))
          const s = q * 1.75 + r.off - phase * (0.55 + d * 0.45)
          const land = Math.sin(q * 9 + r.seed) * 0.045 + Math.sin(q * 21 + r.seed * 3) * 0.018 + 0.1 * env
          ctx.lineTo(x, base - amp * env * beat(s - Math.floor(s)) - amp * land)
        }
        ctx.lineTo(w + 6, h + 6)
        ctx.closePath()
        ctx.fillStyle = mix(a, b, tone % 1)
        ctx.fill()
        ctx.strokeStyle = d > 0.6 ? '#0C2026' : C.sumi
        ctx.lineWidth = lerp(0.9, 2, d)
        ctx.lineJoin = 'round'
        ctx.stroke()
        if (r.i === 6) mist(ctx, [[-w * 0.12, base - h * 0.03, w * 0.5, h * 0.017], [w * 0.08, base - h * 0.012, w * 0.4, h * 0.014]], '#EFE0BF')
        if (r.i === 11) mist(ctx, [[w * 0.62, base - h * 0.02, w * 0.5, h * 0.016]], '#D9D6BA')
      }
      const s = clamp(u * 0.028, 13, 16)
      slip(ctx, u * 0.045, h - s * 1.95 - u * 0.045, `${Math.round(rate)} beats a minute`, s)
      cartouche(ctx, u * 0.045, u * 0.045, '心拍', clamp(u * 0.044, 19, 28))
    },
  }
}
