import { seeded } from './random'

/** Paper grain for the solid sections, drawn once and shared through a CSS variable. */
export function layPaper(size = 320) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const ctx = c.getContext('2d')
  if (!ctx) return
  const rnd = seeded(19)
  const img = ctx.createImageData(size, size)
  for (let i = 0; i < size * size; i++) {
    const laid = Math.sin(((i / size) | 0) * (Math.PI / 4)) * 7
    const v = 128 + (rnd() - 0.5) * 54 + laid
    img.data.set([v, v, v, 150], i * 4)
  }
  ctx.putImageData(img, 0, 0)
  ctx.lineCap = 'round'
  for (let i = 0; i < 120; i++) {
    const x = rnd() * size
    const y = rnd() * size
    const a = rnd() * 6.28
    const l = 8 + rnd() * 30
    ctx.strokeStyle = rnd() < 0.5 ? `rgba(255,255,255,${0.1 + rnd() * 0.22})` : `rgba(0,0,0,${0.06 + rnd() * 0.16})`
    ctx.lineWidth = 0.5 + rnd() * 0.7
    for (const ox of [-size, 0, size])
      for (const oy of [-size, 0, size]) {
        ctx.beginPath()
        ctx.moveTo(x + ox, y + oy)
        ctx.quadraticCurveTo(x + ox + Math.cos(a) * l * 0.5 + 5, y + oy + Math.sin(a) * l * 0.5, x + ox + Math.cos(a + 0.5) * l, y + oy + Math.sin(a + 0.5) * l)
        ctx.stroke()
      }
  }
  // The same tile as plain light and dark flecks, for surfaces where blending would cost too much.
  const f = document.createElement('canvas')
  f.width = f.height = size
  const fctx = f.getContext('2d')!
  const flecks = fctx.createImageData(size, size)
  for (let i = 0; i < size * size; i++) {
    const v = (rnd() - 0.5) * 2
    flecks.data.set(v > 0 ? [255, 244, 220, v * 26] : [10, 5, 0, -v * 40], i * 4)
  }
  fctx.putImageData(flecks, 0, 0)
  f.toBlob((b) => b && document.documentElement.style.setProperty('--fleck', `url(${URL.createObjectURL(b)})`))
  c.toBlob((b) => b && document.documentElement.style.setProperty('--grain', `url(${URL.createObjectURL(b)})`))
}
