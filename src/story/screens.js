// Live screens: the order board over the counter and the server's tablet.
import { liveScreen } from './textures.js'

export function tokenBoard() {
  return liveScreen(1024, 360, (g, w, h, s) => {
    g.fillStyle = '#050607'
    g.fillRect(0, 0, w, h)
    // header
    g.fillStyle = '#121416'
    g.fillRect(0, 0, w, 70)
    g.font = '600 34px "Figtree Variable", system-ui, sans-serif'
    g.textBaseline = 'middle'
    g.textAlign = 'center'
    g.fillStyle = '#ffb347'
    g.fillText('PREPARING', w * 0.3, 36)
    g.fillStyle = '#5dff8a'
    g.fillText('READY TO SERVE', w * 0.76, 36)
    g.fillStyle = '#2a2e31'
    g.fillRect(w * 0.6 - 2, 76, 4, h - 90)

    const drawNums = (nums, cx, colour, hi) => {
      nums.forEach((n, i) => {
        const x = cx + (i - (nums.length - 1) / 2) * 140
        const isHi = n === hi.n
        const y = 210 + (isHi ? (1 - hi.slide) * 120 : 0)
        g.save()
        g.globalAlpha = isHi ? hi.slide : 1
        if (isHi && hi.glow > 0) {
          g.fillStyle = `rgba(${colour === '#ffb347' ? '255,179,71' : '93,255,138'},${0.18 * hi.glow})`
          g.fillRect(x - 66, 135, 132, 150)
          g.strokeStyle = colour
          g.lineWidth = 4
          g.strokeRect(x - 66, 135, 132, 150)
        }
        g.font = '700 104px "Figtree Variable", system-ui, sans-serif'
        g.fillStyle = colour
        g.shadowColor = colour
        g.shadowBlur = isHi ? 30 * hi.glow + 8 : 10
        g.fillText(String(n), x, y)
        g.restore()
      })
    }
    drawNums(s.prep, w * 0.3, '#ffb347', s.prepHi)
    drawNums(s.ready, w * 0.79, '#5dff8a', s.readyHi)
    // LED dot grid overlay for a real-panel feel
    g.fillStyle = 'rgba(0,0,0,0.35)'
    for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1)
    for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h)
  })
}

export function tablet() {
  return liveScreen(600, 420, (g, w, h, s) => {
    g.fillStyle = '#f7f4ef'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#7a1f14'
    g.fillRect(0, 0, w, 56)
    g.fillStyle = '#fff'
    g.font = '700 26px "Figtree Variable", system-ui, sans-serif'
    g.textBaseline = 'middle'
    g.fillText('Table 7 · New order', 20, 29)
    const items = [
      ['Margherita', '349'],
      ['Funghi', '399'],
      ['Paneer Tikka', '449'],
      ['Diavola', '479'],
    ]
    items.forEach(([n, p], i) => {
      const y = 84 + i * 62
      const sel = s.step >= 1 && i === 0
      g.fillStyle = sel ? '#fde3d6' : '#fff'
      g.fillRect(16, y, w * 0.58, 52)
      g.strokeStyle = sel ? '#c9341f' : '#e2ddd5'
      g.lineWidth = sel ? 3 : 1.5
      g.strokeRect(16, y, w * 0.58, 52)
      g.fillStyle = '#2b1b12'
      g.font = '600 22px "Figtree Variable", system-ui, sans-serif'
      g.fillText(n, 30, y + 26)
      g.textAlign = 'right'
      g.fillText('₹' + p, w * 0.58, y + 26)
      g.textAlign = 'left'
    })
    // ticket
    const tx = w * 0.64
    g.fillStyle = '#efe9df'
    g.fillRect(tx, 70, w - tx - 14, h - 84)
    g.fillStyle = '#2b1b12'
    g.font = '700 20px "Figtree Variable", system-ui, sans-serif'
    g.fillText('Ticket', tx + 14, 96)
    if (s.step >= 1) {
      g.font = '500 18px "Figtree Variable", system-ui, sans-serif'
      g.fillText('1 × Margherita', tx + 14, 134)
      g.fillText('₹349', tx + 14, 160)
    }
    const btnY = h - 80
    g.fillStyle = s.step >= 3 ? '#2f6b3a' : s.step >= 2 ? '#9a2a18' : '#c9341f'
    g.fillRect(tx + 10, btnY, w - tx - 34, 54)
    g.fillStyle = '#fff'
    g.font = '700 20px "Figtree Variable", system-ui, sans-serif'
    g.textAlign = 'center'
    g.fillText(s.step >= 3 ? 'Sent · Token 27' : s.step >= 2 ? 'Sending…' : 'Send to kitchen', tx + 10 + (w - tx - 34) / 2, btnY + 27)
    g.textAlign = 'left'
    if (s.tap > 0) {
      g.fillStyle = `rgba(201,52,31,${0.35 * s.tap})`
      g.beginPath()
      g.arc(s.tapX * w, s.tapY * h, 26 + (1 - s.tap) * 20, 0, Math.PI * 2)
      g.fill()
    }
  })
}
