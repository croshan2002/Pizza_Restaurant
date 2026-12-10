// The Margherita: dough ball -> stretched base -> sauce -> fior di latte -> basil -> baked -> sliced.
// setState() takes 0..1 values for each stage, so the pizza can be scrubbed from the scroll position.
import * as THREE from 'three'
import * as T from './textures.js'

const clamp = THREE.MathUtils.clamp
const R = 0.15

export function buildPizza(doughMat) {
  const g = new THREE.Group()

  // dough ball
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.065, 32, 20), doughMat)
  ball.castShadow = true
  g.add(ball)

  // stretched base with a raised cornicione
  const prof = [
    [0.0, 0.0],
    [0.15, 0.0],
    [0.155, 0.01],
    [0.152, 0.025],
    [0.14, 0.033],
    [0.127, 0.022],
    [0.118, 0.012],
    [0.0, 0.011],
  ].map(([x, y]) => new THREE.Vector2(x, y))
  const baseGeo = new THREE.LatheGeometry(prof.reverse(), 64)
  const crustMat = doughMat.clone()
  crustMat.color = new THREE.Color('#ffffff')
  const base = new THREE.Mesh(baseGeo, crustMat)
  base.castShadow = true
  base.receiveShadow = true
  g.add(base)
  const charMat = new THREE.MeshStandardMaterial({ color: '#1a0e08', roughness: 0.9, transparent: true, opacity: 0, alphaMap: T.charSpots(), depthWrite: false })
  charMat.alphaMap.repeat.set(3, 1)
  const charLayer = new THREE.Mesh(baseGeo, charMat)
  charLayer.scale.set(1.004, 1.02, 1.004)
  g.add(charLayer)

  // sauce
  const sauceMat = new THREE.MeshPhysicalMaterial({ map: T.sauce(), roughness: 0.35, clearcoat: 0.5, clearcoatRoughness: 0.3 })
  const sauce = new THREE.Mesh(new THREE.CircleGeometry(0.122, 48), sauceMat)
  sauce.rotation.x = -Math.PI / 2
  sauce.position.y = 0.0125
  sauce.receiveShadow = true
  g.add(sauce)

  // fior di latte, torn
  const cheeseMat = new THREE.MeshPhysicalMaterial({ color: '#f6f1e4', roughness: 0.45, sheen: 0.6, sheenColor: new THREE.Color('#fffdf2'), clearcoat: 0.3 })
  const cheese = []
  const spots = [[0, 0], [0.06, 0.02], [-0.055, 0.04], [0.02, -0.065], [-0.03, -0.05], [0.075, -0.045], [-0.08, -0.01], [0.035, 0.075], [-0.04, 0.085], [0.09, 0.05], [-0.075, -0.07], [0.0, 0.05]]
  spots.forEach(([x, z], i) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.018 + (i % 3) * 0.004, 16, 10), cheeseMat)
    m.position.set(x, 0.016, z)
    m.userData = { x, z, rot: i * 1.3 }
    m.castShadow = true
    g.add(m)
    cheese.push(m)
  })

  // basil
  const basilMat = new THREE.MeshPhysicalMaterial({ color: '#2f7a2a', roughness: 0.3, clearcoat: 0.8, side: THREE.DoubleSide })
  const leafShape = new THREE.Shape()
  leafShape.moveTo(0, -0.02)
  leafShape.quadraticCurveTo(0.015, 0, 0, 0.022)
  leafShape.quadraticCurveTo(-0.015, 0, 0, -0.02)
  const leafGeo = new THREE.ShapeGeometry(leafShape, 8)
  const basil = []
  ;[[0.03, 0.03], [-0.06, -0.025], [0.065, -0.07], [-0.02, 0.07], [0.09, 0.0], [-0.08, 0.05]].forEach(([x, z], i) => {
    const l = new THREE.Mesh(leafGeo, basilMat)
    l.rotation.set(-Math.PI / 2 + 0.15, 0, i * 1.1)
    l.position.set(x, 0.028, z)
    l.userData = { x, z }
    g.add(l)
    basil.push(l)
  })

  // cut lines
  const cutMat = new THREE.MeshBasicMaterial({ color: '#3a1d0e', transparent: true, opacity: 0.85 })
  const cuts = []
  for (let i = 0; i < 4; i++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, R * 2.02), cutMat)
    c.rotation.y = (i / 4) * Math.PI
    c.position.y = 0.03
    g.add(c)
    cuts.push(c)
  }

  // steam wisps
  const steamTex = steamTexture()
  const steam = []
  for (let i = 0; i < 6; i++) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.25), new THREE.MeshBasicMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0 }))
    s.userData.seed = i * 0.9
    g.add(s)
    steam.push(s)
  }

  const raw = new THREE.Color('#f1e2c2')
  const baked = new THREE.Color('#c98a4c')
  const cheeseRaw = new THREE.Color('#f6f1e4')
  const cheeseBaked = new THREE.Color('#f0d48e')
  const basilRaw = new THREE.Color('#2f7a2a')
  const basilBaked = new THREE.Color('#1d4a18')

  function setState(s, time = 0, camera) {
    // ball -> flatten -> stretch
    const press = clamp(s.press ?? 0, 0, 1)
    const stretch = clamp(s.stretch ?? 0, 0, 1)
    ball.visible = press < 1
    ball.scale.set(1 + press * 0.7, 0.75 - press * 0.45, 1 + press * 0.7)
    ball.position.y = 0.065 * ball.scale.y
    base.visible = press >= 1
    const bs = 0.72 + stretch * 0.28
    base.scale.set(bs, 0.6 + stretch * 0.4, bs)
    base.rotation.y = stretch * Math.PI * 3
    charLayer.visible = base.visible
    charLayer.scale.set(bs * 1.004, (0.6 + stretch * 0.4) * 1.02, bs * 1.004)

    const sc = clamp(s.sauce ?? 0, 0, 1)
    sauce.visible = sc > 0.001
    sauce.scale.setScalar(Math.max(0.001, sc))
    sauce.rotation.z = sc * 4

    const bake = clamp(s.bake ?? 0, 0, 1)
    const melt = THREE.MathUtils.smoothstep(bake, 0.15, 0.85)
    crustMat.color.copy(raw).lerp(baked, THREE.MathUtils.smoothstep(bake, 0.1, 1))
    charMat.opacity = THREE.MathUtils.smoothstep(bake, 0.45, 1) * 0.85
    base.scale.y *= 1 + melt * 0.35 // the rim puffs up in the heat

    const ch = clamp(s.cheese ?? 0, 0, 1)
    cheese.forEach((m, i) => {
      const k = clamp(ch * cheese.length - i, 0, 1)
      m.visible = k > 0
      const drop = (1 - k) * 0.12
      m.position.y = 0.016 + drop
      const spread = 1 + melt * 0.55
      m.scale.set(spread * (0.9 + (i % 2) * 0.2), 0.45 - melt * 0.25, spread)
      m.rotation.y = m.userData.rot
    })
    cheeseMat.color.copy(cheeseRaw).lerp(cheeseBaked, melt)

    const bs2 = clamp(s.basil ?? 0, 0, 1)
    basil.forEach((l, i) => {
      const k = clamp(bs2 * basil.length - i, 0, 1)
      l.visible = k > 0
      l.position.y = 0.028 + (1 - k) * 0.1
      l.scale.setScalar(1 - melt * 0.12)
    })
    basilMat.color.copy(basilRaw).lerp(basilBaked, melt)

    const cut = clamp(s.slice ?? 0, 0, 1)
    cuts.forEach((c, i) => {
      const k = clamp(cut * 4 - i, 0, 1)
      c.visible = k > 0
      c.scale.z = Math.max(0.001, k)
    })

    const st = clamp(s.steam ?? 0, 0, 1)
    steam.forEach((p, i) => {
      const ph = (time * 0.35 + p.userData.seed) % 1
      p.visible = st > 0.01
      p.position.set(Math.sin(p.userData.seed * 3) * 0.07 + Math.sin(time + i) * 0.01, 0.06 + ph * 0.3, Math.cos(p.userData.seed * 5) * 0.06)
      p.material.opacity = st * Math.sin(ph * Math.PI) * 0.35
      p.scale.setScalar(0.6 + ph * 0.9)
      if (camera) p.quaternion.copy(camera.quaternion)
    })
  }

  setState({})
  return { group: g, setState }
}

function steamTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 128
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(32, 64, 2, 32, 64, 60)
  grd.addColorStop(0, 'rgba(255,255,255,0.8)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 64, 128)
  const t = new THREE.CanvasTexture(c)
  return t
}
