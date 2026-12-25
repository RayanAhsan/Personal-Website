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

export const holdScroll = (hold: boolean) => (hold ? lenis?.stop() : lenis?.start())

/** Smooth scroll to a place in the page, then hand keyboard focus to it. */
export function goTo(target: HTMLElement | number, focus?: HTMLElement) {
  const done = () => focus?.focus({ preventScroll: true })
  if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4), force: true, onComplete: done })
  else {
    const y = typeof target === 'number' ? target : target.getBoundingClientRect().top + window.scrollY
    window.scrollTo(0, y)
    done()
  }
}

export { gsap, ScrollTrigger }
