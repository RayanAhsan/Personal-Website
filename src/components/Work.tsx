import { useEffect, useRef, useState } from 'react'
import { projects, type Project } from '@/content/projects'
import { clamp, lerp, smooth } from '@/lib/random'
import { calm, finePointer, goTo, gsap, jumpTo, ScrollTrigger } from '@/lib/motion'
import { Arrow } from './marks'
import { Picture, type PictureHandle } from './Picture'
import './work.css'

const FOLD = '(min-width: 1000px) and (min-height: 600px)'
const N = projects.length

/** Scroll budget, in screen heights. */
const WIDE = 0.55
const PUSH = 1.15
const HOLD = 0.85
const TURN = 0.95
const TOTAL = WIDE + PUSH + N * HOLD + (N - 1) * TURN + 0.15
const spreadAt = (i: number) => WIDE + PUSH + i * (HOLD + TURN) + HOLD * 0.4

/** Scroll position to: how far the camera has pushed in, and which spread it is looking at. */
function direct(p: number) {
  const push = smooth(WIDE, WIDE + PUSH, p)
  const q = clamp(p - WIDE - PUSH, 0, TOTAL)
  const i = Math.min(Math.floor(q / (HOLD + TURN)), N - 1)
  const rest = q - i * (HOLD + TURN)
  const focus = i === N - 1 ? N - 1 : i + smooth(HOLD, HOLD + TURN, rest)
  return { push, focus }
}

const Leaves = ({ p, picture, auto }: { p: Project; picture: (h: PictureHandle | null) => void; auto: boolean }) => (
  <>
    <figure className="leaf leaf-art">
      <div className="leaf-in">
        <Picture ref={picture} name={p.print} label={p.caption} auto={auto} hint={p.hint} />
        <figcaption>{p.caption}</figcaption>
      </div>
    </figure>
    <article className="leaf leaf-text" aria-labelledby={`${p.id}-title`}>
      <div className="leaf-in">
        <div className="sheet">
          <header>
            <span className="no" lang="ja" aria-hidden="true">
              {p.no}
            </span>
            <h3 id={`${p.id}-title`} tabIndex={-1}>
              {p.title}
            </h3>
            <p className="kind">
              {p.kind}
              <br />
              {p.date}
            </p>
          </header>
          <dl className="figures">
            {p.figures.map((f) => (
              <div key={f.value}>
                <dt>{f.label}</dt>
                <dd>{f.value}</dd>
              </div>
            ))}
          </dl>
          <div className="case">
            <p>
              <b>Problem</b> {p.problem}
            </p>
            <p>
              <b>What I built</b> {p.build}
            </p>
            <p>
              <b>A decision</b> {p.decision}
            </p>
          </div>
          <ol className="path" aria-label="How data moves through it">
            {p.path.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          <footer>
            <p className="stack">{p.stack.join(', ')}</p>
            <p className="links">
              {p.links.map((l) => (
                <a key={l.href} className="link" href={l.href} target="_blank" rel="noreferrer">
                  {l.label}
                  <span className="sr-only"> for {p.title}, opens in a new tab</span>
                  <Arrow />
                </a>
              ))}
              {p.note && <small>{p.note}</small>}
            </p>
          </footer>
        </div>
      </div>
    </article>
  </>
)

export function Work() {
  const root = useRef<HTMLElement>(null)
  const pictures = useRef<(PictureHandle | null)[]>([])
  const [folded, setFolded] = useState(false)
  const [now, setNow] = useState(-1)

  useEffect(() => {
    const m = matchMedia(FOLD)
    const change = () => setFolded(!calm && m.matches)
    change()
    m.addEventListener('change', change)
    return () => m.removeEventListener('change', change)
  }, [])

  /** Travel to a project and hand it the keyboard. */
  const jump = (i: number) => {
    const track = root.current!.querySelector<HTMLElement>('.byobu-track')!
    const heading = root.current!.querySelector<HTMLElement>(`#${projects[i].id}-title`)!
    goTo(track.getBoundingClientRect().top + window.scrollY + spreadAt(i) * window.innerHeight, heading)
  }

  // The folding screen
  useEffect(() => {
    if (!folded) return
    const el = root.current!
    const track = el.querySelector<HTMLElement>('.byobu-track')!
    const screen = el.querySelector<HTMLElement>('.byobu')!
    const leaves = [...el.querySelectorAll<HTMLElement>('.leaf')]
    const shades = leaves.map((l) => l.querySelector<HTMLElement>('.shade') ?? l.appendChild(Object.assign(document.createElement('i'), { className: 'shade' })))
    const floor = el.querySelector<HTMLElement>('.byobu-floor')!
    const title = el.querySelector<HTMLElement>('.work-title')!
    const index = el.querySelector<HTMLElement>('.work-index')!
    let W = 0
    let vw = 0
    let vh = 0
    let p = -1
    let target = 0
    let on = false
    let active = -2
    const tilt = { x: 0, y: 0, tx: 0, ty: 0 }
    const hinge = Array.from({ length: N * 2 + 1 }, () => ({ x: 0, z: 0 }))
    const angle = new Array<number>(N * 2).fill(0)

    const measure = () => {
      W = leaves[0].offsetWidth
      vw = window.innerWidth
      vh = window.innerHeight
      p = -1
    }

    const draw = () => {
      const { push, focus } = direct(p)
      // Every leaf hangs from the one before it. Work out the folds, then walk the hinges.
      for (let i = 0; i < N * 2; i++) {
        const art = i % 2 === 0
        const d = Math.abs(Math.floor(i / 2) - focus)
        const open = lerp(art ? 9 : 0, 73, smooth(0, 1, d))
        const a = (lerp(art ? 40 : 64, open, push) * Math.PI) / 180
        angle[i] = art ? -a : a
        hinge[i + 1].x = hinge[i].x - Math.cos(a) * W
        hinge[i + 1].z = hinge[i].z + Math.sin(angle[i]) * W
      }
      const f0 = Math.floor(focus)
      const f1 = Math.min(f0 + 1, N - 1)
      const k = focus - f0
      const span = -hinge[N * 2].x
      const eye = 2000
      // Seen whole, the screen runs in from the right margin and off the left of the room.
      const size = (vw * 1.32) / span
      const ax = lerp((-vw * 0.45) / size, lerp(hinge[f0 * 2 + 1].x, hinge[f1 * 2 + 1].x, k), push)
      const az = lerp(hinge[4].z, lerp(hinge[f0 * 2 + 1].z, hinge[f1 * 2 + 1].z, k), push)

      const back = eye - eye / size
      const turning = Math.sin(k * Math.PI)
      const dolly = lerp(back, -turning * W * 0.42, push)
      const yaw = lerp(-9, 0, push) + tilt.x * lerp(3, 1.3, push)
      const pitch = lerp(5, 0, push) - tilt.y * lerp(1.5, 0.7, push)
      const drop = lerp((vh * 0.21) / size, 0, push)
      floor.style.transform = `translate3d(-50%, -50%, 0) translate3d(0, ${leaves[0].offsetHeight / 2 + 2}px, -1200px) rotateX(90deg) scale(8)`
      screen.style.transform = `translate3d(0, ${drop}px, ${dolly}px) rotateX(${-pitch}deg) rotateY(${yaw}deg)`

      for (let i = 0; i < leaves.length; i++) {
        const h = hinge[i]
        const deg = (angle[i] * 180) / Math.PI
        const s = leaves[i].style
        const hidden = push > 0.98 && Math.abs(Math.floor(i / 2) - focus) > 1.6
        s.visibility = hidden ? 'hidden' : ''
        if (hidden) continue
        s.transform = `translate3d(${h.x - ax - W}px, 0, ${h.z - az}px) rotateY(${deg}deg)`
        // Leaves that turn from the light darken.
        shades[i].style.opacity = String(clamp((Math.abs(deg) / 90) * (deg < 0 ? 0.86 : 0.42)))
      }
      title.style.transform = `translate3d(0, ${-push * vh * 0.3}px, 0)`
      title.style.opacity = String(1 - smooth(0.02, 0.3, push))
      title.style.visibility = push > 0.32 ? 'hidden' : ''
      const shown = push > 0.75
      index.classList.toggle('is-on', shown)

      const next = push < 0.6 ? -1 : Math.round(focus)
      if (next !== active) {
        active = next
        setNow(next)
        leaves.forEach((l, i) => {
          const away = Math.floor(i / 2) !== active
          l.classList.toggle('is-away', away)
          if (away) l.dataset.hint = `Open ${projects[Math.floor(i / 2)].title}`
          else delete l.dataset.hint
        })
        pictures.current.forEach((h, i) => h?.play(on && i === active))
      }
    }

    const tick = (_: number, ms: number) => {
      const dt = Math.min(ms / 1000, 0.05)
      const r = clamp((window.scrollY - top) / vh, 0, TOTAL)
      target = r
      const was = p
      p = p < 0 ? target : lerp(p, target, 1 - Math.exp(-dt * 9))
      if (Math.abs(p - target) < 0.0004) p = target
      const tx = tilt.x
      const ty = tilt.y
      tilt.x = lerp(tilt.x, tilt.tx, 1 - Math.exp(-dt * 4))
      tilt.y = lerp(tilt.y, tilt.ty, 1 - Math.exp(-dt * 4))
      if (p !== was || Math.abs(tx - tilt.x) > 0.0005 || Math.abs(ty - tilt.y) > 0.0005) draw()
    }
    let top = 0
    const place = () => {
      top = track.getBoundingClientRect().top + window.scrollY
      measure()
    }
    const run = (go: boolean) => {
      if (go === on) return
      on = go
      if (go) gsap.ticker.add(tick)
      else gsap.ticker.remove(tick)
      pictures.current.forEach((h, i) => h?.play(on && i === active))
    }
    const move = (e: PointerEvent) => {
      tilt.tx = (e.clientX / vw) * 2 - 1
      tilt.ty = (e.clientY / vh) * 2 - 1
    }
    // Tabbing into a folded leaf opens it.
    const focus = (e: FocusEvent) => {
      const i = leaves.indexOf((e.target as HTMLElement).closest<HTMLElement>('.leaf')!)
      const spread = Math.floor(i / 2)
      if (i < 0 || spread === active || !(e.target as HTMLElement).matches('a')) return
      jumpTo(top + spreadAt(spread) * vh)
      p = spreadAt(spread)
      draw()
    }

    // Any other panel is a way to its project. Its own links and picture wait until it is open.
    const open = (e: MouseEvent) => {
      const i = leaves.indexOf((e.target as HTMLElement).closest<HTMLElement>('.leaf')!)
      const spread = Math.floor(i / 2)
      if (i < 0 || spread === active) return
      e.preventDefault()
      e.stopPropagation()
      jump(spread)
    }

    place()
    const st = ScrollTrigger.create({ trigger: track, start: 'top bottom', end: 'bottom top', onToggle: (s) => run(s.isActive), onRefresh: (s) => (place(), run(s.isActive)) })
    p = clamp((window.scrollY - top) / vh, 0, TOTAL)
    draw()
    if (finePointer) window.addEventListener('pointermove', move, { passive: true })
    screen.addEventListener('focusin', focus)
    screen.addEventListener('click', open, true)
    return () => {
      run(false)
      st.kill()
      window.removeEventListener('pointermove', move)
      screen.removeEventListener('focusin', focus)
      screen.removeEventListener('click', open, true)
      leaves.forEach((l) => l.removeAttribute('style'))
      shades.forEach((s) => s.remove())
      ;[screen, title].forEach((e) => e.removeAttribute('style'))
      setNow(-1)
    }
  }, [folded])

  // On small screens each project is a hanging scroll that unrolls as it arrives.
  useEffect(() => {
    if (folded || calm) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.byobu > li').forEach((li) => {
        gsap.fromTo(li, { '--roll': '78%' }, { '--roll': '0%', ease: 'none', scrollTrigger: { trigger: li, start: 'top 92%', end: 'top 30%', scrub: 0.4 } })
      })
    }, root)
    return () => ctx.revert()
  }, [folded])

  return (
    <section ref={root} id="work" className={`work solid ${folded ? 'is-folded' : 'is-hung'}`} data-tone="light" data-ground={folded ? undefined : '#35291f'} data-nav="work" aria-labelledby="work-title">
      <div className="scallop" aria-hidden="true" />
      <div className="byobu-track" style={folded ? { height: `${(TOTAL + 1) * 100}vh` } : undefined}>
        <div className="byobu-room">
          <div className="work-title">
            <p className="tag">
              <span lang="ja">作品</span>Selected work
            </p>
            <h2 id="work-title">Six things I built, and why they work the way they do</h2>
            {folded && <p className="work-note">Read it from right to left. Scroll, or click a panel to open it.</p>}
          </div>
          <div className="byobu-stage">
            <ol className="byobu">
              {folded && <li className="byobu-floor" aria-hidden="true" />}
              {projects.map((p, i) => (
                <li key={p.id} data-tone-of={p.tone}>
                  <Leaves p={p} auto={!folded} picture={(h) => (pictures.current[i] = h)} />
                </li>
              ))}
            </ol>
          </div>
          {folded && (
            <nav className="work-index" aria-label="Projects">
              <ol>
                {projects.map((p, i) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => jump(i)} aria-current={now === i ? 'true' : undefined}>
                      {p.title}
                    </button>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </div>
      </div>
    </section>
  )
}
