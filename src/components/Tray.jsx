import { useRef, useState } from 'react'
import { TOPPINGS } from '../lib/content'
import { bridge } from '../lib/store'
import { inr } from '../lib/pizza'

// The topping tray. Tap (or Enter) a topping to scatter a handful over the pizza;
// drag it onto the pizza to drop a pinch exactly where you let go.
export default function Tray({ disabled, onScatter, onDrop }) {
  const [ghost, setGhost] = useState(null)
  const drag = useRef(null)

  const down = (t) => (e) => {
    if (disabled || e.button > 0) return
    drag.current = { t, x0: e.clientX, y0: e.clientY, moved: false, suppress: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 8) d.moved = true
    if (d.moved) setGhost({ t: d.t, x: e.clientX, y: e.clientY, over: !!bridge.toTable?.(e.clientX, e.clientY) })
  }
  const up = (e) => {
    const d = drag.current
    if (!d) return
    if (d.moved) {
      d.suppress = true
      const at = bridge.toTable?.(e.clientX, e.clientY)
      if (at) onDrop(d.t.id, at)
    }
    setGhost(null)
    setTimeout(() => (drag.current = null), 0)
  }
  const click = (t) => () => {
    if (drag.current?.suppress) return
    onScatter(t.id)
  }

  return (
    <>
      <ul className="tray" aria-label="Toppings">
        {TOPPINGS.map((t) => (
          <li key={t.id}>
            <button
              className="chip"
              style={{ '--c': t.colour }}
              disabled={disabled}
              onPointerDown={down(t)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              onClick={click(t)}
            >
              <span className={`chip__dot ${t.veg ? 'is-veg' : 'is-nonveg'}`} aria-hidden="true" />
              <span className="chip__name">
                <span className="full">{t.name}</span>
                <span className="short" aria-hidden="true">{t.short}</span>
              </span>
              <span className="chip__price">{inr(t.price)}</span>
            </button>
          </li>
        ))}
      </ul>
      {ghost && (
        <div
          className={`ghost ${ghost.over ? 'is-over' : ''}`}
          style={{ '--c': ghost.t.colour, transform: `translate(${ghost.x}px, ${ghost.y}px)` }}
          aria-hidden="true"
        >
          {ghost.t.name}
        </div>
      )}
    </>
  )
}
