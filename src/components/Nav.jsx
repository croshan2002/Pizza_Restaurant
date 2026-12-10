import { scrollToId } from '../lib/smooth'

const LINKS = [
  ['menu', 'Menu'],
  ['visit', 'Visit'],
  ['faq', 'FAQ'],
]

const go = (id) => (e) => {
  e.preventDefault()
  scrollToId(id)
  history.replaceState(null, '', `#${id}`)
}

export default function Nav({ onToggleTheme, theme }) {
  const label = theme === 'light' ? 'Switch to dark theme' : 'Switch to light theme'
  return (
    <header className="nav">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <a className="logo" href="#top" onClick={go('top')} aria-label="Forno Adyar home">
        Forno Adyar
      </a>
      <nav className="nav__links" aria-label="Sections">
        {LINKS.map(([id, l]) => (
          <a key={id} href={`#${id}`} onClick={go(id)}>
            {l}
          </a>
        ))}
        <a href="/story.html">Story</a>
      </nav>
      <div className="nav__end">
        {/* Icon is driven by [data-theme] in CSS, so it is right on first paint. */}
        <button className="theme-toggle" onClick={onToggleTheme} aria-label={label} aria-pressed={theme === 'dark'} title={label}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <g className="sun">
              <circle cx="12" cy="12" r="4.2" />
              {Array.from({ length: 8 }).map((_, i) => {
                const a = (i / 8) * Math.PI * 2
                return <line key={i} x1={12 + Math.cos(a) * 7} y1={12 + Math.sin(a) * 7} x2={12 + Math.cos(a) * 9.2} y2={12 + Math.sin(a) * 9.2} />
              })}
            </g>
            <path className="moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
          </svg>
        </button>
        <a className="btn btn--sm" href="tel:+914440004747">
          Call to book
        </a>
      </div>
    </header>
  )
}
