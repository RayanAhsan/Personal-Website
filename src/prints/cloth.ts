import { clamp, lerp } from '@/lib/random'
import { bokashi, C, cartouche, slip, type Ctx, type PrintMaker } from './kit'

const DIMS = 128
/** Sinusoidal position encoding, exactly as in the paper. */
const encode = (pos: number, dim: number) => {
  const angle = pos / Math.pow(10000, (2 * Math.floor(dim / 2)) / DIMS)
  return dim % 2 ? Math.cos(angle) : Math.sin(angle)
}

const DYES: [number, number, number][] = [[18, 45, 56], [36, 92, 98], [127, 168, 152], [243, 232, 207], [184, 67, 43]]
const dye = (v: number) => (v < -0.62 ? 0 : v < -0.05 ? 1 : v < 0.42 ? 2 : v < 0.93 ? 3 : 4)

/** A kimono on its rack. The pattern in the cloth is the position encoding matrix, mirrored about the back seam. */
export const cloth: PrintMaker = (ctx) => {
  let w = 1
  let h = 1
  let u = 1
  let start = 0
  let pull = 0
  const COLS = 88
  let ROWS = 90
  let weave: HTMLCanvasElement
  let wctx: Ctx
  let img: ImageData

  const outline = (sway: number) => {
    const p = new Path2D()
    const cx = w * 0.5
    const top = h * 0.15
    const s = sway * u
    const body = u * 0.235
    const arm = u * 0.445
    const drop = h * 0.36
    const hem = h * 0.865
    p.moveTo(cx - u * 0.075, top)
    p.lineTo(cx - arm, top + u * 0.012)
    p.quadraticCurveTo(cx - arm + s * 0.4, top + drop * 0.5, cx - arm + s, top + drop - u * 0.05)
    p.quadraticCurveTo(cx - arm + s, top + drop, cx - arm + u * 0.05 + s, top + drop)
    p.lineTo(cx - body - u * 0.012 + s * 0.8, top + drop)
    p.lineTo(cx - body - u * 0.006, top + drop * 0.62)
    p.lineTo(cx - body, top + drop * 0.62)
    p.quadraticCurveTo(cx - body + s * 0.3, h * 0.6, cx - body - u * 0.018 + s, hem)
    p.quadraticCurveTo(cx + s, hem + u * 0.022, cx + body + u * 0.018 + s, hem)
    p.quadraticCurveTo(cx + body + s * 0.3, h * 0.6, cx + body, top + drop * 0.62)
    p.lineTo(cx + body + u * 0.006, top + drop * 0.62)
    p.lineTo(cx + body + u * 0.012 + s * 0.8, top + drop)
    p.lineTo(cx + arm - u * 0.05 + s, top + drop)
    p.quadraticCurveTo(cx + arm + s, top + drop, cx + arm + s, top + drop - u * 0.05)
    p.quadraticCurveTo(cx + arm + s * 0.4, top + drop * 0.5, cx + arm, top + u * 0.012)
    p.lineTo(cx + u * 0.075, top)
    p.quadraticCurveTo(cx, top + u * 0.05, cx - u * 0.075, top)
    p.closePath()
    return p
  }

  return {
    resize(nw, nh) {
      w = nw
      h = nh
      u = Math.min(w, h * 0.92)
      ROWS = Math.ceil((h * 0.76) / ((u * 0.92) / COLS)) + 2
      weave = document.createElement('canvas')
      weave.width = COLS
      weave.height = ROWS
      wctx = weave.getContext('2d')!
      img = wctx.createImageData(COLS, ROWS)
    },
    draw({ t, dt, at }) {
      const target = at ? at.y * 160 : start + dt * 5
      const v = (target - start) * (at ? 1 - Math.exp(-dt * 4) : 1)
      start += v
      pull = lerp(pull, clamp(v * 0.02 + (at ? (at.x - 0.5) * 0.02 : 0), -0.03, 0.03), 1 - Math.exp(-dt * 3))
      const sway = pull + Math.sin(t * 0.7) * 0.004

      // A plastered wall and a low lacquered floor.
      ctx.fillStyle = '#C97A55'
      ctx.fillRect(0, 0, w, h)
      bokashi(ctx, w, 0, h * 0.34, '#8A3A26', 0.95)
      ctx.fillStyle = '#5B3427'
      ctx.fillRect(0, h * 0.9, w, h * 0.1)
      ctx.fillStyle = C.sumi
      ctx.fillRect(0, h * 0.9, w, 2)
      ctx.fillStyle = '#7A4733'
      ctx.fillRect(0, h * 0.935, w, 2)

      // The rack: two posts, a rail with turned-up ends.
      const cx = w * 0.5
      const rail = h * 0.148
      const post = u * 0.38
      ctx.strokeStyle = C.sumi
      ctx.fillStyle = C.lacquer
      ctx.lineWidth = 2
      for (const sgn of [-1, 1]) {
        ctx.fillRect(cx + sgn * post - u * 0.013, rail, u * 0.026, h * 0.765)
        ctx.beginPath()
        ctx.roundRect(cx + sgn * post - u * 0.075, h * 0.9, u * 0.15, u * 0.034, 4)
        ctx.fill()
      }
      ctx.beginPath()
      ctx.moveTo(cx - u * 0.49, rail - u * 0.035)
      ctx.quadraticCurveTo(cx - u * 0.45, rail - u * 0.004, cx - u * 0.36, rail - u * 0.004)
      ctx.lineTo(cx + u * 0.36, rail - u * 0.004)
      ctx.quadraticCurveTo(cx + u * 0.45, rail - u * 0.004, cx + u * 0.49, rail - u * 0.035)
      ctx.lineTo(cx + u * 0.485, rail + u * 0.002)
      ctx.quadraticCurveTo(cx + u * 0.45, rail + u * 0.024, cx + u * 0.36, rail + u * 0.024)
      ctx.lineTo(cx - u * 0.36, rail + u * 0.024)
      ctx.quadraticCurveTo(cx - u * 0.45, rail + u * 0.024, cx - u * 0.485, rail + u * 0.002)
      ctx.closePath()
      ctx.fill()
      ctx.fillStyle = '#C9A24F'
      for (const sgn of [-1, 1]) ctx.fillRect(cx + sgn * u * 0.468 - 3, rail - u * 0.022, 6, u * 0.03)

      // Weave the visible rows of the matrix.
      const first = Math.floor(start)
      const d = img.data
      for (let y = 0; y < ROWS; y++)
        for (let x = 0; x < COLS; x++) {
          const across = Math.abs(x - (COLS - 1) / 2) / ((COLS - 1) / 2)
          const c = DYES[dye(encode(first + y, Math.round((1 - across) * (DIMS * 0.62))))]
          const i = (y * COLS + x) * 4
          d[i] = c[0]
          d[i + 1] = c[1]
          d[i + 2] = c[2]
          d[i + 3] = 255
        }
      wctx.putImageData(img, 0, 0)

      const shape = outline(sway)
      ctx.save()
      ctx.translate(u * 0.022, u * 0.02)
      ctx.fillStyle = '#5B342766'
      ctx.fill(shape)
      ctx.restore()
      ctx.save()
      ctx.clip(shape)
      ctx.imageSmoothingEnabled = false
      const cell = (u * 0.92) / COLS
      ctx.drawImage(weave, cx - u * 0.46, h * 0.15 - (start - first) * cell, u * 0.92, ROWS * cell)
      ctx.imageSmoothingEnabled = true

      // Folds, seams and the red lining at the hem.
      const seam = (pts: number[], weight: number, colour: string = C.sumi) => {
        ctx.beginPath()
        ctx.moveTo(pts[0], pts[1])
        ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5])
        ctx.strokeStyle = colour
        ctx.lineWidth = weight
        ctx.stroke()
      }
      const s = sway * u
      for (const k of [-0.16, -0.055, 0.075, 0.17]) {
        ctx.fillStyle = '#0C202638'
        ctx.beginPath()
        ctx.moveTo(cx + k * u, h * 0.42)
        ctx.quadraticCurveTo(cx + (k + 0.012) * u + s * 0.3, h * 0.65, cx + (k + 0.03) * u + s, h * 0.89)
        ctx.lineTo(cx + (k - 0.004) * u + s, h * 0.89)
        ctx.quadraticCurveTo(cx + (k - 0.002) * u + s * 0.3, h * 0.65, cx + k * u, h * 0.42)
        ctx.fill()
      }
      seam([cx, h * 0.18, cx + s * 0.3, h * 0.6, cx + s, h * 0.9], 2)
      for (const sgn of [-1, 1]) seam([cx + sgn * u * 0.236, h * 0.14, cx + sgn * u * 0.236, h * 0.25, cx + sgn * u * 0.238, h * 0.15 + h * 0.36 * 0.62], 1.8)
      ctx.fillStyle = C.red
      ctx.beginPath()
      ctx.moveTo(0, h * 0.853)
      ctx.quadraticCurveTo(cx, h * 0.853 + u * 0.022, w, h * 0.853)
      ctx.lineTo(w, h)
      ctx.lineTo(0, h)
      ctx.fill()
      ctx.restore()

      // Collar
      ctx.beginPath()
      ctx.moveTo(cx - u * 0.088, h * 0.148)
      ctx.quadraticCurveTo(cx, h * 0.148 + u * 0.08, cx + u * 0.088, h * 0.148)
      ctx.lineTo(cx + u * 0.055, h * 0.146)
      ctx.quadraticCurveTo(cx, h * 0.146 + u * 0.034, cx - u * 0.055, h * 0.146)
      ctx.closePath()
      ctx.fillStyle = C.cream
      ctx.fill()
      ctx.strokeStyle = C.sumi
      ctx.lineWidth = 2.4
      ctx.stroke()
      ctx.lineJoin = 'round'
      ctx.stroke(shape)

      const fs = clamp(u * 0.028, 13, 16)
      slip(ctx, u * 0.045, h - fs * 1.95 - u * 0.045, `positions ${first} to ${first + ROWS}`, fs)
      cartouche(ctx, w - u * 0.045 - clamp(u * 0.044, 19, 28) * 1.7, h - u * 0.045 - clamp(u * 0.044, 19, 28) * 3.11, '注意', clamp(u * 0.044, 19, 28), C.cream, C.red)
    },
  }
}
