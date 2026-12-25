import { useEffect, useRef } from 'react'
import { calm, gsap } from '@/lib/motion'
import { Still } from './Backdrop'
import { Lines } from './Lines'
import './intro.css'

export function Intro() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    if (calm) return
    const ctx = gsap.context(() => {
      gsap.from('.intro .tag', { autoAlpha: 0, y: 24, scrollTrigger: { trigger: '.intro-lead', start: 'top 82%' } })
      gsap.from('.intro-body > *', { autoAlpha: 0, y: 36, stagger: 0.12, scrollTrigger: { trigger: '.intro-body', start: 'top 82%' } })
    }, ref)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={ref} id="intro" className="intro" data-scene="pond" data-tone="light" data-ground="#1c5058" aria-labelledby="intro-title">
      <Still name="pond" />
      <div className="intro-lead">
        <p className="tag">
          <span lang="ja">序</span>Introduction
        </p>
        <Lines as="h2" id="intro-title" text="I’m Rayan, a computer engineering student at the University of Toronto and a software engineering intern at AMD." />
      </div>
      <div className="intro-body">
        <p>Most of my work sits where a model meets the software around it.</p>
        <p>
          At AMD that means agents that find out why a GPU test failed, and show their evidence. Outside work it has meant a cane that says what is
          in front of it, a language model tuned on cardiology questions, and a Transformer I wrote out by hand to see how it holds together.
        </p>
      </div>
    </section>
  )
}
