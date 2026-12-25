import { lazy, Suspense, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import './lurker.css'

const Encounter = lazy(() => import('./Encounter'))

/** Something swims along the last waterline of the page. Pressing it is the only way to find out what. */
export function Lurker() {
  const [met, setMet] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  return (
    <>
      <div className="lurker">
        <button ref={button} type="button" aria-label="Something is moving in the water" aria-haspopup="dialog" onClick={() => setMet(true)}>
          <svg viewBox="0 0 150 56" aria-hidden="true">
            <path
              fill="currentColor"
              stroke="#d9b98c"
              strokeWidth="1.4"
              strokeLinejoin="round"
              d="M0 56C10 50 20 47 30 45l-7-6 3-6 4 2 1-8 6 4 4-5 5 9 4-2 1 6 3-1-3-9 5-2-3-9 8 2 0-9 8 5 5-10 7 11 7-5 1 10 8-2-3 9 5 2-3 9 4 1 1-6 4 2 5-9 4 5 6-4 1 8 4-2 3 6-7 6c12 2 24 5 34 11Z"
            />
            <path fill="none" stroke="#efe5cc" strokeWidth="1.6" strokeLinecap="round" d="M12 54c5-3 10-4 16-5M124 50c6 0 11 2 16 4M34 53c8-2 14-2 20-2M96 51c7 0 13 1 20 3" />
          </svg>
        </button>
      </div>
      {met && createPortal(
        <Suspense fallback={null}>
          <Encounter
            onClose={() => {
              setMet(false)
              button.current?.focus({ preventScroll: true })
            }}
          />
        </Suspense>,
        document.body,
      )}
    </>
  )
}
