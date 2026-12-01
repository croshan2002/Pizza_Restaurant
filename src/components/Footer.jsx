import { PLACE, LAST_UPDATED } from '../lib/content'

export default function Footer() {
  const date = new Date(LAST_UPDATED).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
  return (
    <footer className="footer">
      <p className="footer__mark">Forno Adyar</p>
      <p>
        {PLACE.legalName}, {PLACE.street}, {PLACE.city}. Write to <a href={`mailto:${PLACE.email}`}>{PLACE.email}</a>
      </p>
      <p>
        Page last updated <time dateTime={LAST_UPDATED}>{date}</time>. Concept restaurant page built with React Three Fiber, Rapier physics and Motion.
      </p>
    </footer>
  )
}
