import { useEffect, useRef } from 'react'
import { calm, gsap } from '@/lib/motion'

interface Props {
  as?: 'h2' | 'h3' | 'p'
  id?: string
  className?: string
  text: string
}

/** Text that rises line by line, as if out of water. Words stay selectable and are read as one sentence. */
export function Lines({ as: Tag = 'p', id, className, text }: Props) {
  const ref = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || calm) return
    const words = [...el.querySelectorAll<HTMLElement>('.w > span')]
    const ctx = gsap.context(() => {
      const reveal = () => {
        // Group the words by the line they landed on, at the moment they are needed.
        const tops = words.map((w) => w.parentElement!.offsetTop)
        const rows = [...new Set(tops)]
        gsap.to(words, { yPercent: 0, rotate: 0, duration: 1.15, ease: 'expo.out', delay: (i) => rows.indexOf(tops[i]) * 0.09 + i * 0.004 })
      }
      gsap.set(words, { yPercent: 112, rotate: 2.5, transformOrigin: '0 100%' })
      gsap.delayedCall(0, () => {
        const io = new IntersectionObserver(([e]) => e.isIntersecting && (io.disconnect(), reveal()), { rootMargin: '0px 0px -14% 0px' })
        io.observe(el)
      })
    }, el)
    return () => ctx.revert()
  }, [text])

  const words = text.split(' ')
  return (
    <Tag ref={ref} id={id} className={className}>
      {words.map((w, i) => (
        <span key={i}>
          <span className="w">
            <span>{w}</span>
          </span>
          {i < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </Tag>
  )
}
