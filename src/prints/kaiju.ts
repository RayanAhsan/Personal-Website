import { clamp, lerp, seeded, smooth, type Random } from '@/lib/random'
import { Curve, polygon, type Pt } from '@/gl/art/curve'
import { brush, claw, pile, type Inks } from '@/gl/art/foam'
import { drawSwell } from '@/gl/art/swell'
import { bokashi, cartouche, mist, plate, TAU, type Ctx, type PrintMaker } from './kit'

/** The drawing is laid out on a sheet this size, then scaled to cover its frame. */
const W = 1000
const H = 1250
const SEA = 985

const HIDE = { base: '#24363C', mid: '#3B575B', light: '#6F9188', dark: '#141D20', key: '#0F1516' }
const BONE = { paper: '#EADFC2', mid: '#B8A67F', key: '#1A1D1B' }
const GLOW = { paper: '#E9F4DC', mid: '#6DB5A4' }
const WATER: Inks = { key: '#0E2A31', deep: '#1C4F59', mid: '#7FA898', paper: '#EFE5CC' }

const closed = (pts: Pt[], n = pts.length * 10) => new Curve([...pts, pts[0]]).sample(n)

/** The line of the back, from the skull down into the water. */
const BACK = new Curve([[560, 288], [604, 340], [656, 408], [722, 492], [788, 606], [838, 738], [872, 880], [896, 1040]])

const BODY: Pt[] = [
  // Brow, skull, back
  [520, 300], [566, 306], [612, 350], [664, 416], [728, 502], [790, 612], [838, 740], [872, 880], [900, 1060], [900, 1250],
  // Under water, then up the belly to the throat
  [600, 1290], [300, 1250], [322, 1060], [318, 930], [330, 820], [356, 716], [404, 624], [438, 560], [462, 510], [480, 420],
]

/** The head is drawn large, then set down on the neck at this size. */
const HEAD = { x: 560, y: 420, k: 0.84 }
/** Where the mouth ends up on the sheet: the breath starts here. */
const LIPS = { x: HEAD.x + (352 - HEAD.x) * HEAD.k, y: HEAD.y + (404 - HEAD.y) * HEAD.k }
const EYE = { x: 432, y: 297 }

/** Head in profile, facing left, jaws apart. */
const UPPER: Pt[] = [
  [640, 440], [560, 440], [484, 410], [452, 388], [414, 372], [366, 366], [322, 367], [284, 364], [266, 344], [268, 314], [288, 292], [322, 286], [356, 282], [384, 266], [408, 240], [446, 228], [500, 230], [560, 256], [630, 330],
]
const LOWER: Pt[] = [
  [560, 400], [500, 398], [462, 404], [430, 424], [386, 440], [340, 446], [308, 450], [296, 470], [314, 494], [366, 508], [420, 520], [476, 556], [560, 600], [640, 520],
]
const MOUTH: Pt[] = [[300, 360], [380, 366], [452, 386], [492, 404], [462, 420], [400, 442], [318, 456], [330, 410]]

interface Fin {
  x: number
  y: number
  /** Which way it points. */
  a: number
  h: number
  w: number
  seed: number
  /** 0 at the bottom of the back, 1 at the neck: the order in which they light. */
  t: number
}

const fins = (count: number, from: number, to: number, size: number, inset: number, lean: number, seed: number): Fin[] =>
  Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1)
    const at = lerp(from, to, t)
    const [x, y] = BACK.at(at)
    const a = BACK.angle(at) - Math.PI / 2
    // Small at the neck, tallest between the shoulders, small again above the tail.
    const big = 0.34 + 0.66 * Math.sin(Math.PI * clamp(0.14 + t * 0.8)) ** 1.2
    return { x: x - Math.cos(a) * inset, y: y - Math.sin(a) * inset, a: a + lean, h: size * big, w: size * big * 0.86, seed: seed + i, t: 1 - at }
  })

const FAR = fins(7, 0.1, 0.92, 168, 10, 0.2, 60)
const MAIN = fins(8, 0.02, 0.96, 236, 26, 0.02, 20)
const NEAR = fins(5, 0.34, 0.9, 122, 74, -0.16, 41)

/** A dorsal plate: a maple leaf cut from bone. */
function finPath(f: Fin): Pt[] {
  const rnd = seeded(f.seed)
  const side = (s: 1 | -1): Pt[] => {
    const out: Pt[] = [[-0.06, s * 0.3], [0.1, s * lerp(0.4, 0.46, rnd())]]
    // Each side climbs in three barbed steps.
    for (const [y, x] of [[0.3, 0.6], [0.55, 0.44], [0.77, 0.25]] as const) {
      const k = lerp(0.86, 1.16, rnd())
      out.push([y + lerp(0.02, 0.1, rnd()), s * x * k], [y + 0.075, s * x * 0.56], )
    }
    return out
  }
  const pts = [...side(-1), [1, lerp(-0.05, 0.05, rnd())] as Pt, ...side(1).reverse()]
  const c = Math.cos(f.a)
  const s = Math.sin(f.a)
  return pts.map(([y, x]) => [f.x + c * y * f.h - s * x * f.w, f.y + s * y * f.h + c * x * f.w])
}

function drawFin(c: Ctx, f: Fin, paper: string, mid: string) {
  const pts = finPath(f)
  const p = polygon(pts)
  c.lineJoin = 'round'
  c.strokeStyle = BONE.key
  c.lineWidth = 7
  c.stroke(p)
  c.fillStyle = paper
  c.fill(p)
  c.save()
  c.clip(p)
  const rnd = seeded(f.seed + 300)
  c.fillStyle = mid
  const cos = Math.cos(f.a)
  const sin = Math.sin(f.a)
  // Ribs fan out from the root.
  for (let i = 0; i < 9; i++) {
    const k = lerp(-1, 1, i / 8)
    const reach = lerp(0.62, 0.98, rnd()) * (1 - Math.abs(k) * 0.35)
    const line: Pt[] = []
    for (let j = 0; j <= 10; j++) {
      const y = (j / 10) * reach
      const x = k * (0.16 + 0.42 * Math.sin(Math.min(1, y * 1.3) * Math.PI * 0.5)) * (1 - y * 0.35)
      line.push([f.x + cos * y * f.h - sin * x * f.w, f.y + sin * y * f.h + cos * x * f.w])
    }
    c.fill(brush(line, f.h * 0.036, 0.2))
  }
  c.restore()
}

/** Short knife cuts laid along the run of the hide. */
function hide(c: Ctx, rnd: Random, colour: string, count: number, size: [number, number], weight: [number, number], where: (r: Random) => [number, number, number]) {
  c.fillStyle = colour
  for (let i = 0; i < count; i++) {
    const start = where(rnd)
    let [x, y] = start
    const l = lerp(size[0], size[1], rnd())
    const pts: Pt[] = []
    const p = rnd() * 9
    for (let k = 0; k <= 8; k++) {
      pts.push([x, y])
      const b = start[2] + Math.sin(k * 1.3 + p) * 0.42
      x += (Math.cos(b) * l) / 8
      y += (Math.sin(b) * l) / 8
    }
    c.fill(brush(pts, lerp(weight[0], weight[1], rnd()), 0.4))
  }
}

function teeth(c: Ctx, along: Curve, from: number, to: number, count: number, size: number, up: boolean, seed: number) {
  const rnd = seeded(seed)
  for (let i = 0; i < count; i++) {
    const t = lerp(from, to, i / (count - 1))
    const [x, y] = along.at(t)
    const k = size * lerp(0.7, 1.25, rnd()) * (i % 3 === 1 ? 1.35 : 1)
    const d = up ? -1 : 1
    const p = polygon([[x - size * 0.34, y - d * 3], [x + size * 0.34, y - d * 3], [x + lerp(-0.12, 0.02, rnd()) * size, y + d * k]])
    c.fillStyle = '#F3E8CF'
    c.fill(p)
    c.strokeStyle = HIDE.key
    c.lineWidth = 2
    c.stroke(p)
  }
}

function arm(c: Ctx, spine: Pt[], widths: number[], seed: number, base: string, claws: { a: number; l: number }[]) {
  const s = new Curve(spine)
  const n = 40
  const l: Pt[] = []
  const r: Pt[] = []
  const rnd = seeded(seed)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const [x, y] = s.at(t)
    const a = s.angle(t) + Math.PI / 2
    const f = t * (widths.length - 1)
    const k = Math.min(Math.floor(f), widths.length - 2)
    const w = lerp(widths[k], widths[k + 1], f - k) * (1 + (rnd() - 0.5) * 0.09)
    l.push([x + Math.cos(a) * w, y + Math.sin(a) * w])
    r.push([x - Math.cos(a) * w, y - Math.sin(a) * w])
  }
  const [sx, sy] = s.at(0)
  const back = s.angle(0) + Math.PI
  const cap = Array.from({ length: 9 }, (_, i): Pt => [sx + Math.cos(back - Math.PI / 2 + (i / 8) * Math.PI) * widths[0], sy + Math.sin(back - Math.PI / 2 + (i / 8) * Math.PI) * widths[0]])
  const shape = polygon([...cap, ...r, ...[...l].reverse()])
  const [hx, hy] = s.at(1)
  // Fingers first, so the hand closes over them.
  for (const k of claws) {
    const f = new Curve([[hx, hy], [hx + Math.cos(k.a) * k.l * 0.5, hy + Math.sin(k.a) * k.l * 0.5], [hx + Math.cos(k.a + 0.25) * k.l, hy + Math.sin(k.a + 0.25) * k.l]])
    const pts = f.sample(12)
    c.strokeStyle = HIDE.key
    c.lineCap = 'round'
    c.lineWidth = 40
    const line = new Path2D()
    pts.forEach((q, i) => (i ? line.lineTo(...q) : line.moveTo(...q)))
    c.stroke(line)
    c.strokeStyle = base
    c.lineWidth = 32
    c.stroke(line)
    const [tx, ty] = pts[12]
    const a = k.a + 0.5
    const nail = polygon([[tx + Math.cos(a + 1.57) * 14, ty + Math.sin(a + 1.57) * 14], [tx + Math.cos(a + 0.5) * 34, ty + Math.sin(a + 0.5) * 34], [tx + Math.cos(a + 0.35) * 62, ty + Math.sin(a + 0.35) * 62], [tx + Math.cos(a - 0.35) * 26, ty + Math.sin(a - 0.35) * 26], [tx + Math.cos(a - 1.57) * 14, ty + Math.sin(a - 1.57) * 14]])
    pile(c, [nail], BONE.paper, HIDE.key, 3)
  }
  c.fillStyle = base
  c.fill(shape)
  // No line where the shoulder grows out of the body.
  c.strokeStyle = HIDE.key
  c.lineWidth = 5
  c.lineJoin = c.lineCap = 'round'
  const edge = new Path2D()
  const start = Math.round(n * 0.2)
  l.slice(start + 3).forEach((q, i) => (i ? edge.lineTo(...q) : edge.moveTo(...q)))
  r.slice(start - 4).forEach((q, i) => (i ? edge.lineTo(...q) : edge.moveTo(...q)))
  c.stroke(edge)
  c.save()
  c.clip(shape)
  hide(c, seeded(seed + 5), HIDE.mid, 90, [18, 50], [4, 8], (q) => {
    const t = q()
    const [x, y] = s.at(t)
    return [x + (q() - 0.6) * 110, y + (q() - 0.6) * 90, s.angle(t) + (q() - 0.5) * 0.5]
  })
  // The cap of the shoulder
  const cover = (q: Random): [number, number, number] => {
    const a = q() * TAU
    const d = Math.sqrt(q()) * widths[0]
    return [sx + Math.cos(a) * d, sy + Math.sin(a) * d - 14, s.angle(0) + (q() - 0.5) * 0.6]
  }
  hide(c, seeded(seed + 8), HIDE.dark, widths[0] * 0.6, [22, 56], [4, 8], cover)
  hide(c, seeded(seed + 9), HIDE.mid, widths[0] * 0.75, [22, 56], [4, 8], cover)
  hide(c, seeded(seed + 6), HIDE.light, 26, [14, 34], [3, 6], (q) => {
    const t = q()
    const [x, y] = s.at(t)
    return [x - q() * 34, y - 12 - q() * 34, s.angle(t)]
  })
  hide(c, seeded(seed + 7), HIDE.dark, 60, [14, 40], [3, 6], (q) => {
    const t = q()
    const [x, y] = s.at(t)
    return [x + (q() - 0.4) * 100, y + (q() - 0.2) * 90, s.angle(t)]
  })
  c.restore()
}

const inHead = (c: Ctx, draw: () => void) => {
  c.save()
  c.translate(HEAD.x, HEAD.y)
  c.scale(HEAD.k, HEAD.k)
  c.translate(-HEAD.x, -HEAD.y)
  draw()
  c.restore()
}

/** `lit`: the same beast with the breath rising in its plates. */
function drawBeast(c: Ctx, lit: boolean) {
  const bone = lit ? GLOW : BONE
  // The far plates and the main row stand behind the body.
  FAR.forEach((f) => drawFin(c, f, lit ? '#A9D8C4' : '#CDBE99', lit ? '#5FA596' : '#9C8A66'))
  MAIN.forEach((f) => drawFin(c, f, bone.paper, bone.mid))

  // Far arm
  arm(c, [[430, 690], [352, 742], [286, 716], [236, 676]], [62, 50, 38, 30], 81, '#1B2A2F', [{ a: 3.0, l: 40 }, { a: 3.5, l: 46 }, { a: 4.05, l: 42 }])

  const body = polygon(closed(BODY))
  c.strokeStyle = HIDE.key
  c.lineWidth = 12
  c.lineJoin = 'round'
  c.stroke(body)
  inHead(c, () => jaws(c, lit))
  c.fillStyle = HIDE.base
  c.fill(body)
  c.save()
  c.clip(body)
  // Shade the back, light the chest
  const shade = polygon([[560, 250], [660, 420], [640, 640], [700, 860], [690, 1260], [980, 1260], [980, 600], [700, 380]])
  c.fillStyle = '#1A282D'
  c.fill(shade)
  const flow = (x: number, y: number) => {
    // The hide runs down the neck and fans out over the chest and the shoulders.
    const k = clamp((y - 420) / 560)
    return Math.PI / 2 - lerp(0.75, 0.02, k) + clamp((640 - x) / 420, -0.5, 1) * lerp(0.75, 0.42, k)
  }
  const on = (r: Random): [number, number, number] => {
    const y = lerp(380, 1240, r())
    const x = lerp(290, 920, r())
    return [x, y, flow(x, y)]
  }
  hide(c, seeded(1), HIDE.dark, 620, [26, 74], [5, 11], on)
  hide(c, seeded(2), HIDE.mid, 560, [24, 66], [4, 9], on)
  hide(c, seeded(3), HIDE.light, 190, [18, 46], [3, 6.5], (r) => {
    const y = lerp(470, 1240, r())
    const left = new Curve([[452, 470], [440, 560], [360, 716], [322, 900], [310, 1240]]).at(clamp((y - 470) / 770))[0]
    const x = left + Math.abs(r() + r() - 1) * 250
    return [x, y, flow(x, y)]
  })
  // Belly folds
  for (let i = 0; i < 7; i++) {
    const y = 700 + i * 62
    c.fillStyle = HIDE.dark
    c.fill(brush(new Curve([[300, y - 26], [380, y + 8], [470, y + 14], [560, y - 8]]).sample(16), 10, 0.45))
  }
  c.restore()

  NEAR.forEach((f) => drawFin(c, f, bone.paper, bone.mid))
  // Hide closes over the roots of the near row.
  c.save()
  c.clip(body)
  hide(c, seeded(9), HIDE.base, 130, [30, 60], [8, 14], (r) => {
    const f = NEAR[Math.floor(r() * NEAR.length)]
    return [f.x + (r() - 0.6) * 60, f.y + (r() - 0.35) * 50, BACK.angle(1 - f.t) + (r() - 0.5) * 0.6]
  })
  hide(c, seeded(10), HIDE.mid, 60, [20, 44], [3, 7], (r) => {
    const f = NEAR[Math.floor(r() * NEAR.length)]
    return [f.x - 20 + (r() - 0.6) * 50, f.y + (r() - 0.3) * 50, BACK.angle(1 - f.t) + (r() - 0.5) * 0.6]
  })
  c.restore()

  inHead(c, () => face(c, lit))
  arm(c, [[628, 640], [572, 748], [520, 838], [436, 822], [376, 748]], [92, 74, 58, 46, 36], 82, HIDE.base, [{ a: 2.75, l: 52 }, { a: 3.25, l: 60 }, { a: 3.75, l: 58 }, { a: 4.3, l: 48 }])
}

/** Outlines, mouth and teeth. The body is inked straight over the back of these. */
function jaws(c: Ctx, lit: boolean) {
  const mouth = polygon(closed(MOUTH))
  const lower = polygon(closed(LOWER))
  const upper = polygon(closed(UPPER))
  c.fillStyle = lit ? GLOW.paper : '#7E2A1E'
  c.fill(mouth)
  pile(c, [polygon(closed([[350, 430], [400, 414], [452, 404], [480, 412], [430, 436], [372, 446]]))], lit ? GLOW.mid : '#CC6F58', HIDE.key, 2.4)
  teeth(c, new Curve([[318, 454], [386, 440], [430, 424], [466, 404]]), 0, 0.94, 10, 18, true, 7)
  pile(c, [lower], HIDE.base, HIDE.key, 6)
  teeth(c, new Curve([[284, 360], [366, 364], [414, 370], [462, 390]]), 0.03, 0.96, 12, 20, false, 8)
  pile(c, [upper], HIDE.base, HIDE.key, 6)
}

function face(c: Ctx, lit: boolean) {
  const lower = polygon(closed(LOWER))
  const upper = polygon(closed(UPPER))
  for (const [shape, seed, n] of [[lower, 21, 90], [upper, 22, 200]] as const) {
    c.save()
    c.clip(shape)
    const run = (r: Random): [number, number, number] => {
      const x = lerp(262, 640, r())
      const y = lerp(220, 590, r())
      return [x, y, lerp(-0.25, 0.9, clamp((x - 330) / 260)) + (r() - 0.5) * 0.4]
    }
    hide(c, seeded(seed), HIDE.dark, n, [12, 34], [3, 6], run)
    hide(c, seeded(seed + 1), HIDE.mid, n, [12, 34], [3, 6], run)
    hide(c, seeded(seed + 2), HIDE.light, n * 0.42, [9, 24], [2.4, 5], (r) => {
      const x = lerp(270, 520, r())
      const top = new Curve([[268, 306], [340, 286], [408, 242], [492, 230], [560, 258]]).at(clamp((x - 268) / 292))[1]
      return [x, seed === 21 ? lerp(446, 476, r()) : top + r() * 46, lerp(-0.4, 0.5, clamp((x - 330) / 260))]
    })
    c.restore()
  }
  // Muzzle folds
  c.fillStyle = HIDE.key
  for (const f of [[[318, 344], [352, 330], [392, 326], [430, 338]], [[340, 318], [376, 304], [410, 300]], [[462, 392], [486, 372], [496, 340]], [[330, 470], [380, 482], [440, 484]], [[498, 420], [520, 392], [522, 352]]] as Pt[][]) c.fill(brush(new Curve(f).sample(14), 7, 0.5))
  // Nostril
  c.beginPath()
  c.ellipse(300, 318, 9, 5.5, -0.6, 0, TAU)
  c.fill()
  // Eye, set deep under a heavy brow. The pupil is drawn live.
  pile(c, [polygon(closed([[400, 300], [424, 288], [456, 280], [474, 290], [456, 306], [420, 312]]))], HIDE.key, HIDE.key, 4)
  c.fillStyle = lit ? GLOW.paper : '#F0D9A0'
  c.fill(polygon(closed([[410, 302], [430, 292], [454, 286], [464, 292], [448, 303], [424, 307]])))
  pile(c, [polygon([[380, 296], [386, 280], [410, 262], [446, 252], [486, 254], [508, 268], [500, 282], [474, 284], [448, 284], [424, 292], [404, 302], [390, 306]])], HIDE.base, HIDE.key, 4)
  c.fillStyle = HIDE.mid
  for (const f of [[[398, 284], [420, 270], [452, 262], [486, 266]], [[404, 293], [428, 280], [460, 273], [492, 276]]] as Pt[][]) c.fill(brush(new Curve(f).sample(12), 6, 0.4))
  // Folds under the eye and across the cheek
  c.fillStyle = HIDE.key
  for (const f of [[[412, 322], [440, 326], [470, 316], [488, 300]], [[520, 330], [546, 352], [552, 390], [536, 424]], [[556, 318], [586, 350], [592, 396], [578, 440]]] as Pt[][]) c.fill(brush(new Curve(f).sample(14), 8, 0.5))
}

/** Water thrown up around the body as it surfaces. */
function drawSplash(c: Ctx) {
  const rnd = seeded(77)
  for (let i = 0; i < 40; i++) {
    const t = rnd()
    const x = lerp(230, 960, t)
    const lean = (t - 0.5) * 1.5
    const shapes: Path2D[] = []
    const size = lerp(70, 210, rnd()) * (0.65 + 0.7 * Math.abs(t - 0.5) * 2)
    claw(shapes, rnd, x, SEA + 30 + rnd() * 50, -Math.PI / 2 + lean + (rnd() - 0.5) * 0.5, size, size * 0.11, (lean > 0 ? 1 : -1) * lerp(0.9, 1.9, rnd()), 2)
    pile(c, shapes, WATER.paper, WATER.key, 2.6)
  }
}

/** A small rowing boat, for scale. */
function drawBoat(c: Ctx) {
  pile(c, [polygon(closed([[0, 30], [22, 52], [80, 62], [150, 56], [196, 18], [206, 4], [186, 14], [150, 34], [90, 40], [40, 36]]))], '#C98F5A', WATER.key, 3)
  c.fillStyle = '#8A5230'
  c.fill(brush(new Curve([[20, 46], [80, 54], [150, 48], [192, 22]]).sample(14), 5, 0.5))
  for (const x of [54, 82, 110, 138]) {
    pile(c, [polygon(closed([[x - 10, 40], [x - 6, 22], [x + 4, 20], [x + 12, 40]]))], '#2B5C68', WATER.key, 2.4)
    c.beginPath()
    c.arc(x - 4, 14, 6.5, 0, TAU)
    c.fillStyle = '#E8C79C'
    c.fill()
    c.strokeStyle = WATER.key
    c.lineWidth = 2.4
    c.stroke()
    c.beginPath()
    c.moveTo(x, 32)
    c.lineTo(x + 34, 74)
    c.lineWidth = 3.4
    c.stroke()
  }
}

/** Seconds of drawing in, then of breath. */
const CHARGE = 1.5
const ROAR = 2.1

/** Godzilla, surfacing at sunset. Ask and he will light his plates and breathe. */
export const kaiju: PrintMaker = (ctx) => {
  let w = 1
  let h = 1
  let k = 1
  let sky: HTMLCanvasElement
  let calm: HTMLCanvasElement
  let lit: HTMLCanvasElement
  let splash: HTMLCanvasElement
  let boat: HTMLCanvasElement
  let swells: { art: HTMLCanvasElement; y: number; speed: number; bob: number; w: number; h: number }[] = []
  /** Seconds since he began to draw breath. */
  let breath = -4.2
  const look = { x: 0, y: 0 }

  /** The breath, cut in three blocks. Redrawn a few times a second so that it flickers like a flip book. */
  const beam = (t: number, power: number) => {
    const rnd = seeded(Math.floor(t * 14) + 1)
    const reach = lerp(LIPS.x, -90, smooth(0, 0.16, power))
    const width = smooth(0, 0.12, power) * smooth(1, 0.86, power)
    const cut = (size: number, rough: number) => {
      const top: Pt[] = []
      const bottom: Pt[] = []
      const n = 15
      for (let i = 0; i <= n; i++) {
        const f = i / n
        const x = lerp(LIPS.x + 44, reach, f)
        const half = (2 + 100 * f ** 0.72) * size * width
        const y = LIPS.y + f * 34
        const flare = (i % 2 ? 1 : 0.55) * rough
        top.push([x, y - half * (1 + flare * rnd())])
        bottom.push([x, y + half * (1 + flare * rnd())])
      }
      return polygon([...top, ...bottom.reverse()])
    }
    pile(ctx, [cut(1, 0.62)], '#5FA596', HIDE.key, 3)
    ctx.fillStyle = '#A9D8C4'
    ctx.fill(cut(0.82, 0.4))
    ctx.fillStyle = '#F7F4E2'
    ctx.fill(cut(0.44, 0.35))
    ctx.fillStyle = '#5FA596'
    for (let i = 0; i < 9; i++) {
      const f = rnd() * 0.7
      const y = LIPS.y + f * 34 + (rnd() - 0.5) * 120 * f * width
      const x = lerp(LIPS.x, reach, f)
      ctx.fill(brush([[x, y], [x - 60, y + 4], [x - 130, y + 6], [x - 190, y + 10]], 7, 0.3))
    }
  }

  return {
    resize(nw, nh) {
      w = nw
      h = nh
      k = Math.max(w / W, h / H)
      const dpr = Math.min(window.devicePixelRatio || 1, 2) * k
      sky = plate(W, H, (c) => {
        c.fillStyle = '#D98F62'
        c.fillRect(0, 0, W, H)
        bokashi(c, W, 0, 620, '#7E2F20', 1)
        bokashi(c, W, 1000, 560, '#EBCB95', 0.95)
        c.fillStyle = '#F2E0B4'
        c.beginPath()
        c.arc(400, 470, 318, 0, TAU)
        c.fill()
        c.strokeStyle = '#C98A5A'
        c.lineWidth = 3
        c.stroke()
        mist(c, [[-80, 640, 420, 26], [120, 684, 520, 20], [640, 170, 460, 22], [760, 210, 400, 18]], '#E8B583')
      }, dpr)
      calm = plate(W, H, (c) => drawBeast(c, false), dpr)
      lit = plate(W, H, (c) => drawBeast(c, true), dpr)
      splash = plate(W, H, drawSplash, dpr)
      boat = plate(260, 90, (c) => (c.translate(10, 4), drawBoat(c)), dpr)
      const row = (seed: number, y: number, sw: number, level: number, crests: { x: number; a: number; w: number }[], foam: boolean, speed: number, bob: number, inks = WATER) => ({
        art: plate(sw, 560, (c) => drawSwell(c, inks, { seed, w: sw, h: 560, level, crests, foam, line: 4 }), dpr), y, speed, bob, w: sw, h: 560,
      })
      swells = [
        row(4, SEA - 190, 1400, 120, [{ x: 0.2, a: 46, w: 130 }, { x: 0.55, a: 34, w: 110 }, { x: 0.86, a: 50, w: 140 }], false, 9, 4, { ...WATER, deep: '#2B6A6B', paper: '#BFD0B8' }),
        row(9, SEA - 150, 1600, 190, [{ x: 0.14, a: 92, w: 170 }, { x: 0.46, a: 120, w: 190 }, { x: 0.8, a: 84, w: 160 }], true, 16, 8),
        row(15, SEA, 1700, 180, [{ x: 0.3, a: 120, w: 210 }, { x: 0.74, a: 96, w: 180 }], true, 25, 11),
      ]
    },
    tap() {
      if (breath > CHARGE + ROAR + 0.4) breath = 0
    },
    draw({ t, dt, at }) {
      breath += dt
      ctx.save()
      ctx.translate((w - W * k) / 2, (h - H * k) / 2)
      ctx.scale(k, k)
      ctx.drawImage(sky, 0, 0, W, H)
      const wash = (s: (typeof swells)[number]) => {
        const x = -((t * s.speed) % s.w)
        const y = s.y + Math.sin(t * 0.8 + s.speed) * s.bob
        for (let i = 0; i < 2; i++) ctx.drawImage(s.art, x + i * s.w, y, s.w, s.h)
      }
      wash(swells[0])

      const up = 1 - (1 - clamp(t / 3.2)) ** 3
      const roar = clamp((breath - CHARGE) / ROAR)
      const firing = roar > 0 && roar < 1
      const shake = firing ? Math.sin(t * 61) * 2.4 : 0
      const x = Math.sin(t * 0.7) * 3 + shake - smooth(0, CHARGE, breath) * smooth(CHARGE + 0.15, CHARGE, breath) * -10
      const y = (1 - up) * 860 + Math.sin(t * 1.1) * 5
      ctx.save()
      ctx.translate(x, y)
      ctx.drawImage(calm, 0, 0, W, H)
      // The light climbs the plates from the water to the neck, and goes out the same way.
      const from = lerp(SEA + 60, 190, clamp(breath / CHARGE))
      const until = lerp(SEA + 60, 190, smooth(CHARGE + ROAR, CHARGE + ROAR + 0.9, breath))
      if (breath > 0 && until > from) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(-50, from, W + 100, until - from)
        ctx.clip()
        ctx.drawImage(lit, 0, 0, W, H)
        ctx.restore()
      }
      // Pupil
      look.x = lerp(look.x, at ? clamp(at.x * 2 - 0.7, -1, 1) : Math.sin(t * 0.5) * 0.4 - 0.3, 1 - Math.exp(-dt * 5))
      look.y = lerp(look.y, at ? clamp(at.y * 2 - 0.5, -1, 1) : 0, 1 - Math.exp(-dt * 5))
      ctx.fillStyle = HIDE.key
      ctx.beginPath()
      ctx.arc(HEAD.x + (EYE.x + look.x * 9 - HEAD.x) * HEAD.k, HEAD.y + (EYE.y + look.y * 2 - look.x * 2 - HEAD.y) * HEAD.k, 5, 0, TAU)
      ctx.fill()
      if (firing) beam(t, roar)
      ctx.restore()

      const throwing = Math.sin(Math.PI * clamp((t - 0.3) / 3)) ** 0.8
      if (throwing > 0.01 && t < 3.4) ctx.drawImage(splash, 0, (1 - throwing) * 260, W, H)
      wash(swells[1])
      ctx.save()
      ctx.translate(lerp(150, 60, clamp(t / 30)), SEA + 62 + Math.sin(t * 1.3) * 12)
      ctx.rotate(-0.16 + Math.sin(t * 1.3 + 0.8) * 0.09)
      ctx.drawImage(boat, 0, 0, 260, 90)
      ctx.restore()
      wash(swells[2])
      cartouche(ctx, 60, 60, 'ゴジラ', 46)
      ctx.restore()
    },
  }
}
