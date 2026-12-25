import { useEffect, useRef, useState } from 'react'
import { sections } from '@/content/profile'
import { goTo, gsap, ScrollTrigger } from '@/lib/motion'
import { Seal } from './marks'
import './header.css'

/** While the page is travelling to a section the header stays put. */
let jumping = false

/** Jump to a section by its id. Shared by the header, the skip link and the footer. */
export function visit(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  const heading = el.querySelector<HTMLElement>('h2, h1') ?? el
  heading.tabIndex = -1
  try {
    history.replaceState(null, '', id === 'top' ? location.pathname + location.search : `#${id}`)
  } catch {
    // Some embedded views do not allow the address to change.
  }
  jumping = true
  goTo(id === 'top' ? 0 : el, heading, () => (jumping = false))
}

export function Header() {
  const [active, setActive] = useState('')
  const [tone, setTone] = useState('light')
  const [ground, setGround] = useState('')
  const [away, setAway] = useState(false)
  const list = useRef<HTMLUListElement>(null)
  const stroke = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const ctx = gsap.context(() => {
      document.querySelectorAll<HTMLElement>('[data-tone]').forEach((el) =>
        ScrollTrigger.create({ trigger: el, start: 'top 36px', end: 'bottom 36px', onToggle: (s) => {
          if (!s.isActive) return
          setTone(el.dataset.tone!)
          setGround(el.dataset.ground ?? '')
        } }),
      )
      // Out of the way while reading on, back as soon as the reader turns around.
      let turn = window.scrollY
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (s) => {
          const y = s.scroll()
          if (s.direction > 0 ? y < turn : y > turn) turn = y
          if (jumping) turn = y
          if (y - turn > 90) setAway(true)
          else if (turn - y > 40 || y < 200) setAway(false)
          if (Math.abs(y - turn) > 400) turn = y - Math.sign(y - turn) * 400
        },
      })
      document.querySelectorAll<HTMLElement>('[data-nav]').forEach((el) =>
        ScrollTrigger.create({ trigger: el, start: 'top 45%', end: 'bottom 45%', onToggle: (s) => setActive((a) => (s.isActive ? el.dataset.nav! : a === el.dataset.nav ? '' : a)) }),
      )
    })
    return () => ctx.revert()
  }, [])

  // One brush stroke, which travels to whichever section is being read.
  useEffect(() => {
    const link = list.current?.querySelector<HTMLElement>(`[href="#${active}"]`)
    const s = stroke.current
    if (!s) return
    if (!link) {
      gsap.to(s, { scaleX: 0, duration: 0.5, transformOrigin: '100% 50%', overwrite: true })
      return
    }
    const hidden = Number(gsap.getProperty(s, 'scaleX')) < 0.05
    const to = { x: link.offsetLeft - 5, width: link.offsetWidth + 10 }
    if (hidden) gsap.set(s, { ...to, scaleX: 0, transformOrigin: '0% 50%' })
    gsap.to(s, { ...to, scaleX: 1, duration: 0.8, ease: 'expo.out', overwrite: true })
  }, [active])

  const go = (id: string) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return
    e.preventDefault()
    visit(id)
  }

  return (
    <header className={`head ${away && ground ? 'is-away' : ''}`} data-on={tone} style={{ '--ground': ground || 'transparent' } as React.CSSProperties}>
      <a className="head-seal" data-magnet href="#top" onClick={go('top')} aria-label="Rayan Ahsan, back to top">
        <Seal />
        <span aria-hidden="true">Rayan Ahsan</span>
      </a>
      <nav aria-label="Sections">
        <ul ref={list}>
          {sections.map((s) => (
            <li key={s.id}>
              <a data-magnet href={`#${s.id}`} onClick={go(s.id)} aria-current={active === s.id ? 'location' : undefined}>
                {s.label}
              </a>
            </li>
          ))}
        </ul>
        <span ref={stroke} className="head-stroke" aria-hidden="true">
          <svg viewBox="0 0 100 10" preserveAspectRatio="none">
            <path fill="currentColor" d="M0 5.4C6 2.2 16 3 28 2.6 46 2 64 1.2 82 2.4c7 .5 13 1.2 18 3-6 .3-10 .2-15 .8-10 1-24 .9-38 1.4C32 8 18 9.4 8 8.4 4 8 1 7 0 5.4Z" />
          </svg>
        </span>
      </nav>
    </header>
  )
}
