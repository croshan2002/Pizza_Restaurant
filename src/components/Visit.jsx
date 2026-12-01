import { useEffect, useState } from 'react'
import { HOURS, PLACE } from '../lib/content'

const fmt = (t) => {
  const [h, m] = t.split(':').map(Number)
  const ap = h >= 12 ? 'pm' : 'am'
  const hh = h % 12 || 12
  return m ? `${hh}:${String(m).padStart(2, '0')} ${ap}` : `${hh} ${ap}`
}

// "Open now" depends on the visitor's clock, so it is worked out after mount only (Chennai time).
function useNow() {
  const [now, setNow] = useState(null)
  useEffect(() => {
    const tick = () => {
      const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date())
      const get = (k) => parts.find((p) => p.type === k)?.value
      setNow({ day: get('weekday'), mins: Number(get('hour')) * 60 + Number(get('minute')) })
    }
    tick()
    const id = setInterval(tick, 60000)
    return () => clearInterval(id)
  }, [])
  return now
}

export default function Visit() {
  const now = useNow()
  const today = now && HOURS.find((h) => h.day === now.day)
  const toMin = (t) => Number(t.split(':')[0]) * 60 + Number(t.split(':')[1])
  const open = today?.open && now.mins >= toMin(today.open) && now.mins < toMin(today.close)

  return (
    <section id="visit" className="band" aria-labelledby="visit-title">
      <div className="band__head">
        <h2 id="visit-title" className="h2">
          Find us in Adyar
        </h2>
        {now && (
          <p className={`open ${open ? 'is-open' : ''}`}>
            {open ? `Open now, until ${fmt(today.close)}` : today?.open ? `Closed now. Today ${fmt(today.open)} to ${fmt(today.close)}` : 'Closed today'}
          </p>
        )}
      </div>
      <div className="visit">
        <div>
          <address className="addr">
            {PLACE.name}
            <br />
            {PLACE.street}
            <br />
            {PLACE.city} {PLACE.postcode}, {PLACE.region}
          </address>
          <p className="visit__links">
            <a className="btn" href={`tel:${PLACE.phone.replace(/\s/g, '')}`}>
              Call {PLACE.phoneDisplay}
            </a>
            <a className="link" href={`https://www.openstreetmap.org/?mlat=${PLACE.geo.lat}&mlon=${PLACE.geo.lng}#map=17/${PLACE.geo.lat}/${PLACE.geo.lng}`} rel="noopener" target="_blank">
              Open in a map
            </a>
          </p>
          <p className="small">
            {PLACE.seats} seats, about a third kept for walk-ins. Delivery within {PLACE.deliveryKm} km, free above ₹600.
          </p>
        </div>
        <table className="hours">
          <caption className="sr-only">Opening hours</caption>
          <tbody>
            {HOURS.map((h) => (
              <tr key={h.day} className={now?.day === h.day ? 'is-today' : ''}>
                <th scope="row">{h.day}</th>
                <td>{h.open ? `${fmt(h.open)} to ${fmt(h.close)}` : 'Closed (dough day)'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
