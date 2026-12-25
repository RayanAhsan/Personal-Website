import { HEX } from '@/gl/palette'

export type Ctx = CanvasRenderingContext2D

export interface PrintFrame {
  /** Seconds. */
  t: number
  dt: number
  /** Pointer inside the picture, 0..1. Null until someone points at it. */
  at: { x: number; y: number } | null
}

/** A small live picture on a 2D canvas. Sizes are in CSS pixels. */
export interface Print {
  resize(w: number, h: number): void
  draw(f: PrintFrame): void
  tap?(x: number, y: number): void
  dispose?(): void
}
export type PrintMaker = (ctx: Ctx) => Print

export const C = {
  ...HEX,
  cream: '#F3E8CF',
  night: '#12333B',
  dusk: '#1C4A52',
  sea: '#2B6A6B',
  foam: '#7FA898',
  sky: '#DDC29A',
  peach: '#CE9A74',
  lacquer: '#3A2A22',
  red: '#B8432B',
} as const

export const TAU = Math.PI * 2

/** Hand-wiped gradient along one edge of a block, the bokashi of a landscape print. */
export function bokashi(ctx: Ctx, w: number, y0: number, y1: number, colour: string, strength = 1) {
  const g = ctx.createLinearGradient(0, y0, 0, y1)
  g.addColorStop(0, colour)
  g.addColorStop(0.35, `${colour}B0`)
  g.addColorStop(1, `${colour}00`)
  ctx.globalAlpha = strength
  ctx.fillStyle = g
  ctx.fillRect(0, Math.min(y0, y1), w, Math.abs(y1 - y0))
  ctx.globalAlpha = 1
}

/** Picture title in its box, set vertically. */
export function cartouche(ctx: Ctx, x: number, y: number, text: string, size: number, fill: string = C.red, ink: string = C.cream) {
  const chars = [...text]
  const w = size * 1.7
  const h = chars.length * size * 1.18 + size * 0.75
  ctx.fillStyle = fill
  ctx.fillRect(x, y, w, h)
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.2
  ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7)
  ctx.fillStyle = ink
  ctx.font = `700 ${size}px "Shippori Mincho B1"`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  chars.forEach((c, i) => ctx.fillText(c, x + w / 2, y + size * 0.96 + i * size * 1.18))
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
}

/** A paper label with one line of text. Returns its width. */
export function slip(ctx: Ctx, x: number, y: number, text: string, size = 14, { fill = C.cream as string, ink = C.sumi as string, anchor = 0 } = {}) {
  ctx.font = `700 ${size}px "Zen Kaku Gothic New"`
  const w = ctx.measureText(text).width + size * 1.5
  const h = size * 1.95
  const left = x - w * anchor
  ctx.fillStyle = fill
  ctx.fillRect(left, y, w, h)
  ctx.strokeStyle = ink
  ctx.lineWidth = 1.3
  ctx.strokeRect(left, y, w, h)
  ctx.fillStyle = ink
  ctx.fillText(text, left + size * 0.75, y + size * 1.33)
  return w
}

/** Flat bars of mist with rounded ends. */
export function mist(ctx: Ctx, bars: [number, number, number, number][], fill: string) {
  ctx.fillStyle = fill
  for (const [x, y, w, h] of bars) {
    ctx.beginPath()
    ctx.roundRect(x, y, w, h, h / 2)
    ctx.fill()
  }
}

/** Off-screen block for the parts of a picture that never move. */
export function plate(w: number, h: number, draw: (ctx: Ctx) => void, scale = Math.min(window.devicePixelRatio || 1, 2)) {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.round(w * scale))
  c.height = Math.max(1, Math.round(h * scale))
  const ctx = c.getContext('2d')!
  ctx.scale(scale, scale)
  draw(ctx)
  return c
}
