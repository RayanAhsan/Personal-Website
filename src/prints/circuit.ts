import { Curve, type Pt } from '@/gl/art/curve'
import { clamp, lerp, seeded, smooth } from '@/lib/random'
import { bokashi, C, cartouche, plate, TAU, type Ctx, type PrintMaker } from './kit'

/**
 * Real questions from the project's evaluation set, with the three passages (of 33)
 * that share the most distinctive words with each one. The project itself ranks
 * passages by dense embeddings in FAISS.
 */
const QUESTIONS: { ask: string; answer: string; near: number[] }[] = [
  { ask: 'What engine configuration replaced the V10s in 2006?', answer: 'V8', near: [10, 32, 31] },
  { ask: 'What year were grooved tyres introduced?', answer: '1998', near: [19, 17, 18] },
  { ask: 'Which metal alloy, along with beryllium, was used to reduce engine weight?', answer: 'Titanium', near: [8, 15, 13] },
  { ask: 'When was the first Formula 1 World Championship held?', answer: '1950', near: [2, 0, 4] },
  { ask: 'What type of gearboxes do modern Formula 1 cars use?', answer: 'Semi-automatic', near: [12, 25, 31] },
]
const PASSAGES = 33

const LAP: Pt[] = [
  [0.2, 0.86], [0.13, 0.7], [0.15, 0.5], [0.1, 0.32], [0.2, 0.2], [0.36, 0.23], [0.44, 0.15], [0.62, 0.13], [0.82, 0.17], [0.89, 0.31],
  [0.8, 0.42], [0.85, 0.55], [0.9, 0.7], [0.82, 0.84], [0.64, 0.87], [0.55, 0.8], [0.42, 0.79], [0.35, 0.88], [0.2, 0.86],
]

/** A lap brushed in one go, hung with the passages the model can read. */
export const circuit: PrintMaker = (ctx) => {
  let w = 1
  let h = 1
  let u = 1
  let track: Curve
  let ground: HTMLCanvasElement
  let homes: { x: number; y: number; a: number }[] = []
  let n = 0
  let clock = 0
  let lap = 0

  const slipOf = (c: Ctx, sw: number, sh: number, lit: boolean, seed: number) => {
    c.fillStyle = '#5E281888'
    c.fillRect(-sw / 2 + 3, -sh / 2 + 4, sw, sh)
    c.fillStyle = lit ? '#FBF1DC' : '#E3CFA6'
    c.fillRect(-sw / 2, -sh / 2, sw, sh)
    c.strokeStyle = C.sumi
    c.lineWidth = 1.4
    c.strokeRect(-sw / 2, -sh / 2, sw, sh)
    c.fillStyle = lit ? C.red : C.sumi
    c.beginPath()
    c.arc(0, -sh / 2 + sw * 0.26, sw * 0.075, 0, TAU)
    c.fill()
    const rnd = seeded(seed + 3)
    c.strokeStyle = lit ? C.sumi : '#6E5C46'
    c.lineWidth = Math.max(1, sw * 0.055)
    c.beginPath()
    for (let k = 0; k < 3; k++) {
      const x = lerp(sw * 0.27, -sw * 0.27, k / 2)
      let y = -sh / 2 + sw * 0.55
      const end = sh / 2 - sw * lerp(0.25, k === 2 ? 1 : 0.4, rnd())
      while (y < end) {
        const l = sw * lerp(0.1, 0.34, rnd())
        c.moveTo(x, y)
        c.lineTo(x, Math.min(y + l, end))
        y += l + sw * 0.13
      }
    }
    c.stroke()
  }

  const car = (c: Ctx, s: number) => {
    c.fillStyle = C.sumi
    for (const [x, y] of [[-0.62, -0.42], [-0.62, 0.42], [0.55, -0.4], [0.55, 0.4]]) c.fillRect((x - 0.17) * s, (y - 0.11) * s, 0.34 * s, 0.22 * s)
    c.fillRect(-1.02 * s, -0.42 * s, 0.2 * s, 0.84 * s)
    c.fillStyle = C.cream
    c.beginPath()
    c.moveTo(1.15 * s, 0)
    c.quadraticCurveTo(0.6 * s, -0.15 * s, 0.1 * s, -0.17 * s)
    c.lineTo(-0.2 * s, -0.33 * s)
    c.lineTo(-0.75 * s, -0.24 * s)
    c.lineTo(-0.9 * s, -0.1 * s)
    c.lineTo(-0.9 * s, 0.1 * s)
    c.lineTo(-0.75 * s, 0.24 * s)
    c.lineTo(-0.2 * s, 0.33 * s)
    c.lineTo(0.1 * s, 0.17 * s)
    c.quadraticCurveTo(0.6 * s, 0.15 * s, 1.15 * s, 0)
    c.fill()
    c.strokeStyle = C.sumi
    c.lineWidth = Math.max(1, s * 0.09)
    c.stroke()
    c.fillStyle = C.sumi
    c.fillRect(1.0 * s, -0.42 * s, 0.15 * s, 0.84 * s)
    c.beginPath()
    c.arc(-0.1 * s, 0, 0.11 * s, 0, TAU)
    c.fill()
  }

  const wrap = (text: string, max: number) => {
    const rows: string[] = []
    let row = ''
    for (const word of text.split(' ')) {
      const next = row ? `${row} ${word}` : word
      if (ctx.measureText(next).width > max && row) {
        rows.push(row)
        row = word
      } else row = next
    }
    return [...rows, row]
  }

  return {
    resize(nw, nh) {
      w = nw
      h = nh
      u = Math.min(w, h * 0.85)
      track = new Curve(LAP.map(([x, y]) => [x * w, y * h]))
      ground = plate(w, h, (c) => {
        c.fillStyle = '#C66343'
        c.fillRect(0, 0, w, h)
        bokashi(c, w, 0, h * 0.32, '#8A3A26', 0.95)
        bokashi(c, w, h, h * 0.8, '#9C4530', 0.8)
        // One loaded brush: many hairs, some of which run dry before the lap is over.
        const rnd = seeded(9)
        const hairs = 46
        const width = u * 0.085
        c.lineCap = 'round'
        for (let i = 0; i < hairs; i++) {
          const o = ((i + 0.5) / hairs - 0.5) * width
          const dry = lerp(0.2, 1.05, rnd()) - Math.abs(o / width) * 0.35
          c.strokeStyle = rnd() < 0.86 ? C.sumi : '#34332D'
          c.lineWidth = (width / hairs) * lerp(1.1, 2.3, rnd())
          c.beginPath()
          let on = false
          for (let k = 0; k <= 340; k++) {
            const t = k / 340
            const [x, y] = track.at(t)
            const a = track.angle(t) + Math.PI / 2
            const load = t < dry || Math.sin(t * 90 + i * 1.7) + Math.sin(t * 41 + i * 5.1) > lerp(-1.7, 0.9, clamp((t - dry) * 1.7))
            const p: Pt = [x + Math.cos(a) * o, y + Math.sin(a) * o]
            if (load && on) c.lineTo(p[0], p[1])
            else c.moveTo(p[0], p[1])
            on = load
          }
          c.stroke()
        }
        // Start line
        const [sx, sy] = track.at(0.985)
        c.save()
        c.translate(sx, sy)
        c.rotate(track.angle(0.985))
        const q = width / 6
        for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) {
          c.fillStyle = (i + k) % 2 ? C.cream : C.sumi
          c.fillRect((k - 1) * q, -width / 2 + i * q, q, q)
        }
        c.restore()
      })
      homes = Array.from({ length: PASSAGES }, (_, i) => {
        const t = (i + 0.5) / PASSAGES
        const [x, y] = track.at(t)
        const a = track.angle(t) - Math.PI / 2
        const out = u * 0.088
        return { x: x + Math.cos(a) * out, y: y + Math.sin(a) * out, a: Math.sin(i * 2.4) * 0.1 }
      })
      // Nudge neighbours apart where the lap folds in on itself.
      for (let pass = 0; pass < 40; pass++)
        for (const p of homes) {
          for (const o of homes) {
            const dx = (p.x - o.x) / (u * 0.046)
            const dy = (p.y - o.y) / (u * 0.1)
            const d = Math.hypot(dx, dy)
            if (p === o || d >= 1) continue
            p.x += (dx / (d || 1)) * u * 0.004 + u * 0.001
            p.y += (dy / (d || 1)) * u * 0.004
          }
          p.x = clamp(p.x, u * 0.03, w - u * 0.03)
          p.y = clamp(p.y, u * 0.055, h - u * 0.055)
        }
    },

    tap() {
      n = (n + 1) % QUESTIONS.length
      clock = 0
    },

    draw({ t, dt }) {
      clock += dt
      if (clock > 8.5) {
        n = (n + 1) % QUESTIONS.length
        clock = 0
      }
      const q = QUESTIONS[n]
      const out = smooth(0.7, 1.7, clock) * (1 - smooth(7.7, 8.4, clock))
      ctx.drawImage(ground, 0, 0, w, h)

      lap = (lap + dt * 0.085 * (1 + 0.35 * Math.sin(lap * TAU * 3))) % 1
      const [cx, cy] = track.at(lap)
      ctx.save()
      ctx.translate(cx, cy)
      ctx.rotate(track.angle(lap))
      car(ctx, u * 0.032)
      ctx.restore()

      const sw = u * 0.036
      const sh = u * 0.088
      homes.forEach((p, i) => {
        if (q.near.includes(i) && out > 0) return
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.a + Math.sin(t * 1.3 + i) * 0.045)
        slipOf(ctx, sw, sh, false, i)
        ctx.restore()
      })

      // The question, set on the infield.
      const qs = clamp(u * 0.043, 18, 32)
      ctx.font = `400 ${qs}px Gloock`
      ctx.textAlign = 'center'
      ctx.fillStyle = C.cream
      const rows = wrap(q.ask, w * 0.5)
      const top = h * 0.32
      ctx.globalAlpha = smooth(0, 0.5, clock) * (1 - smooth(8, 8.5, clock))
      rows.forEach((r, i) => ctx.fillText(r, w * 0.49, top + i * qs * 1.18))
      const after = top + rows.length * qs * 1.18

      q.near.forEach((id, k) => {
        if (out <= 0) return
        const e = smooth(0, 1, clamp(out * 1.5 - k * 0.22))
        const p = homes[id]
        const x = lerp(p.x, w * (0.35 + k * 0.14), e)
        const y = lerp(p.y, after + u * 0.115, e)
        const s = lerp(1, 1.95, e)
        ctx.globalAlpha = 1
        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(lerp(p.a, (k - 1) * 0.07, e))
        ctx.scale(s, s)
        slipOf(ctx, sw, sh, e > 0.4, id)
        ctx.restore()
      })

      const say = smooth(2.5, 3.1, clock) * (1 - smooth(7.9, 8.4, clock))
      if (say > 0) {
        ctx.globalAlpha = say
        const as = clamp(u * (q.answer.length > 9 ? 0.074 : 0.115), 30, 92)
        ctx.font = `400 ${as}px Gloock`
        ctx.fillStyle = C.sumi
        ctx.fillText(q.answer, w * 0.49, after + u * 0.245 + as * 0.72)
      }
      ctx.globalAlpha = 1
      ctx.textAlign = 'left'
      cartouche(ctx, u * 0.045, u * 0.045, '検索', clamp(u * 0.044, 19, 28), C.cream, C.red)
    },
  }
}
