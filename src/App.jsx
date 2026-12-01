import { useCallback, useEffect, useState } from 'react'
import Nav from './components/Nav'
import Builder from './components/Builder'
import Menu from './components/Menu'
import Visit from './components/Visit'
import Faq from './components/Faq'
import Footer from './components/Footer'
import { SIZES, TOPPING_BY_ID } from './lib/content'
import { addPieces, bill, inr, makePieces } from './lib/pizza'
import { initSmoothScroll, scrollToId } from './lib/smooth'

const readTheme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light')
const THEME_COLOUR = { light: '#e8eee2', dark: '#16110e' }

export default function App() {
  const [theme, setTheme] = useState('light')
  const [mounted, setMounted] = useState(false)
  const [size, setSize] = useState('m')
  const [pieces, setPieces] = useState([])
  const [baked, setBaked] = useState(false)
  const [status, setStatus] = useState('')
  const [preset, setPreset] = useState(null) // a house pizza, until you change it

  useEffect(() => {
    setTheme(readTheme())
    setMounted(true)
    return initSmoothScroll()
  }, [])

  const radius = SIZES.find((s) => s.id === size).radius

  const actions = {
    scatter: useCallback(
      (type) => {
        setPieces((l) => addPieces(l, makePieces(type, TOPPING_BY_ID[type].shape === 'kernel' ? 8 : 5, radius)))
        setPreset(null)
        setStatus('')
      },
      [radius]
    ),
    dropAt: useCallback(
      (type, at) => {
        if (Math.hypot(at.x, at.z) > radius - 0.3) {
          setStatus('Missed the pizza. Let go over the cheese.')
          return
        }
        setPieces((l) => addPieces(l, makePieces(type, TOPPING_BY_ID[type].shape === 'kernel' ? 4 : 2, radius, at)))
        setPreset(null)
        setStatus('')
      },
      [radius]
    ),
    pick: useCallback((id) => {
      if (baked) return
      setPieces((l) => l.filter((p) => p.id !== id))
      setPreset(null)
    }, [baked]),
    bake: () => {
      setBaked(true)
      setStatus('In the oven. 90 seconds at 450 °C, sped up for you.')
      setTimeout(() => setStatus('Baked. Order it, or start over to build another.'), 2400)
    },
    order: () => {
      const b = bill(size, pieces, preset)
      const what = preset ? preset.name : `${b.size.inches}″ pizza ${b.lines.length ? `with ${b.lines.map((l) => l.name.toLowerCase()).join(', ')}` : 'with cheese'}`
      setStatus(`Added to your order: ${what}, ${inr(b.total)}. Call 044 4000 4747 to confirm pickup or delivery.`)
    },
    reset: () => {
      setPieces([])
      setBaked(false)
      setPreset(null)
      setStatus('')
    },
  }

  const load = (m) => {
    setBaked(false)
    setSize('l')
    const r = SIZES.find((s) => s.id === 'l').radius
    const next = Object.entries(m.toppings).flatMap(([type, n]) => makePieces(type, n, r))
    setPieces(next)
    setPreset(m)
    setStatus(`${m.name} is on the peel. Change anything you like.`)
    scrollToId('top')
  }

  const toggleTheme = () => {
    const next = readTheme() === 'dark' ? 'light' : 'dark'
    document.documentElement.dataset.theme = next
    try {
      localStorage.setItem('forno-theme', next)
    } catch {
      /* private mode */
    }
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOUR[next])
    setTheme(next)
  }

  return (
    <>
      <Nav onToggleTheme={toggleTheme} theme={mounted ? theme : null} />
      <main id="main">
        <Builder theme={theme} mounted={mounted} size={size} setSize={(s) => { setSize(s); setPreset(null) }} preset={preset} pieces={pieces} baked={baked} status={status} actions={actions} />
        <Menu onLoad={load} />
        <Visit />
        <Faq />
      </main>
      <Footer />
    </>
  )
}
