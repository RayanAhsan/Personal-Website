import { useState } from 'react'
import { Set } from './marks'
import { toolGroups, type Tool } from '@/content/tools'
import './tools.css'

/** The kit, set as an index. Pointing at a tool picks out where it was used. */
export function Tools() {
  const [on, setOn] = useState<Tool | null>(null)

  return (
    <section id="tools" className="tools solid grain" data-tone="dark" data-ground="#cec5a8" aria-labelledby="tools-title">
      <div className="scallop" aria-hidden="true" />
      <div className="tools-in">
        <header>
          <h2 id="tools-title" className="tag">
            <span lang="ja">道具</span>Tools
          </h2>
          <p className="tools-hint">Point at a tool to see where I used it.</p>
        </header>
        <dl className={on ? 'is-on' : undefined} onPointerLeave={() => setOn(null)}>
          {toolGroups.map((g) => (
            <div key={g.title}>
              <dt>{g.title}</dt>
              <dd>
                <ul>
                  {g.tools.map((t) => (
                    <li key={t.name} className={on === t ? 'is-this' : undefined}>
                      {t.at ? (
                        <button type="button" aria-expanded={on === t} onPointerEnter={(e) => e.pointerType !== 'touch' && setOn(t)} onFocus={() => setOn(t)} onBlur={() => setOn(null)} onClick={() => setOn(t)}>
                          <Set>{t.name}</Set>
                          <span className="tool-at">
                            <span className="sr-only">, used in </span>
                            {t.at.join(', ')}
                          </span>
                        </button>
                      ) : (
                        <span onPointerEnter={() => setOn(null)}><Set>{t.name}</Set></span>
                      )}
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
