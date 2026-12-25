import { useEffect, useRef, useState, type FormEvent } from 'react'
import { profile } from '@/content/profile'
import { byHand, post, type Letter } from '@/lib/mail'
import { calm, gsap } from '@/lib/motion'
import { Still } from './Backdrop'
import { visit } from './Header'
import { Lurker } from './Lurker'
import { Lines } from './Lines'
import { Arrow, Seal } from './marks'
import './contact.css'

type State = 'writing' | 'sending' | 'sent' | 'failed'
const base = import.meta.env.BASE_URL

export function Contact() {
  const ref = useRef<HTMLElement>(null)
  const status = useRef<HTMLParagraphElement>(null)
  const [state, setState] = useState<State>('writing')
  const [letter, setLetter] = useState<Letter>({ name: '', email: '', message: '' })

  useEffect(() => {
    if (calm) return
    const ctx = gsap.context(() => {
      gsap.from('.letter', { yPercent: 16, rotate: 2.4, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '.letter', start: 'top 85%' } })
      gsap.from('.card', { yPercent: 40, rotate: -2, autoAlpha: 0, duration: 1.2, ease: 'expo.out', delay: 0.35, scrollTrigger: { trigger: '.contact h2', start: 'top 70%' } })
    }, ref)
    return () => ctx.revert()
  }, [])

  const send = async (e: FormEvent) => {
    e.preventDefault()
    if (state === 'sending') return
    setState('sending')
    try {
      await post(letter)
      setState('sent')
    } catch {
      setState('failed')
    }
    status.current?.focus()
  }
  const field = (k: keyof Letter) => ({
    id: `letter-${k}`, name: k, required: true, value: letter[k],
    onChange: (e: { target: { value: string } }) => setLetter((l) => ({ ...l, [k]: e.target.value })),
  })

  return (
    <section ref={ref} id="contact" className="contact" data-scene="dusk" data-tone="light" data-ground="#1b2e35" data-nav="contact" aria-labelledby="contact-title">
      <Still name="dusk" />
      <div className="contact-top">
        <p className="tag">
          <span lang="ja">連絡</span>Contact
        </p>
        <Lines as="h2" id="contact-title" text="Have something worth building?" />
        <div className="card">
          <a className="card-mail" data-magnet href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
          <ul>
            <li>
              <a className="link" href={profile.linkedin} target="_blank" rel="noreferrer">
                LinkedIn<span className="sr-only">, opens in a new tab</span>
                <Arrow />
              </a>
            </li>
            <li>
              <a className="link" href={profile.github} target="_blank" rel="noreferrer">
                GitHub<span className="sr-only">, opens in a new tab</span>
                <Arrow />
              </a>
            </li>
            {profile.resumes.map((r, i) => (
              <li key={r.file}>
                {i === 0 && <span className="card-label">Résumé:</span>}
                <a className="link" href={base + r.file} target="_blank" rel="noreferrer">
                  {r.label}
                  <span className="sr-only"> (PDF, opens in a new tab)</span>
                  <Arrow />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="contact-desk">
        <form className="letter" data-state={state} onSubmit={send}>
          <p className="letter-open">Dear Rayan,</p>
          <label className="sr-only" htmlFor="letter-message">
            Your message
          </label>
          <textarea {...field('message')} rows={5} placeholder="Write here." />
          <div className="letter-from">
            <p>
              <label htmlFor="letter-name">From</label>
              <input {...field('name')} type="text" autoComplete="name" />
            </p>
            <p>
              <label htmlFor="letter-email">Reply to</label>
              <input {...field('email')} type="email" autoComplete="email" />
            </p>
          </div>
          <div className="letter-end">
            <p ref={status} tabIndex={-1} role="status" className="letter-status">
              {state === 'sending' && 'Sending your letter.'}
              {state === 'sent' && 'Your letter is on its way. Thank you for writing.'}
              {state === 'failed' && (
                <>
                  The letter could not be sent from here.{' '}
                  <a href={byHand(letter)}>Send it from your own mail app</a>, nothing you wrote is lost.
                </>
              )}
            </p>
            <button type="submit" className="stamp" data-magnet disabled={state === 'sending' || state === 'sent'}>
              <Seal />
              <span>{state === 'sent' ? 'Sent' : 'Send letter'}</span>
            </button>
          </div>
        </form>
      </div>

      <footer className="colophon">
        <Lurker />
        <p>
          <span lang="ja">奥付</span> © 2026 Rayan Ahsan. Every picture on this page is drawn by code, in WebGL and canvas. Set in
          Gloock, Zen Kaku Gothic New and Shippori Mincho.
        </p>
        <button type="button" className="link" onClick={() => visit('top')}>
          Back to the sea
        </button>
      </footer>
    </section>
  )
}
