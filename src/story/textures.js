// Procedural canvas textures: everything in the story is drawn here, no image files.
import * as THREE from 'three'

let seed = 7
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const rr = (a, b) => a + rnd() * (b - a)

function canvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return [c, c.getContext('2d')]
}

function tex(c, { repeat = [1, 1], srgb = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(repeat[0], repeat[1])
  t.anisotropy = aniso
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

// Fine value noise overlay: breaks up flat colour the way real surfaces do.
function grain(g, w, h, amount = 18, alpha = 0.06) {
  const img = g.getImageData(0, 0, w, h)
  const d = img.data
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount
    d[i] += n
    d[i + 1] += n
    d[i + 2] += n
  }
  g.putImageData(img, 0, 0)
  if (alpha) {
    g.globalAlpha = alpha * 0.25
    g.filter = 'blur(24px)'
    for (let i = 0; i < 40; i++) {
      g.fillStyle = rnd() > 0.5 ? '#000' : '#fff'
      g.beginPath()
      g.ellipse(rr(0, w), rr(0, h), rr(20, 120), rr(20, 120), 0, 0, Math.PI * 2)
      g.fill()
    }
    g.globalAlpha = 1
    g.filter = 'none'
  }
}

function woodGrain(g, x, y, w, h, base, dark, vertical = false) {
  g.fillStyle = base
  g.fillRect(x, y, w, h)
  g.save()
  g.beginPath()
  g.rect(x, y, w, h)
  g.clip()
  const lines = Math.floor((vertical ? w : h) / 3)
  for (let i = 0; i < lines; i++) {
    g.strokeStyle = dark
    g.globalAlpha = rr(0.05, 0.28)
    g.lineWidth = rr(0.6, 2.2)
    g.beginPath()
    const off = rr(0, vertical ? w : h)
    const amp = rr(1, 6)
    const f = rr(0.004, 0.02)
    const ph = rr(0, 6)
    const len = vertical ? h : w
    for (let s = 0; s <= len; s += 8) {
      const d = off + Math.sin(s * f + ph) * amp + Math.sin(s * f * 3.1) * amp * 0.3
      if (vertical) g.lineTo(x + d, y + s)
      else g.lineTo(x + s, y + d)
    }
    g.stroke()
  }
  // a knot or two
  for (let k = 0; k < 2; k++) {
    if (rnd() > 0.5) continue
    const kx = x + rr(0.2, 0.8) * w
    const ky = y + rr(0.2, 0.8) * h
    for (let r = 14; r > 2; r -= 3) {
      g.globalAlpha = 0.18
      g.strokeStyle = dark
      g.beginPath()
      g.ellipse(kx, ky, vertical ? r * 0.6 : r * 2.2, vertical ? r * 2.2 : r * 0.6, 0, 0, Math.PI * 2)
      g.stroke()
    }
  }
  g.restore()
  g.globalAlpha = 1
}

export function woodFloor() {
  const [c, g] = canvas(1024, 1024)
  const ph = 128
  const tones = ['#8a5a36', '#7b4e2e', '#94633c', '#835532', '#6f4527', '#9a6a42']
  for (let row = 0; row < 1024 / ph; row++) {
    let x = -rr(0, 400)
    while (x < 1024) {
      const w = rr(380, 720)
      woodGrain(g, x, row * ph, w, ph, tones[Math.floor(rnd() * tones.length)], '#3a2212')
      g.fillStyle = 'rgba(20,10,4,0.55)'
      g.fillRect(x, row * ph, 2, ph)
      x += w
    }
    g.fillStyle = 'rgba(20,10,4,0.6)'
    g.fillRect(0, row * ph, 1024, 2)
  }
  grain(g, 1024, 1024, 10, 0.04)
  return tex(c, { repeat: [3, 3] })
}

export function brick() {
  const [c, g] = canvas(1024, 1024)
  g.fillStyle = '#b9ab98'
  g.fillRect(0, 0, 1024, 1024)
  const bh = 64
  const bw = 200
  const mortar = 10
  for (let row = 0; row < 1024 / bh; row++) {
    const off = row % 2 ? bw / 2 : 0
    for (let x = -off; x < 1024; x += bw) {
      const r = rr(120, 165)
      const gg = r * rr(0.42, 0.52)
      const b = r * rr(0.3, 0.38)
      g.fillStyle = `rgb(${r},${gg},${b})`
      g.fillRect(x + mortar / 2, row * bh + mortar / 2, bw - mortar, bh - mortar)
      // surface mottling
      for (let i = 0; i < 26; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(40,15,8,0.12)' : 'rgba(230,190,160,0.1)'
        g.beginPath()
        g.arc(x + rr(8, bw - 8), row * bh + rr(8, bh - 8), rr(2, 12), 0, Math.PI * 2)
        g.fill()
      }
    }
  }
  grain(g, 1024, 1024, 26, 0.05)
  return tex(c, { repeat: [2, 2] })
}

export function subwayTile() {
  const [c, g] = canvas(512, 512)
  g.fillStyle = '#a9a69e'
  g.fillRect(0, 0, 512, 512)
  const th = 64
  const tw = 128
  for (let row = 0; row < 512 / th; row++) {
    const off = row % 2 ? tw / 2 : 0
    for (let x = -off; x < 512; x += tw) {
      const v = rr(232, 246)
      const grd = g.createLinearGradient(0, row * th, 0, row * th + th)
      grd.addColorStop(0, `rgb(${v + 6},${v + 6},${v + 2})`)
      grd.addColorStop(1, `rgb(${v - 14},${v - 14},${v - 18})`)
      g.fillStyle = grd
      g.fillRect(x + 3, row * th + 3, tw - 6, th - 6)
    }
  }
  grain(g, 512, 512, 6, 0)
  return tex(c, { repeat: [5, 3] })
}

export function marble() {
  const [c, g] = canvas(1024, 512)
  g.fillStyle = '#ecebe6'
  g.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 70; i++) {
    g.strokeStyle = rnd() > 0.7 ? 'rgba(120,118,112,0.5)' : 'rgba(150,148,140,0.22)'
    g.lineWidth = rr(0.5, 2.5)
    g.beginPath()
    let x = rr(-100, 1024)
    let y = rr(0, 512)
    g.moveTo(x, y)
    for (let s = 0; s < 30; s++) {
      x += rr(10, 40)
      y += rr(-18, 18)
      g.lineTo(x, y)
    }
    g.stroke()
  }
  grain(g, 1024, 512, 8, 0.03)
  return tex(c)
}

export function walnut() {
  const [c, g] = canvas(1024, 512)
  for (let i = 0; i < 6; i++) woodGrain(g, 0, i * 86, 1024, 86, ['#5a3720', '#62402a', '#553420'][i % 3], '#24130a')
  grain(g, 1024, 512, 8, 0.03)
  return tex(c)
}

export function concrete() {
  const [c, g] = canvas(512, 512)
  g.fillStyle = '#6d6b67'
  g.fillRect(0, 0, 512, 512)
  grain(g, 512, 512, 40, 0.12)
  g.strokeStyle = 'rgba(20,20,20,0.5)'
  g.lineWidth = 3
  g.strokeRect(0, 0, 512, 512)
  return tex(c, { repeat: [6, 3] })
}

export function plaster(base = '#d9cdb8') {
  const [c, g] = canvas(512, 512)
  g.fillStyle = base
  g.fillRect(0, 0, 512, 512)
  grain(g, 512, 512, 14, 0.07)
  return tex(c, { repeat: [3, 2] })
}

export function kitchenFloor() {
  const [c, g] = canvas(512, 512)
  const s = 64
  for (let y = 0; y < 512; y += s)
    for (let x = 0; x < 512; x += s) {
      const v = rr(52, 66)
      g.fillStyle = `rgb(${v},${v - 2},${v - 4})`
      g.fillRect(x, y, s, s)
      g.fillStyle = 'rgba(0,0,0,0.5)'
      g.fillRect(x, y, s, 2)
      g.fillRect(x, y, 2, s)
    }
  grain(g, 512, 512, 14, 0.05)
  return tex(c, { repeat: [5, 3] })
}

export function sauce() {
  const [c, g] = canvas(512, 512)
  const grd = g.createRadialGradient(256, 256, 10, 256, 256, 256)
  grd.addColorStop(0, '#a8200f')
  grd.addColorStop(0.85, '#b52a12')
  grd.addColorStop(1, '#8e1a0a')
  g.fillStyle = grd
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 400; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(220,70,30,0.35)' : 'rgba(90,10,5,0.35)'
    g.beginPath()
    g.arc(rr(0, 512), rr(0, 512), rr(1, 6), 0, Math.PI * 2)
    g.fill()
  }
  // herb flecks
  for (let i = 0; i < 120; i++) {
    g.fillStyle = 'rgba(40,60,20,0.7)'
    g.fillRect(rr(0, 512), rr(0, 512), rr(1, 3), rr(1, 3))
  }
  return tex(c)
}

export function dough() {
  const [c, g] = canvas(512, 512)
  g.fillStyle = '#ead7b0'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 300; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,245,0.35)' : 'rgba(190,160,110,0.18)'
    g.beginPath()
    g.arc(rr(0, 512), rr(0, 512), rr(2, 14), 0, Math.PI * 2)
    g.fill()
  }
  return tex(c, { repeat: [2, 2] })
}

// Leopard spotting for the baked crust, used as an alpha map that fades in.
export function charSpots() {
  const [c, g] = canvas(512, 128)
  g.fillStyle = '#000'
  g.fillRect(0, 0, 512, 128)
  for (let i = 0; i < 70; i++) {
    const x = rr(0, 512)
    const y = rr(10, 110)
    const r = rr(3, 11)
    const grd = g.createRadialGradient(x, y, 0, x, y, r)
    grd.addColorStop(0, '#fff')
    grd.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grd
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  return tex(c, { srgb: false })
}

export function flour() {
  const [c, g] = canvas(512, 512)
  g.clearRect(0, 0, 512, 512)
  for (let i = 0; i < 2500; i++) {
    const x = 256 + (rnd() - 0.5) * rnd() * 512
    const y = 256 + (rnd() - 0.5) * rnd() * 512
    g.fillStyle = `rgba(255,255,255,${rr(0.05, 0.35)})`
    g.fillRect(x, y, rr(1, 4), rr(1, 4))
  }
  return tex(c)
}

export function signBoard() {
  const [c, g] = canvas(1024, 256)
  g.fillStyle = '#14100d'
  g.fillRect(0, 0, 1024, 256)
  g.font = '700 128px Georgia, "Times New Roman", serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.shadowColor = '#ffb46b'
  g.shadowBlur = 28
  g.fillStyle = '#ffe2b8'
  g.fillText('FORNO ADYAR', 512, 120)
  g.shadowBlur = 0
  g.font = '500 30px Georgia, serif'
  g.fillStyle = '#d9b48a'
  g.fillText('W O O D  ·  F I R E D  ·  P I Z Z A', 512, 210)
  return tex(c, { repeat: [1, 1] })
}

export function doorSign() {
  const [c, g] = canvas(256, 128)
  g.fillStyle = '#f4efe6'
  g.fillRect(0, 0, 256, 128)
  g.fillStyle = '#7a1f14'
  g.font = '700 54px Georgia, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText('OPEN', 128, 70)
  return tex(c)
}

export function chalkboard() {
  const [c, g] = canvas(512, 768)
  g.fillStyle = '#1d211e'
  g.fillRect(0, 0, 512, 768)
  grain(g, 512, 768, 12, 0.06)
  g.fillStyle = 'rgba(240,240,230,0.88)'
  g.textAlign = 'center'
  g.font = 'italic 64px Georgia, serif'
  g.fillText('Today', 256, 110)
  g.font = '34px Georgia, serif'
  const lines = ['Margherita  349', 'Paneer Tikka  449', 'Chettinad Chicken  499', 'Funghi  399', 'Diavola  479']
  lines.forEach((l, i) => g.fillText(l, 256, 220 + i * 80))
  g.font = 'italic 28px Georgia, serif'
  g.fillText('baked at 450°C in 90 seconds', 256, 690)
  return tex(c)
}

export function menuCover() {
  const [c, g] = canvas(512, 720)
  g.fillStyle = '#2c1c14'
  g.fillRect(0, 0, 512, 720)
  grain(g, 512, 720, 22, 0.08)
  g.strokeStyle = '#b8935a'
  g.lineWidth = 3
  g.strokeRect(28, 28, 456, 664)
  g.fillStyle = '#d4b077'
  g.textAlign = 'center'
  g.font = '700 58px Georgia, serif'
  g.fillText('FORNO', 256, 320)
  g.fillText('ADYAR', 256, 390)
  g.font = 'italic 26px Georgia, serif'
  g.fillText('menu', 256, 450)
  return tex(c)
}

export function menuPage(side) {
  const [c, g] = canvas(512, 720)
  g.fillStyle = '#f3ece0'
  g.fillRect(0, 0, 512, 720)
  grain(g, 512, 720, 8, 0.02)
  g.fillStyle = '#2b1b12'
  g.textAlign = 'left'
  const items =
    side === 0
      ? [
          ['Margherita', 'San Marzano, fior di latte, basil', '349'],
          ['Marinara', 'tomato, garlic, oregano, olive oil', '299'],
          ['Funghi', 'Kodaikanal mushroom, thyme', '399'],
          ['Quattro Formaggi', 'four cheeses, honey', '479'],
          ['Paneer Tikka', 'tandoori paneer, onion, capsicum', '449'],
        ]
      : [
          ['Chettinad Chicken', 'pepper chicken, curry leaf', '499'],
          ['Diavola', 'spicy salami, chilli oil', '479'],
          ['Ortolana', 'roast vegetables, pesto', '429'],
          ['Tiramisu', 'mascarpone, espresso', '249'],
          ['Filter Coffee', 'Kumbakonam degree', '99'],
        ]
  g.font = '700 40px Georgia, serif'
  g.textAlign = 'center'
  g.fillText(side === 0 ? 'Pizze Rosse' : 'Specials', 256, 80)
  g.textAlign = 'left'
  items.forEach(([n, d, p], i) => {
    const y = 160 + i * 112
    g.font = '700 30px Georgia, serif'
    g.fillStyle = '#2b1b12'
    g.fillText(n, 40, y)
    g.textAlign = 'right'
    g.fillText(p, 472, y)
    g.textAlign = 'left'
    g.font = 'italic 22px Georgia, serif'
    g.fillStyle = '#6d5644'
    g.fillText(d, 40, y + 34)
  })
  return tex(c)
}

// Live screens: return the canvas plus a draw function so the caller can repaint.
export function liveScreen(w, h, draw) {
  const [c, g] = canvas(w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  let last = null
  return {
    texture: t,
    update(state) {
      const key = JSON.stringify(state)
      if (key === last) return
      last = key
      draw(g, w, h, state)
      t.needsUpdate = true
    },
  }
}
