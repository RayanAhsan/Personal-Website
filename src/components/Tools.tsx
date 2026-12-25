import { useEffect, useRef, useState } from 'react'
import { Set } from './marks'
import { toolGroups, type Tool } from '@/content/tools'
import './tools.css'

/** The kit, set as an index. Pointing at a tool picks out where it was used. */
export function Tools() {
  const [on, setOn] = useState<Tool | null>(null)
  const list = useRef<HTMLDListElement>(null)

  // Keep the label on the page when the tool sits near the right edge.
  useEffect(() => {
    const label = list.current?.querySelector<HTMLElement>('.is-this .tool-at')
    if (!label) return
    label.style.translate = '0'
    const over = label.getBoundingClientRect().right - (document.documentElement.clientWidth - 16)
    if (over > 0) label.style.translate = `${-over}px`
  }, [on])

  return (
    <section id="tools" className="tools solid grain" data-tone="light" data-ground="#b14c2e" aria-labelledby="tools-title">
      <div className="scallop" aria-hidden="true" />
      <div className="tools-in">
        <header>
          <h2 id="tools-title" className="tag">
            <span lang="ja">道具</span>Tools
          </h2>
          <p className="tools-hint">Point at a tool to see where I used it.</p>
        </header>
        <dl ref={list} className={on ? 'is-on' : undefined} onPointerLeave={() => setOn(null)}>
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
