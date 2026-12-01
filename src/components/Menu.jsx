import { MENU } from '../lib/content'
import { inr } from '../lib/pizza'

export default function Menu({ onLoad }) {
  return (
    <section id="menu" className="band" aria-labelledby="menu-title">
      <div className="band__head">
        <h2 id="menu-title" className="h2">
          House pizzas
        </h2>
        <p className="lede">All 12 inches, baked to order. Put one on the peel to see it, then change anything you like.</p>
      </div>
      <ul className="menu">
        {MENU.map((m) => (
          <li key={m.id} className="dish">
            <div className="dish__head">
              <span className={`mark ${m.veg ? 'is-veg' : 'is-nonveg'}`} role="img" aria-label={m.veg ? 'Vegetarian' : 'Non-vegetarian'} />
              <h3 className="dish__name">{m.name}</h3>
              <span className="dish__leader" aria-hidden="true" />
              <p className="dish__price">{inr(m.price)}</p>
            </div>
            <p className="dish__text">{m.text}</p>
            <button className="link" onClick={() => onLoad(m)}>
              Put it on the peel
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
