import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)
gsap.defaults({ ease: 'power3.out', duration: 1 })

const query = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches
/** Visitors who ask their system for less motion get composed stills and plain scrolling. */
export const calm = query('(prefers-reduced-motion: reduce)')
export const finePointer = query('(hover: hover) and (pointer: fine)')

let lenis: Lenis | null = null

export function startScrolling() {
  if (calm || lenis) return
  lenis = new Lenis({ lerp: 0.11, wheelMultiplier: 1, anchors: false })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis?.raf(t * 1000))
  gsap.ticker.lagSmoothing(500, 33)
}

/** Fonts, the folding screen and the window can all change the page's height. Re-read it when they do. */
export function keepMeasured() {
  const main = document.querySelector('main')
  if (!main) return () => undefined
  let height = main.offsetHeight
  let wait = 0
  const ro = new ResizeObserver(() => {
    if (Math.abs(main.offsetHeight - height) < 2) return
    height = main.offsetHeight
    clearTimeout(wait)
    wait = window.setTimeout(() => ScrollTrigger.refresh(), 120)
  })
  ro.observe(main)
  return () => {
    clearTimeout(wait)
    ro.disconnect()
  }
}

/** Smooth scroll to a place in the page, then hand keyboard focus to it. */
export function goTo(target: HTMLElement | number, focus?: HTMLElement, after?: () => void) {
  const done = () => {
    focus?.focus({ preventScroll: true })
    after?.()
  }
  if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4), force: true, onComplete: done })
  else {
    const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY
    window.scrollTo(0, y)
    done()
  }
}

/** Keep the page still while something is open over it. */
export function holdScroll(on: boolean) {
  const page = document.documentElement
  // Where the scrollbar takes up room, keep that room so nothing shifts sideways.
  page.style.scrollbarGutter = on && window.innerWidth > page.clientWidth ? 'stable' : ''
  page.classList.toggle('is-held', on)
  if (on) lenis?.stop()
  else lenis?.start()
}

/** Move there at once. Used when the keyboard is in charge and focus must never land off screen. */
export function jumpTo(y: number) {
  if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
  else window.scrollTo(0, y)
}

export { gsap, ScrollTrigger }
