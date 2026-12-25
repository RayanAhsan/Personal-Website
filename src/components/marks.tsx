/** Small drawn marks. Kept inline so they take the colour of the text around them. */
export const Arrow = () => (
  <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
    <path d="M1.5 10.5 10.4 1.6M3.4 1.5h7.1v7.1" />
  </svg>
)

/** Gloock's plus sign is a hairline, so figures and names borrow a sturdier one. */
export const Set = ({ children }: { children: string }) => (
  <>
    {children.split(/(\++)/).map((s, i) => (s.startsWith('+') ? (
      <span key={i} className="plus">
        {s}
      </span>
    ) : (
      s
    )))}
  </>
)

/** The seal: the name in katakana, cut in relief. Edges are chipped the way a used seal prints. */
export const Seal = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 60 60" aria-hidden="true">
    <path
      fill="var(--vermilion)"
      d="M4.2 3.1 20 2.4l1.8.9 14.6-.8 19.1.6 1.7 2-.4 14.8.8 2.1-.6 12.7.5 20.4-1.8 2.2-18 .2-1.6-.8-15.7.9-16-.3-1.8-2.3.3-17-.9-1.8.7-14.3-.4-16.6Z"
    />
    <path fill="none" stroke="#fbf1dc" strokeWidth="1.5" d="M7.6 7.2 52.6 6.8l.3 45.9-45.4.5Z" />
    <g fill="none" stroke="#fbf1dc" strokeWidth="3.5" strokeLinecap="square">
      <path d="M36.2 13.8h11M35.4 21h12.8c-.4 4.7-3.6 8.3-9.6 9.8" />
      <path d="M35.6 37.6l13.2-1.5c-.6 2.5-2 4.4-4.2 5.8M39.4 33.4l3.8 14.4" />
      <path d="M13.6 14.4l5.2 3.4M13.8 28.2c6.4-1 10.4-4.8 12.2-11.2" />
      <path d="M13.4 36.6h12.8M19.8 36.6c0 5.6-1.6 8.8-5.4 11.2" />
    </g>
  </svg>
)
