import { SIZES, TOPPINGS, TOPPING_BY_ID, MAX_PIECES } from './content'

let uid = 0
export const newId = () => ++uid

// Random point on the pizza (inside the rim), uniform over the disc.
export function randomOnPizza(radius) {
  const r = Math.sqrt(Math.random()) * (radius - 0.45)
  const a = Math.random() * Math.PI * 2
  return { x: Math.cos(a) * r, z: Math.sin(a) * r }
}

export function makePieces(type, n, radius, at) {
  return Array.from({ length: n }, (_, i) => {
    const p = at
      ? { x: at.x + (Math.random() - 0.5) * 0.5, z: at.z + (Math.random() - 0.5) * 0.5 }
      : randomOnPizza(radius)
    return { id: newId(), type, x: p.x, z: p.z, y: 1.2 + i * 0.12 + Math.random() * 0.4 }
  })
}

export function addPieces(list, extra) {
  const next = [...list, ...extra]
  return next.length > MAX_PIECES ? next.slice(next.length - MAX_PIECES) : next
}

// Price: base for the size + each topping on it (doubled if piled past its "extra" count).
export function bill(sizeId, pieces, preset = null) {
  const size = SIZES.find((s) => s.id === sizeId)
  const counts = {}
  pieces.forEach((p) => (counts[p.type] = (counts[p.type] || 0) + 1))
  const lines = TOPPINGS.filter((t) => counts[t.id]).map((t) => {
    const n = counts[t.id]
    const extra = n > t.extra
    return { id: t.id, name: t.name, veg: t.veg, pieces: n, extra, price: extra ? t.price * 2 : t.price }
  })
  const veg = lines.every((l) => TOPPING_BY_ID[l.id].veg)
  // A house pizza keeps its menu price until you change something.
  if (preset) return { size, lines, total: preset.price, veg, preset }
  const total = size.price + lines.reduce((s, l) => s + l.price, 0)
  return { size, lines, total, veg, preset: null }
}

export const inr = (n) => `₹${n.toLocaleString('en-IN')}`
