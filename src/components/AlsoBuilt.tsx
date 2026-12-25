import { alsoBuilt } from '@/content/projects'
import { Arrow } from './marks'
import './also.css'

export const AlsoBuilt = () => (
  <section className="also solid grain" data-tone="dark" data-ground="#d9c9a2" aria-labelledby="also-title">
    <div className="scallop" aria-hidden="true" />
    <div className="also-in">
      <h2 id="also-title" className="tag">
        <span lang="ja">其の他</span>Also built
      </h2>
      <ul>
        {alsoBuilt.map((p) => (
          <li key={p.title}>
            <a href={p.href} target="_blank" rel="noreferrer">
              <h3>
                {p.title}
                <Arrow />
              </h3>
              <p>{p.what}</p>
              <p className="also-tools">
                {p.tools}
                <span>{p.year}</span>
              </p>
              <span className="sr-only">Code on GitHub, opens in a new tab</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  </section>
)
