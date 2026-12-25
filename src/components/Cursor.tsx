import { useEffect, useRef, useState } from 'react'
import { calm, finePointer, gsap } from '@/lib/motion'
import './cursor.css'

/**
 * An ink ring that trails the pointer. It closes in on anything that can be pressed, and over a
 * live print it opens into a slip saying what the print responds to. The system cursor stays.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(false)
  useEffect(() => setActive(finePointer && !calm), [])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const slip = el.querySelector('span')!
    const x = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3' })
    const y = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3' })
    let first = true
    let held: HTMLElement | null = null
    let pull: ((x: number, y: number) => void) | null = null

    const release = () => {
      if (held) gsap.to(held, { x: 0, y: 0, duration: 0.9, ease: 'elastic.out(1, 0.45)', overwrite: true })
      held = null
      pull = null
    }
    const move = (e: PointerEvent) => {
      if (first) {
        gsap.set(el, { x: e.clientX, y: e.clientY })
        first = false
      }
      x(e.clientX)
      y(e.clientY)
      const at = e.target as Element
      const print = at.closest<HTMLElement>('[data-hint]')
      const press = at.closest('a, button')
      el.dataset.over = print ? 'print' : press ? 'press' : at.closest('input, textarea, label') ? 'write' : ''
      if (print) {
        slip.textContent = print.dataset.hint!
        el.classList.toggle('is-left', e.clientX + slip.offsetWidth + 40 > window.innerWidth)
      }

      const magnet = at.closest<HTMLElement>('[data-magnet]')
      if (magnet !== held) {
        release()
        if (magnet) {
          held = magnet
          const mx = gsap.quickTo(magnet, 'x', { duration: 0.4, ease: 'power3' })
          const my = gsap.quickTo(magnet, 'y', { duration: 0.4, ease: 'power3' })
          pull = (px, py) => (mx(px), my(py))
        }
      }
      if (held && pull) {
        const r = held.getBoundingClientRect()
        const ox = Number(gsap.getProperty(held, 'x'))
        const oy = Number(gsap.getProperty(held, 'y'))
        pull((e.clientX - (r.left - ox) - r.width / 2) * 0.18, (e.clientY - (r.top - oy) - r.height / 2) * 0.28)
      }
    }
    const hide = () => {
      el.dataset.over = 'gone'
      first = true
      release()
    }
    // What was under the pointer may change once it is pressed, so the slip waits for the next move.
    const press = () => (el.dataset.over = '')
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', press, { passive: true })
    document.documentElement.addEventListener('pointerleave', hide)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', press)
      document.documentElement.removeEventListener('pointerleave', hide)
      release()
    }
  }, [active])

  if (!active) return null
  return (
    <div ref={ref} className="cursor" data-over="gone" aria-hidden="true">
      <svg viewBox="0 0 60 60">
        <path
          fill="var(--vermilion)"
          d="M33 3.200C18 1.600 4.400 12.600 3.200 28.300 2 44.300 13.200 56.300 28.600 57c15 .7 27.600-10.600 28.200-25.700C57.300 19.700 50.300 9.800 40.200 5.600c8.300 5.500 13 14.400 12.400 24.700C51.800 43.400 41.300 52.700 28.900 52.100 16.200 51.500 7.200 41.500 8 28.700 8.900 15.700 19.600 6.400 32.600 7.100c2.700.1 3-3.600.4-3.900Z"
        />
      </svg>
      <span />
    </div>
  )
}
