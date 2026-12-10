import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { PLACE, SIZES } from '../lib/content'
import { bill, inr } from '../lib/pizza'
import Tray from './Tray'
import SceneBoundary from './SceneBoundary'

const Scene = lazy(() => import('../three/Scene'))
const ease = [0.23, 1, 0.32, 1]

export default function Builder({ theme, mounted, size, setSize, preset, pieces, baked, status, actions }) {
  const ref = useRef()
  const [active, setActive] = useState(true)
  const radius = SIZES.find((s) => s.id === size).radius
  const b = bill(size, pieces, preset)

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => setActive(e.isIntersecting), { rootMargin: '100px' })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [])

  return (
    <section id="top" className="builder" aria-labelledby="hero-title">
      <div className="builder__copy">
        <h1 id="hero-title" className="h1">
          Wood-fired pizza in Adyar. Build yours on the peel.
        </h1>
        <p className="summary">{PLACE.summary}</p>
        <a className="story-link" href="/story.html">
          <span aria-hidden="true">▶</span> Watch an evening at Forno Adyar: a scroll story
        </a>

        <fieldset className="sizes" disabled={baked}>
          <legend>Size</legend>
          {SIZES.map((s) => (
            <label key={s.id} className="size">
              <input type="radio" name="size" value={s.id} checked={size === s.id} onChange={() => setSize(s.id)} />
              <span>
                {s.inches}″ <small>{inr(s.price)}</small>
              </span>
            </label>
          ))}
        </fieldset>

        <h2 className="tray__title">Toppings</h2>
        <p className="tray__hint">Tap to scatter a handful, or drag one onto the pizza. Tap a piece on the pizza to pick it off.</p>
        <Tray disabled={baked} onScatter={actions.scatter} onDrop={actions.dropAt} />
      </div>

      <div className="peel">
        <div className="peel__stage" ref={ref}>
          {mounted && (
            <SceneBoundary>
              <Suspense fallback={null}>
                <Scene theme={theme} radius={radius} pieces={pieces} baked={baked} onPick={actions.pick} active={active} />
              </Suspense>
            </SceneBoundary>
          )}
        </div>

        <div className="ticket" aria-live="polite">
          <div className="ticket__lines">
            <p className="ticket__head">
              {b.preset ? `${b.preset.name}, house pizza` : `${b.size.inches}″ ${b.veg ? 'vegetarian ' : ''}pizza`}
              <span>{inr(b.preset ? b.preset.price : b.size.price)}</span>
            </p>
            <ul>
              <AnimatePresence initial={false} mode="popLayout">
                {b.lines.map((l) => (
                  <motion.li
                    key={l.id}
                    layout
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                    transition={{ duration: 0.2, ease }}
                  >
                    {l.name}
                    {l.extra ? ' (extra)' : ''}
                    <span>{b.preset ? 'included' : inr(l.price)}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            {!b.lines.length && <p className="ticket__empty">{b.preset ? 'Tomato, fior di latte and basil.' : 'No toppings yet. That is a cheese pizza, which is allowed.'}</p>}
            {b.preset && <p className="ticket__empty">House price. Change anything and it is priced as build-your-own.</p>}
          </div>
          <div className="ticket__foot">
            <p className="ticket__total">{inr(b.total)}</p>
            {!baked ? (
              <button className="btn" onClick={actions.bake}>
                Bake it
              </button>
            ) : (
              <button className="btn" onClick={actions.order}>
                Order this pizza
              </button>
            )}
            <button className="link" onClick={actions.reset} disabled={!pieces.length && !baked}>
              Start over
            </button>
          </div>
          <p className="ticket__status" role="status">
            {status}
          </p>
        </div>
      </div>
    </section>
  )
}
