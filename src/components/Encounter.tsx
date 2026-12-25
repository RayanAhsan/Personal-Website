import { useEffect, useRef } from 'react'
import { profile } from '@/content/profile'
import { holdScroll } from '@/lib/motion'
import { kaiju } from '@/prints/kaiju'
import { Picture } from './Picture'

/** Loaded only for the visitors who find it. */
export default function Encounter({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const el = ref.current!
    el.showModal()
    el.scrollTop = 0
    holdScroll(true)
    return () => {
      holdScroll(false)
      el.close()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="encounter"
      data-lenis-prevent
      aria-labelledby="encounter-title"
      onClose={onClose}
      // The sheet fills the dialog, so a press on the dialog itself is a press outside the sheet.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="encounter-sheet">
        <Picture name={kaiju} fresh auto label="Godzilla rising out of the sea at sunset, in the style of a woodblock print" hint="Click him" />
        <div className="encounter-text">
          <p className="tag">
            <span lang="ja">怪獣</span>Kaiju
          </p>
          <h2 id="encounter-title">You found him.</h2>
          <p>
            I’m a massive kaiju fan. I have watched all {profile.godzillaFilms} Godzilla movies, multiple times each, and I regret none of it.
          </p>
          <p>Click him if you want to see what the plates are for.</p>
          <button type="button" className="link" onClick={onClose} autoFocus>
            Let him go back to sleep
          </button>
        </div>
      </div>
    </dialog>
  )
}
