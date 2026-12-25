import { useEffect, useRef } from 'react'
import { profile } from '@/content/profile'
import { calm, gsap, ScrollTrigger } from '@/lib/motion'
import { Still } from './Backdrop'
import './hero.css'

export function Hero() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        start: () => window.innerHeight * 0.62,
        end: 'max',
        onToggle: (s) => document.documentElement.classList.toggle('is-past', s.isActive),
      })
      if (calm) return
      // The title slip is lifted by the tide and goes under with everything else.
      gsap.to('.slip', { yPercent: -36, rotate: -3.2, ease: 'none', scrollTrigger: { start: 0, end: () => window.innerHeight * 0.5, scrub: 0.6 } })
      gsap.to('.slip', { autoAlpha: 0, ease: 'none', scrollTrigger: { start: () => window.innerHeight * 0.24, end: () => window.innerHeight * 0.52, scrub: 0.3 } })
      gsap.to('.hero-hint', { autoAlpha: 0, ease: 'none', scrollTrigger: { start: 10, end: 200, scrub: true } })
    }, ref)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={ref} id="top" className="hero" data-scene="sea" data-tone="light" aria-label="Rayan Ahsan">
      <Still name="sea" />
      <div className="hero-frame">
        <h1 className="sr-only">{profile.name}</h1>
        <div className="slip">
          <span className="slip-name" lang="ja" title="Rayan Ahsan, in katakana">
            {profile.kana}
          </span>
          <div className="slip-text">
            <p className="slip-line">{profile.line}</p>
            <p className="slip-role">
              {profile.now}
              <br />
              {profile.school}
            </p>
          </div>
        </div>
        <p className="hero-hint">Scroll to raise the tide</p>
      </div>
    </section>
  )
}
