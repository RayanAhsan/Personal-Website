import { useEffect, useRef } from 'react'
import { posts, school, type Post } from '@/content/experience'
import { calm, gsap } from '@/lib/motion'
import { Still } from './Backdrop'
import { Set } from './marks'
import { Lines } from './Lines'
import './experience.css'

const Figures = ({ of }: { of: NonNullable<Post['figures']> }) => (
  <dl className="xp-figures">
    {of.map((f) => (
      <div key={f.label}>
        <dt>{f.label}</dt>
        <dd>
          <Set>{f.value}</Set>
        </dd>
      </div>
    ))}
  </dl>
)

export function Experience() {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    if (calm) return
    const ctx = gsap.context(() => {
      gsap.utils.toArray<HTMLElement>('.xp-points li, .xp-figures > div, .xp-lead').forEach((el) =>
        gsap.from(el, { autoAlpha: 0, y: 30, duration: 0.9, scrollTrigger: { trigger: el, start: 'top 88%' } }),
      )
    }, ref)
    return () => ctx.revert()
  }, [])

  return (
    <section ref={ref} id="experience" className="xp" data-scene="falls" data-tone="dark" data-ground="#e6dabd" data-nav="experience" aria-labelledby="xp-title">
      <Still name="falls" />
      <div className="xp-col">
        <p className="tag">
          <span lang="ja">経歴</span>Experience
        </p>
        <Lines as="h2" id="xp-title" text="Climbing the falls" />
        <p className="xp-saying">
          <span lang="ja">鯉の滝登り</span>
          <span>“A koi climbing a waterfall.” In Japanese, a way to describe someone working their way up.</span>
        </p>

        {posts.map((p) => (
          <article key={p.id} className={`post post-${p.id}`} aria-labelledby={`post-${p.id}`}>
            <p className="post-when">
              <time>{p.from}</time>
              <span className="sr-only"> to </span>
              <i aria-hidden="true" />
              <time>{p.to}</time>
            </p>
            <div className="post-body">
              <header>
                <h3 id={`post-${p.id}`}>{p.org}</h3>
                <p>
                  <b>{p.role}</b>
                  <br />
                  {p.unit}
                  <br />
                  {p.place}
                </p>
              </header>
              {p.lead && <p className="xp-lead">{p.lead}</p>}
              {p.figures && <Figures of={p.figures} />}
              <ul className="xp-points">
                {p.points.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <p className="xp-stack">{p.stack.join(', ')}</p>
            </div>
          </article>
        ))}

        <article className="post post-school" aria-labelledby="post-school">
          <p className="post-when">
            <time>{school.from}</time>
            <span className="sr-only"> to </span>
            <i aria-hidden="true" />
            <time>{school.to}</time>
          </p>
          <div className="post-body">
            <header>
              <h3 id="post-school">{school.org}</h3>
              <p>
                <b>{school.role}</b>
                <br />
                {school.detail}
              </p>
            </header>
            <p className="xp-stack">Coursework includes {school.courses.slice(0, -1).join(', ')} and {school.courses.at(-1)}.</p>
          </div>
        </article>
      </div>
    </section>
  )
}
