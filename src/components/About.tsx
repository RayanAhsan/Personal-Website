import { useEffect, useRef, useState } from 'react'
import { calm, gsap } from '@/lib/motion'
import { Lines } from './Lines'
import './about.css'

const PARTS = {
  softmax: ['softmax', 'Turns the scores into shares that add up to one.'],
  q: ['Q', 'What each word is looking for.'],
  k: ['K', 'What each word has to offer. Multiplied with Q, it gives a score for every pair.'],
  d: ['√dₖ', 'Keeps the scores small. Without it, softmax settles on one answer and stops learning.'],
  v: ['V', 'What each word passes on, mixed by those shares.'],
} as const
type Part = keyof typeof PARTS

export function About() {
  const ref = useRef<HTMLElement>(null)
  const [part, setPart] = useState<Part>('q')

  useEffect(() => {
    if (calm) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.about-copy > p').forEach((el) => gsap.from(el, { autoAlpha: 0, y: 34, scrollTrigger: { trigger: el, start: 'top 86%' } }))
      gsap.fromTo('.eq', { xPercent: 5 }, { xPercent: -5, ease: 'none', scrollTrigger: { trigger: '.eq-box', start: 'top bottom', end: 'bottom top', scrub: 0.8 } })
    }, ref)
    return () => ctx.revert()
  }, [])

  const token = (id: Part, label: React.ReactNode) => (
    <button type="button" className="tok" aria-pressed={part === id} aria-label={`${PARTS[id][0]}: ${PARTS[id][1]}`} onPointerEnter={(e) => e.pointerType !== 'touch' && setPart(id)} onFocus={() => setPart(id)} onClick={() => setPart(id)}>
      {label}
    </button>
  )

  return (
    <section ref={ref} id="about" className="about solid grain" data-tone="light" data-ground="#b14c2e" data-nav="about" aria-labelledby="about-title">
      <div className="scallop" aria-hidden="true" />
      <div className="about-in">
        <div className="about-head">
          <p className="tag">
            <span lang="ja">人物</span>About
          </p>
          <Lines as="h2" id="about-title" text="I learn things by building them again." />
        </div>
        <div className="about-copy">
          <p>
            Reading about attention left me with questions. Writing it in PyTorch, one matrix at a time, answered them. I have done the same
            with the paper behind retrieval-augmented generation, and with a board game written in Verilog for an FPGA.
          </p>
          <p>
            What I am after is the mathematics and the fundamentals underneath. Once those are clear, the choice of framework is a small one.
          </p>
          <p>
            The problems I like best belong to somebody: a person walking with a cane, or an engineer waiting to hear why a test run failed.
          </p>
          <p>
            This site is the same habit. The sea, the koi and the paper are drawn by code when the page opens. Away from the screen I swim
            competitively, and I build and fly RC planes.
          </p>
        </div>
      </div>
      <div className="eq-box">
        <div className="eq" role="group" aria-label="Scaled dot-product attention: softmax of Q times K transposed, over the square root of d k, times V">
          {token('softmax', <span className="eq-word">softmax</span>)}
          <span className="eq-paren" aria-hidden="true">(</span>
          <span className="eq-frac">
            <span>
              {token('q', 'Q')}
              {token('k', <>K<sup className="eq-t" /></>)}
            </span>
            <i aria-hidden="true" />
            <span>
              {token('d', (
                <>
                  <svg viewBox="0 0 60 100" preserveAspectRatio="none" aria-hidden="true">
                    <path fill="none" stroke="currentColor" vectorEffect="non-scaling-stroke" d="M3 60l13-7 16 43L55 0h6" />
                  </svg>
                  <span className="eq-root">d<sub>k</sub></span>
                </>
              ))}
            </span>
          </span>
          <span className="eq-paren" aria-hidden="true">)</span>
          {token('v', 'V')}
        </div>
        <p className="eq-note" aria-live="polite">
          <b>{PARTS[part][0]}</b> {PARTS[part][1]}
        </p>
      </div>
    </section>
  )
}
