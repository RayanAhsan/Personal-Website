import { useEffect, useRef } from 'react'
import type { SceneName, Stage } from '@/gl/Stage'
import { calm, gsap, ScrollTrigger } from '@/lib/motion'

const later = (ms: number) => new Promise((r) => setTimeout(r, ms))

/** The full opening plays once a visit. Storage can be refused, in which case it simply plays again. */
const seen = () => {
  try {
    return sessionStorage.getItem('printed') !== null
  } catch {
    return false
  }
}
const remember = () => {
  try {
    sessionStorage.setItem('printed', '1')
  } catch {
    // Nothing to do: the opening is only a nicety.
  }
}

/** Uncover the interface around the picture. */
const reveal = () => {
  const root = document.documentElement
  root.classList.add('is-open')
  remember()
}

/** The live canvas behind the page, and the opening in which the first picture is printed. */
export function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const root = document.documentElement
    let stage: Stage | undefined
    let gone = false
    const undo: (() => void)[] = []
    const on = <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void) => {
      window.addEventListener(type, fn, { passive: true })
      undo.push(() => window.removeEventListener(type, fn))
    }

    const start = async () => {
      const [mod] = await Promise.all([
        import('@/gl/Stage'),
        // The name is cut from this typeface, so it has to be here before the block is.
        Promise.race([document.fonts.load('400 100px Gloock'), later(3500)]),
      ])
      if (gone || !ref.current) return
      try {
        stage = new mod.Stage(ref.current)
      } catch {
        root.classList.add('is-flat')
        reveal()
        return
      }
      const live = stage

      if (calm) {
        stills(live)
        let wait = 0
        on('resize', () => {
          clearTimeout(wait)
          wait = window.setTimeout(() => stills(live), 300)
        })
        reveal()
        return
      }

      let width = window.innerWidth
      on('resize', () => {
        // Phones fire a resize whenever the address bar slides away; only a new width matters there.
        if (window.innerWidth === width && matchMedia('(pointer: coarse)').matches) return
        width = window.innerWidth
        live.measure()
      })
      const refresh = () => live.measure()
      ScrollTrigger.addEventListener('refresh', refresh)
      undo.push(() => ScrollTrigger.removeEventListener('refresh', refresh))
      on('pointermove', (e) => e.pointerType !== 'touch' && live.point(e.clientX, e.clientY))
      on('pointerdown', (e) => {
        live.point(e.clientX, e.clientY)
        live.tap(e.clientX, e.clientY)
      })

      const tick = (t: number) => live.tick(t)
      gsap.ticker.add(tick)
      undo.push(() => gsap.ticker.remove(tick))
      open(live, on)
      await later(root.classList.contains('is-open') ? 300 : 4200)
      if (!gone) await live.prepare()
    }

    /** Outline, paper, colours, then the sun. Any sign of impatience finishes the print at once. */
    const open = (live: Stage, on: <K extends keyof WindowEventMap>(type: K, fn: (e: WindowEventMap[K]) => void) => void) => {
      const sea = live.sea
      if (!sea) return
      root.classList.add('is-inking')
      if (window.scrollY > 40) {
        reveal()
        return
      }
      sea.printing = 0
      const quick = seen()
      const press = gsap.to(sea, { printing: 1, duration: quick ? 1.3 : 3.7, ease: 'none', onComplete: reveal })
      const names = gsap.delayedCall(quick ? 0.5 : 2.3, reveal)
      undo.push(() => (press.kill(), names.kill()))
      const hurry = () => press.isActive() && press.timeScale(6)
      on('wheel', hurry)
      on('pointerdown', hurry)
      on('keydown', hurry)
      on('touchmove', hurry)
    }

    /** With reduced motion each section gets one composed picture instead of a live scene. */
    const stills = (live: Stage) => {
      document.querySelectorAll<HTMLElement>('[data-scene]').forEach((el) => {
        const frame = el.querySelector<HTMLElement>('.still > div')
        if (!frame) return
        frame.replaceChildren(live.still(el.dataset.scene as SceneName, window.innerWidth / window.innerHeight, Math.min(window.innerHeight, 1100)))
      })
    }

    start()
    return () => {
      gone = true
      undo.forEach((f) => f())
      stage?.dispose()
    }
  }, [])

  return <canvas ref={ref} className="backdrop" aria-hidden="true" />
}

/** Holds the picture when the live canvas is not running. */
export const Still = ({ name }: { name: SceneName }) => (
  <div className={`still still-${name}`} aria-hidden="true">
    <div />
  </div>
)
