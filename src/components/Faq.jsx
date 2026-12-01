import { useState } from 'react'
import { FAQ } from '../lib/content'

// Accordion: the answer text is always in the HTML (crawlable); CSS grid rows animate open/closed.
export default function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section id="faq" className="band" aria-labelledby="faq-title">
      <div className="band__head">
        <h2 id="faq-title" className="h2">
          Questions about Forno Adyar
        </h2>
      </div>
      <div className="faq">
        {FAQ.map((f, i) => {
          const on = open === i
          return (
            <div key={f.q} className={`qa ${on ? 'on' : ''}`}>
              <h3>
                <button id={`q${i}`} aria-expanded={on} aria-controls={`a${i}`} onClick={() => setOpen(on ? -1 : i)}>
                  <span>{f.q}</span>
                  <span className="qa__mark" aria-hidden="true" />
                </button>
              </h3>
              <div id={`a${i}`} role="region" aria-labelledby={`q${i}`} className="qa__body">
                <div>
                  <p>{f.a}</p>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
