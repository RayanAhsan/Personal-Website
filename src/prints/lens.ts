import { clamp, lerp, seeded } from '@/lib/random'
import { brush } from '@/gl/art/foam'
import { polygon, type Pt } from '@/gl/art/curve'
import { bokashi, C, cartouche, plate, TAU, type Ctx, type PrintMaker } from './kit'

/** ResNet18 turns a 224 pixel image into a 7 by 7 map before it answers. Grad-CAM paints on that. */
const CELLS = 7
const BANDS = ['#1C4A52', '#2F6F6E', '#7FA898', '#E6DABD', '#E2A871', '#CC6A43', '#A93A26']
const SEEDS = [3, 11, 24, 38, 52]

interface Blot {
  /** Outlines from the outside in, each with its ink. */
  layers: { path: Path2D; ink: string }[]
  x: number
  y: number
  r: number
}

/** A round glass over a drawn lesion. Under the glass the same drawing is printed as heat. */
export const lens: PrintMaker = (ctx) => {
  let w = 1
  let h = 1
  let u = 1
  let skin: HTMLCanvasElement
  let heat: HTMLCanvasElement
  let blot: Blot
  let n = 0
  const at = { x: 0, y: 0, tilt: 0 }

  const cut = (seed: number): Blot => {
    const rnd = seeded(seed)
    const x = w * lerp(0.44, 0.52, rnd())
    const y = h * lerp(0.42, 0.48, rnd())
    const r = u * lerp(0.27, 0.32, rnd())
    const waves = [2, 3, 5, 8, 13].map((k) => ({ k, a: (0.26 / k ** 0.75) * lerp(0.5, 1.1, rnd()), p: rnd() * TAU }))
    const ring = (scale: number, dx: number, dy: number, rough: number, turn: number) => {
      const pts: Pt[] = []
      for (let i = 0; i < 150; i++) {
        const a = (i / 150) * TAU
        const k = 1 + waves.reduce((s, q) => s + q.a * rough * Math.sin(a * q.k + q.p + turn * q.k), 0)
        pts.push([x + dx * r + Math.cos(a) * r * scale * k * 1.08, y + dy * r + Math.sin(a) * r * scale * k * 0.94])
      }
      return polygon(pts)
    }
    const lean = rnd() * TAU
    const off = (d: number) => [Math.cos(lean) * d, Math.sin(lean) * d] as const
    return {
      x, y, r,
      layers: [
        { path: ring(1, 0, 0, 0.8, 0), ink: '#C58A60' },
        { path: ring(0.84, ...off(0.03), 1, 0.12), ink: '#9C5638' },
        { path: ring(0.58, ...off(0.12), 1.3, 0.5), ink: '#6E3626' },
        { path: ring(0.3, ...off(0.26), 1.5, 1.1), ink: '#38231C' },
      ],
    }
  }

  const paintSkin = (c: Ctx) => {
    const rnd = seeded(SEEDS[n] + 90)
    c.fillStyle = '#E4BF97'
    c.fillRect(0, 0, w, h)
    // Creases: two families of fine lines that cross and never quite repeat.
    c.strokeStyle = '#CFA076'
    c.lineCap = 'round'
    for (const lean of [0.62, -0.5]) {
      const gap = u * 0.047
      for (let k = -h; k < w + h; k += gap) {
        c.beginPath()
        c.lineWidth = lerp(0.7, 1.7, rnd())
        const p = rnd() * 9
        for (let y = -10; y <= h + 10; y += 14) {
          const x = k + (y - h / 2) * lean + Math.sin(y * 0.021 + p) * gap * 0.36 + Math.sin(y * 0.063 + p * 2) * gap * 0.13
          if (y < 0) c.moveTo(x, y)
          else c.lineTo(x, y)
        }
        c.stroke()
      }
    }
    bokashi(c, w, 0, h * 0.34, '#B95132', 0.8)
    bokashi(c, w, h, h * 0.78, '#8D6449', 0.55)
    // The blot, one block of ink over another
    blot.layers.forEach((l, i) => {
      c.fillStyle = l.ink
      c.fill(l.path)
      c.save()
      c.clip(l.path)
      if (i === 0 || i === 1) {
        // Pigment network: the mesh that shows at the border of a mole
        c.strokeStyle = i ? '#7A3F2A' : '#A9683F'
        c.lineWidth = u * 0.0042
        const s = u * 0.031
        for (let gy = -24; gy < 24; gy++)
          for (let gx = -24; gx < 24; gx++) {
            const jx = (rnd() - 0.5) * s * 0.4
            const jy = (rnd() - 0.5) * s * 0.4
            c.beginPath()
            c.ellipse(blot.x + (gx + (gy % 2) * 0.5) * s + jx, blot.y + gy * s * 0.86 + jy, s * lerp(0.36, 0.5, rnd()), s * lerp(0.32, 0.46, rnd()), rnd() * 3, 0, TAU)
            c.stroke()
          }
      } else {
        c.fillStyle = i === 2 ? '#38231C' : '#5E6F6B'
        for (let k = 0; k < (i === 2 ? 26 : 9); k++) {
          const a = rnd() * TAU
          const d = Math.sqrt(rnd()) * blot.r * (i === 2 ? 0.75 : 0.34)
          c.beginPath()
          c.ellipse(blot.x + Math.cos(a) * d, blot.y + Math.sin(a) * d, u * lerp(0.004, 0.013, rnd()), u * lerp(0.004, 0.01, rnd()), a, 0, TAU)
          c.fill()
        }
      }
      c.restore()
      c.strokeStyle = C.sumi
      c.lineJoin = 'round'
      c.lineWidth = i === 0 ? 2.4 : 1.3
      c.stroke(l.path)
    })
    // A few hairs, because the photographs always have them
    c.fillStyle = '#2A211C'
    for (let k = 0; k < 6; k++) {
      let x = lerp(-0.05, 0.95, rnd()) * w
      let y = lerp(-0.05, 0.8, rnd()) * h
      let a = lerp(0.35, 1.25, rnd())
      const turn = lerp(-0.05, 0.05, rnd())
      const pts: Pt[] = []
      for (let i = 0; i < 22; i++) {
        pts.push([x, y])
        x += Math.cos(a) * u * 0.021
        y += Math.sin(a) * u * 0.021
        a += turn
      }
      c.fill(brush(pts, u * 0.0085, 0.3))
    }
  }

  /** Average the drawing into 7 by 7 patches, take the dark ones as warm, smooth, and print in flat bands. */
  const paintHeat = (c: Ctx) => {
    const side = Math.min(w, h)
    const x0 = blot.x - side / 2
    const y0 = blot.y - side / 2
    const tiny = document.createElement('canvas')
    tiny.width = tiny.height = CELLS * 8
    const t = tiny.getContext('2d', { willReadFrequently: true })!
    const k = skin.width / w
    t.fillStyle = '#E4BF97'
    t.fillRect(0, 0, tiny.width, tiny.height)
    t.imageSmoothingQuality = 'high'
    t.setTransform(tiny.width / side, 0, 0, tiny.height / side, (-x0 * tiny.width) / side, (-y0 * tiny.height) / side)
    t.drawImage(skin, 0, 0, skin.width / k, skin.height / k)
    const px = t.getImageData(0, 0, tiny.width, tiny.height).data
    const cell = Array.from({ length: CELLS * CELLS }, (_, i) => {
      let s = 0
      for (let y = 0; y < 8; y++)
        for (let x = 0; x < 8; x++) {
          const o = (((Math.floor(i / CELLS) * 8 + y) * tiny.width) + (i % CELLS) * 8 + x) * 4
          s += px[o] * 0.3 + px[o + 1] * 0.59 + px[o + 2] * 0.11
        }
      return 1 - s / 64 / 255
    })
    const lo = Math.min(...cell)
    const hi = Math.max(...cell)
    const value = (gx: number, gy: number) => (cell[clamp(gy, 0, CELLS - 1) * CELLS + clamp(gx, 0, CELLS - 1)] - lo) / (hi - lo || 1)
    // B-spline smoothing keeps the bands round, as Grad-CAM's upsampling does.
    const b = (f: number) => [(1 - f) ** 3 / 6, (3 * f ** 3 - 6 * f * f + 4) / 6, (-3 * f ** 3 + 3 * f * f + 3 * f + 1) / 6, f ** 3 / 6]
    const field = (x: number, y: number) => {
      const gx = ((x - x0) / side) * CELLS - 0.5
      const gy = ((y - y0) / side) * CELLS - 0.5
      const ix = Math.floor(gx)
      const iy = Math.floor(gy)
      const bx = b(gx - ix)
      const by = b(gy - iy)
      let s = 0
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) s += bx[i] * by[j] * value(ix - 1 + i, iy - 1 + j)
      return s
    }
    const q = 1.5
    const W = Math.ceil(w * q)
    const H = Math.ceil(h * q)
    const step = 6
    const cols = Math.ceil(W / step) + 2
    const rows = Math.ceil(H / step) + 2
    const grid = new Float32Array(cols * rows)
    let top = 0
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) top = Math.max(top, (grid[j * cols + i] = field((i * step) / q, (j * step) / q)))
    const image = new ImageData(W, H)
    const rgb = BANDS.map((s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)])
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const i = (x / step) | 0
        const j = (y / step) | 0
        const fx = x / step - i
        const fy = y / step - j
        const g = j * cols + i
        const v00 = grid[g]
        const v10 = grid[g + 1]
        const v01 = grid[g + cols]
        const v11 = grid[g + cols + 1]
        const v = ((v00 * (1 - fx) + v10 * fx) * (1 - fy) + (v01 * (1 - fx) + v11 * fx) * fy) / top
        const slope = (Math.hypot(v10 - v00, v01 - v00) / step / top) * BANDS.length
        const f = v * (BANDS.length - 0.02)
        const band = clamp(Math.floor(f), 0, BANDS.length - 1)
        // Distance to the nearest edge between bands, in pixels: that is where the outline block prints.
        const near = Math.round(f)
        const edge = near > 0 && near < BANDS.length ? clamp(1.7 - Math.abs(f - near) / Math.max(slope, 1e-5)) : 0
        const o = (y * W + x) * 4
        for (let m = 0; m < 3; m++) image.data[o + m] = lerp(rgb[band][m], [31, 33, 30][m], edge * 0.9)
        image.data[o + 3] = 255
      }
    const flat = document.createElement('canvas')
    flat.width = W
    flat.height = H
    flat.getContext('2d')!.putImageData(image, 0, 0)
    c.drawImage(flat, 0, 0, w, h)
    // The grid itself, and where the blot lies on it
    c.strokeStyle = '#F3E8CF'
    c.globalAlpha = 0.34
    c.lineWidth = 1
    c.beginPath()
    for (let i = -3; i <= CELLS + 3; i++) {
      c.moveTo(x0 + (i / CELLS) * side, 0)
      c.lineTo(x0 + (i / CELLS) * side, h)
      c.moveTo(0, y0 + (i / CELLS) * side)
      c.lineTo(w, y0 + (i / CELLS) * side)
    }
    c.stroke()
    c.globalAlpha = 0.85
    c.strokeStyle = C.sumi
    c.setLineDash([u * 0.012, u * 0.01])
    c.lineWidth = 1.8
    c.stroke(blot.layers[0].path)
    c.setLineDash([])
    c.globalAlpha = 1
  }

  const compose = () => {
    blot = cut(SEEDS[n])
    skin = plate(w, h, paintSkin)
    heat = plate(w, h, paintHeat)
  }

  return {
    resize(nw, nh) {
      w = nw
      h = nh
      u = Math.min(w, h * 0.85)
      compose()
      at.x = w * 0.6
      at.y = h * 0.52
    },
    tap() {
      n = (n + 1) % SEEDS.length
      compose()
    },
    draw({ t, dt, at: p }) {
      const r = u * 0.275
      const tx = p ? p.x * w : blot.x + (0.15 + Math.sin(t * 0.37) * 0.17) * u
      const ty = p ? p.y * h : blot.y + (0.15 + Math.sin(t * 0.53 + 1) * 0.12) * u
      const k = 1 - Math.exp(-dt * (p ? 7 : 1.6))
      at.tilt = lerp(at.tilt, clamp((tx - at.x) / u, -0.5, 0.5), 1 - Math.exp(-dt * 4))
      at.x += (tx - at.x) * k
      at.y += (ty - at.y) * k
      ctx.drawImage(skin, 0, 0, w, h)
      cartouche(ctx, u * 0.045, u * 0.045, '皮膚', clamp(u * 0.044, 19, 28))

      const handle = 0.86 + at.tilt * 0.3
      const body = (dx: number, dy: number, fill: string | null) => {
        ctx.save()
        ctx.translate(at.x + dx, at.y + dy)
        ctx.rotate(handle)
        const grip = new Path2D()
        grip.moveTo(r * 1.0, -u * 0.019)
        grip.lineTo(r * 1.2, -u * 0.017)
        grip.bezierCurveTo(r * 1.45, -u * 0.05, r * 2.6, -u * 0.043, r * 3.3, -u * 0.034)
        grip.lineTo(r * 3.3, u * 0.034)
        grip.bezierCurveTo(r * 2.6, u * 0.043, r * 1.45, u * 0.05, r * 1.2, u * 0.017)
        grip.lineTo(r * 1.0, u * 0.019)
        grip.closePath()
        if (fill) {
          ctx.fillStyle = fill
          ctx.fill(grip)
          ctx.beginPath()
          ctx.arc(0, 0, r * 1.07, 0, TAU)
          ctx.fill()
        } else {
          ctx.fillStyle = '#7A3A28'
          ctx.fill(grip)
          ctx.save()
          ctx.clip(grip)
          // Wood grain
          ctx.strokeStyle = '#5A281C'
          ctx.lineWidth = 1.3
          ctx.beginPath()
          for (let i = -3; i <= 3; i++) {
            ctx.moveTo(r * 1.25, i * u * 0.011)
            ctx.bezierCurveTo(r * 1.7, i * u * 0.016, r * 2.4, i * u * 0.008, r * 3.4, i * u * 0.013)
          }
          ctx.stroke()
          ctx.fillStyle = '#D2A65C'
          ctx.fillRect(r * 0.95, -u, r * 0.3, u * 2)
          ctx.fillStyle = C.sumi
          ctx.fillRect(r * 1.25, -u, u * 0.006, u * 2)
          ctx.restore()
          ctx.strokeStyle = C.sumi
          ctx.lineWidth = 2.2
          ctx.stroke(grip)
        }
        ctx.restore()
      }
      body(u * 0.022, u * 0.032, 'rgb(58 32 22 / 0.42)')
      body(0, 0, null)

      ctx.save()
      ctx.beginPath()
      ctx.arc(at.x, at.y, r, 0, TAU)
      ctx.clip()
      // A little larger under the glass
      const zoom = 1.16
      ctx.translate(at.x, at.y)
      ctx.scale(zoom, zoom)
      ctx.translate(-at.x, -at.y)
      ctx.drawImage(heat, 0, 0, w, h)
      ctx.restore()

      // Brass rim: dark, bright, dark
      for (const [rr, width, colour] of [[1.035, 0.036, C.sumi], [1.035, 0.024, '#D2A65C'], [1.005, 0.0045, C.sumi]] as const) {
        ctx.beginPath()
        ctx.arc(at.x, at.y, r * rr, 0, TAU)
        ctx.strokeStyle = colour
        ctx.lineWidth = u * width
        ctx.stroke()
      }
      // Two cuts of bare paper for the shine
      ctx.strokeStyle = '#F6EDD8'
      ctx.lineCap = 'round'
      ctx.lineWidth = u * 0.011
      ctx.beginPath()
      ctx.arc(at.x, at.y, r * 0.87, 3.55, 4.25)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(at.x, at.y, r * 0.87, 4.37, 4.5)
      ctx.stroke()
      ctx.lineCap = 'butt'
    },
  }
}
