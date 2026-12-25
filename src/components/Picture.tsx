import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { calm, gsap } from '@/lib/motion'
import { prints, type PrintName } from '@/prints'
import type { Print, PrintMaker } from '@/prints/kit'

export interface PictureHandle {
  play(on: boolean): void
}
interface Props {
  /** One of the project prints, or a print of one's own. */
  name: PrintName | PrintMaker
  label: string
  /** Run whenever the picture is on screen. Otherwise the parent decides with `play`. */
  auto?: boolean
  /** What the cursor says over the picture. */
  hint?: string
  /** Start from the first moment instead of from a finished picture. */
  fresh?: boolean
}

const type = () => Promise.all([document.fonts.load('400 20px Gloock'), document.fonts.load('700 20px "Shippori Mincho B1"', '夜'), document.fonts.load('700 20px "Zen Kaku Gothic New"')])

/** A live print. It is composed once as soon as it is near the screen, then animated only while in view. */
export const Picture = forwardRef<PictureHandle, Props>(function Picture({ name, label, auto = false, hint, fresh = false }, handle) {
  const ref = useRef<HTMLCanvasElement>(null)
  const control = useRef<PictureHandle>({ play: () => undefined })
  useImperativeHandle(handle, () => ({ play: (on) => control.current.play(on) }), [])

  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let print: Print | undefined
    let time = 0
    let at: { x: number; y: number } | null = null
    let wanted = false
    let running = false
    let alive = true

    const fit = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!print || !w || !h) return
      const dpr = Math.min(window.devicePixelRatio, 2)
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      print.resize(w, h)
      // Run ahead so that even a still frame is a finished picture.
      if (!fresh || calm) for (let i = 0; i < 100; i++) print.draw({ t: (time += 1 / 25), dt: 1 / 25, at: null })
    }
    const tick = (_: number, ms: number) => {
      const dt = Math.min(ms / 1000, 0.05)
      print?.draw({ t: (time += dt), dt, at })
    }
    const sync = () => {
      const go = wanted && !!print && !calm
      if (go === running) return
      running = go
      if (go) gsap.ticker.add(tick)
      else gsap.ticker.remove(tick)
    }
    control.current.play = (on) => {
      wanted = on
      sync()
    }

    const near = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting || print) return
        near.disconnect()
        await type()
        if (!alive) return
        print = (typeof name === 'string' ? prints[name] : name)(ctx)
        fit()
        sync()
      },
      { rootMargin: '60% 60%' },
    )
    near.observe(canvas)

    const view = auto ? new IntersectionObserver(([e]) => control.current.play(e.isIntersecting), { threshold: 0.15 }) : null
    view?.observe(canvas)

    let size = ''
    const ro = new ResizeObserver(() => {
      const next = `${canvas.clientWidth}x${canvas.clientHeight}`
      if (next !== size) fit()
      size = next
    })
    ro.observe(canvas)

    const place = (e: PointerEvent) => ({ x: e.offsetX / canvas.clientWidth, y: e.offsetY / canvas.clientHeight })
    const move = (e: PointerEvent) => (at = place(e))
    const leave = () => (at = null)
    const tap = (e: MouseEvent) => {
      if (print?.tap) print.tap(e.offsetX / canvas.clientWidth, e.offsetY / canvas.clientHeight)
      if (calm && print) for (let i = 0; i < 140; i++) print.draw({ t: (time += 1 / 25), dt: 1 / 25, at: null })
    }
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerleave', leave)
    canvas.addEventListener('pointercancel', leave)
    canvas.addEventListener('click', tap)

    return () => {
      alive = false
      wanted = false
      sync()
      near.disconnect()
      view?.disconnect()
      ro.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('pointercancel', leave)
      canvas.removeEventListener('click', tap)
    }
  }, [name, auto, fresh])

  return <canvas ref={ref} role="img" aria-label={label} data-hint={hint} />
})
