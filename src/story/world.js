// The restaurant: street, storefront, dining room, counter and open kitchen.
// Units are metres. The facade sits at z = 0; the street is z > 0; the kitchen is at the back (z ≈ -6..-8).
import * as THREE from 'three'
import * as T from './textures.js'

export const LAYOUT = {
  door: { hingeX: -3.98, width: 0.96, height: 2.35 },
  table: { x: -2.0, z: -3.15, h: 0.76 },
  chairOut: -1.95,
  chairIn: -2.32,
  bench: { x: 2.0, z: -6.2, h: 0.92 },
  oven: { x: 5.0, z: -6.9, dir: new THREE.Vector3(-Math.SQRT1_2, 0, Math.SQRT1_2) },
  counter: { z: -5.0, h: 1.05 },
  board: { x: 2.6, y: 2.5, z: -4.72 },
}

const box = (w, h, d, m, x = 0, y = 0, z = 0, parent) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  if (parent) parent.add(mesh)
  return mesh
}
const cyl = (r0, r1, h, m, seg = 24) => {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function buildWorld(scene) {
  const W = {}
  const tex = {
    floor: T.woodFloor(),
    stone: T.stoneTile(),
    brick: T.brick(),
    tile: T.subwayTile(),
    marble: T.marble(),
    walnut: T.walnut(),
    concrete: T.concrete(),
    plaster: T.plaster(),
    kfloor: T.kitchenFloor(),
  }
  const M = (W.mat = {
    floor: new THREE.MeshStandardMaterial({ map: tex.stone, color: '#b9b1a8', roughness: 0.42 }),
    red: new THREE.MeshPhysicalMaterial({ color: '#c8202a', roughness: 0.35, clearcoat: 0.6 }),
    cushion: new THREE.MeshPhysicalMaterial({ color: '#c42a26', roughness: 0.55, sheen: 0.6, sheenColor: new THREE.Color('#ff8a7a') }),
    darkMetal: new THREE.MeshStandardMaterial({ color: '#2b2626', roughness: 0.45, metalness: 0.6 }),
    brick: new THREE.MeshStandardMaterial({ map: tex.brick, color: '#ffd9c4', roughness: 0.92 }),
    tile: new THREE.MeshPhysicalMaterial({ map: tex.tile, roughness: 0.18, clearcoat: 0.6 }),
    marble: new THREE.MeshPhysicalMaterial({ map: tex.marble, color: '#cfccc5', roughness: 0.3, clearcoat: 0.3 }),
    walnut: new THREE.MeshPhysicalMaterial({ map: tex.walnut, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 }),
    steelBlack: new THREE.MeshStandardMaterial({ color: '#1b1b1c', roughness: 0.45, metalness: 0.7 }),
    steel: new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.28, metalness: 0.95 }),
    brushed: new THREE.MeshStandardMaterial({ color: '#a7abb0', roughness: 0.38, metalness: 0.9 }),
    plaster: new THREE.MeshStandardMaterial({ map: tex.plaster, roughness: 0.95 }),
    ceiling: new THREE.MeshStandardMaterial({ color: '#f1e6d6', roughness: 0.9 }),
    beam: new THREE.MeshStandardMaterial({ map: tex.walnut, color: '#9a8070', roughness: 0.8 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#c8d6d8', roughness: 0.03, metalness: 0, transparent: true, opacity: 0.16, envMapIntensity: 2.2, depthWrite: false }),
    clearGlass: new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.02, transparent: true, opacity: 0.25, envMapIntensity: 2, depthWrite: false }),
    water: new THREE.MeshPhysicalMaterial({ color: '#cfe3ea', roughness: 0.02, transparent: true, opacity: 0.35, depthWrite: false }),
    concrete: new THREE.MeshStandardMaterial({ map: tex.concrete, roughness: 0.9 }),
    asphalt: new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 0.75, metalness: 0.05 }),
    kfloor: new THREE.MeshStandardMaterial({ map: tex.kfloor, roughness: 0.4 }),
    ceramic: new THREE.MeshPhysicalMaterial({ color: '#f4f1ea', roughness: 0.15, clearcoat: 1 }),
    linen: new THREE.MeshStandardMaterial({ color: '#d8cfc0', roughness: 1 }),
    oak: new THREE.MeshStandardMaterial({ map: tex.walnut, color: '#e0b98c', roughness: 0.6 }),
  })

  const root = new THREE.Group()
  scene.add(root)

  // ---- ground: the mall concourse outside the shop ------------------------
  const mallFloor = new THREE.Mesh(new THREE.PlaneGeometry(40, 16), M.floor)
  mallFloor.rotation.x = -Math.PI / 2
  mallFloor.position.set(0, 0, 8)
  mallFloor.receiveShadow = true
  root.add(mallFloor)
  // far side of the concourse: warm walls and shop lights
  const farWall = box(40, 6, 0.3, new THREE.MeshStandardMaterial({ map: T.plaster('#e8d8c4'), roughness: 0.9 }), 0, 3, 14, root)
  farWall.castShadow = false
  for (let i = -4; i <= 4; i++) {
    const dl = new THREE.Mesh(new THREE.CircleGeometry(0.12, 20), new THREE.MeshBasicMaterial({ color: '#fff3dc' }))
    dl.rotation.x = Math.PI / 2
    dl.position.set(i * 3.2, 4.49, 6)
    root.add(dl)
  }
  const mallCeil = box(40, 0.1, 14, M.ceiling, 0, 4.55, 7.2, root)
  mallCeil.castShadow = false

  // ---- interior floor ----------------------------------------------------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), M.floor)
  floor.material = M.floor.clone()
  floor.material.map = tex.stone.clone()
  floor.material.map.repeat.set(4, 3)
  floor.rotation.x = -Math.PI / 2
  floor.position.set(0, 0, -4)
  floor.receiveShadow = true
  root.add(floor)
  const kf = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.7), M.tile)
  kf.rotation.x = -Math.PI / 2
  kf.position.set(3.1, 0.003, -6.65)
  kf.receiveShadow = true
  root.add(kf)

  // ---- walls & ceiling ----------------------------------------------------
  const H = 3.3
  const wallL = box(0.2, H, 8, M.brick, -6.1, H / 2, -4, root)
  wallL.material = M.brick.clone()
  wallL.material.map = tex.brick.clone()
  wallL.material.map.repeat.set(4, 2)
  wallL.material.map.needsUpdate = true
  const wallBack = box(6.4, H, 0.2, M.brick, -3, H / 2, -8.1, root)
  const tileWall = box(5.8, H, 0.2, M.tile, 3.1, H / 2, -8.1, root)
  const wallR = box(0.2, H, 8, M.plaster, 6.1, H / 2, -4, root)
  const ceil = box(12.4, 0.1, 8.2, M.ceiling, 0, H + 0.05, -4, root)
  ceil.castShadow = false
  for (let i = 0; i < 26; i++) box(0.08, 0.14, 4.2, M.oak, -4.4 + i * 0.2, H - 0.12, -3.6, root).castShadow = false
  for (const [x, z] of [[-5.2, -1], [-0.6, -1], [-5.2, -6.6], [-0.6, -6.6], [2, -1.2], [4.5, -1.2], [2, -3.2], [4.5, -3.2]]) {
    const dl = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), new THREE.MeshBasicMaterial({ color: '#fff4de' }))
    dl.rotation.x = Math.PI / 2
    dl.position.set(x, H - 0.005, z)
    root.add(dl)
  }
  // skirting
  box(0.04, 0.12, 8, M.walnut, -5.99, 0.06, -4, root)

  // "Good Pizza, Good Mood" mural on the back wall
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.1), new THREE.MeshStandardMaterial({ map: T.moodMural(), roughness: 0.9 }))
  mural.position.set(-2.6, 1.75, -7.99)
  root.add(mural)

  // chalkboard on the left wall
  const chalk = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), new THREE.MeshStandardMaterial({ map: T.chalkboard(), roughness: 0.95 }))
  chalk.position.set(-5.98, 1.75, -4.4)
  chalk.rotation.y = Math.PI / 2
  root.add(chalk)
  box(0.04, 1.58, 1.08, M.oak, -6.0, 1.75, -4.4, root)

  // framed prints
  for (const z of [-2.0, -6.4]) {
    box(0.03, 0.7, 0.55, M.steelBlack, -5.99, 1.75, z, root)
    const art = new THREE.Mesh(
      new THREE.PlaneGeometry(0.47, 0.62),
      new THREE.MeshStandardMaterial({ color: z > -3 ? '#c6a47a' : '#6f8a6a', roughness: 0.9 }),
    )
    art.position.set(-5.97, 1.75, z)
    art.rotation.y = Math.PI / 2
    root.add(art)
  }

  // ---- storefront facade -------------------------------------------------
  buildFacade(root, M, W)

  // ---- dining -------------------------------------------------------------
  W.tables = []
  const tableSpots = [
    { x: LAYOUT.table.x, z: LAYOUT.table.z, main: true },
    { x: -4.5, z: -3.15 },
    { x: -4.5, z: -5.7 },
    { x: -2.0, z: -5.7 },
    { x: -5.0, z: -1.1, small: true },
  ]
  for (const s of tableSpots) {
    const t = makeTable(M, s.small ? 0.75 : 1.2, 0.8)
    t.position.set(s.x, 0, s.z)
    root.add(t)
    W.tables.push(t)
    // chairs
    const chairA = makeChair(M)
    const chairB = makeChair(M)
    chairB.position.set(s.x, 0, s.z - 0.8)
    chairA.position.set(s.x, 0, s.z + 0.8)
    chairA.rotation.y = Math.PI
    root.add(chairA, chairB)
    if (s.main) {
      W.custChair = chairA
      chairA.position.z = LAYOUT.chairOut
    }
    setTable(root, M, s.x, s.z, !s.main)
    // pendant over each table
    W.pendants = W.pendants || []
    W.pendants.push(pendant(root, M, s.x, s.z))
  }

  // plants by the window
  for (const [x, z] of [[-5.6, -0.45], [5.5, -0.5], [1.2, -0.5]]) plant(root, M, x, z)

  // ---- counter, pass & token board --------------------------------------
  buildCounter(root, M, W)

  // ---- kitchen ------------------------------------------------------------
  buildKitchen(root, M, W)

  W.root = root
  return W
}

function buildFacade(root, M, W) {
  const frame = M.darkMetal
  const facadeMat = M.red
  const z = 0.075
  const { hingeX, width, height } = LAYOUT.door
  // solid parts
  box(1.95, 0.45, 0.15, facadeMat, -5.0, 0.225, z, root)
  box(8.9, 0.45, 0.15, facadeMat, 1.45, 0.225, z, root)
  box(12.2, 1.3, 0.15, new THREE.MeshStandardMaterial({ color: '#2a2120', roughness: 0.6 }), 0, 3.25, z, root)
  box(12.3, 0.12, 0.3, facadeMat, 0, 3.94, z + 0.05, root)
  for (const x of [-6.12, 6.12]) box(0.3, 4.0, 0.3, facadeMat, x, 2.0, z + 0.05, root)
  // neighbouring walls so the street view isn't empty
  const neighbour = new THREE.MeshStandardMaterial({ map: T.brick(), color: '#ffd2b8', roughness: 0.9 })
  box(8, 5, 0.3, neighbour, -10.1, 2.5, 0.1, root)
  box(8, 5, 0.3, neighbour, 10.1, 2.5, 0.1, root)
  box(12.4, 1.2, 0.3, neighbour, 0, 4.5, 0.1, root)
  // glazing + mullions
  const panes = [
    [-5.95, -4.05],
    [-2.95, 0.4],
    [0.5, 3.2],
    [3.3, 5.95],
  ]
  for (const [a, b] of panes) {
    const w = b - a
    const g = new THREE.Mesh(new THREE.PlaneGeometry(w, 2.15), M.glass)
    g.position.set((a + b) / 2, 0.45 + 1.075, z)
    g.renderOrder = 2
    root.add(g)
    box(0.06, 2.2, 0.12, frame, a, 1.55, z, root)
    box(0.06, 2.2, 0.12, frame, b, 1.55, z, root)
    box(w, 0.06, 0.12, frame, (a + b) / 2, 0.47, z, root)
    box(w, 0.06, 0.12, frame, (a + b) / 2, 2.6, z, root)
  }
  // door frame & transom
  box(0.08, 2.65, 0.16, frame, hingeX - 0.04, 1.32, z, root)
  box(0.08, 2.65, 0.16, frame, hingeX + width + 0.06, 1.32, z, root)
  box(width + 0.1, 0.07, 0.16, frame, hingeX + width / 2, height + 0.04, z, root)
  const tr = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.22), M.glass)
  tr.position.set(hingeX + width / 2, 2.5, z)
  root.add(tr)
  // threshold
  box(width + 0.1, 0.02, 0.3, M.brushed, hingeX + width / 2, 0.01, z, root)

  // door leaf on a hinge pivot
  const pivot = new THREE.Group()
  pivot.position.set(hingeX, 0, z)
  root.add(pivot)
  const leaf = new THREE.Group()
  pivot.add(leaf)
  const stile = 0.07
  box(stile, height, 0.05, frame, stile / 2, height / 2, 0, leaf)
  box(stile, height, 0.05, frame, width - stile / 2, height / 2, 0, leaf)
  box(width, stile, 0.05, frame, width / 2, stile / 2, 0, leaf)
  box(width, 0.2, 0.05, frame, width / 2, height - 0.1, 0, leaf)
  box(width, 0.06, 0.05, frame, width / 2, 0.95, 0, leaf)
  const dg = new THREE.Mesh(new THREE.PlaneGeometry(width - stile * 2, height - 0.27), M.glass)
  dg.position.set(width / 2, (height - 0.27) / 2 + stile, 0)
  leaf.add(dg)
  // vertical pull handle, both sides
  for (const s of [1, -1]) {
    const bar = cyl(0.016, 0.016, 0.9, M.brushed, 16)
    bar.position.set(width - 0.14, 1.05, s * 0.075)
    leaf.add(bar)
    for (const y of [0.65, 1.45]) {
      const st = cyl(0.01, 0.01, 0.06, M.brushed, 8)
      st.rotation.x = Math.PI / 2
      st.position.set(width - 0.14, y, s * 0.05)
      leaf.add(st)
    }
  }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), new THREE.MeshStandardMaterial({ map: T.doorSign(), roughness: 0.6 }))
  sign.position.set(width / 2, 1.55, 0.03)
  leaf.add(sign)
  W.door = pivot
  W.doorHandle = new THREE.Vector3(hingeX + width - 0.14, 1.05, 0.15)

  // illuminated sign above the shopfront
  const signTex = T.pizzaSign()
  const signMat = new THREE.MeshBasicMaterial({ map: signTex, transparent: true, depthWrite: false })
  signMat.color.setScalar(1.7)
  const sb = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.6), signMat)
  sb.position.set(-0.6, 3.25, 0.16)
  root.add(sb)
  // wall lanterns either side of the door
  for (const x of [hingeX - 0.35, hingeX + width + 0.35]) {
    const l = box(0.12, 0.26, 0.12, M.steelBlack, x, 2.15, 0.22, root)
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffd6a0' }))
    bulb.position.set(x, 2.12, 0.29)
    root.add(bulb)
    l.castShadow = false
  }
  // big concrete planter and a menu stand on the concourse
  box(2.2, 0.6, 0.8, new THREE.MeshStandardMaterial({ color: '#9a9690', roughness: 0.85 }), 3.6, 0.3, 0.75, root)
  for (const x of [2.8, 3.6, 4.4]) plant(root, M, x, 0.75, 0.6)
  plant(root, M, -5.3, 0.6)
  const stand = new THREE.Group()
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), new THREE.MeshStandardMaterial({ map: T.chalkboard(), roughness: 0.95 }))
  board.position.y = 0.6
  board.rotation.x = -0.18
  stand.add(board)
  box(0.64, 0.95, 0.03, M.oak, 0, 0.58, -0.02, stand).rotation.x = -0.18
  stand.position.set(-1.5, 0, 1.1)
  stand.rotation.y = -0.35
  root.add(stand)
}

function makeTable(M, w, d) {
  const g = new THREE.Group()
  const h = LAYOUT.table.h
  box(w, 0.04, d, M.oak, 0, h - 0.02, 0, g)
  // pedestal base
  const col = cyl(0.04, 0.04, h - 0.05, M.steelBlack, 16)
  col.position.y = (h - 0.05) / 2
  g.add(col)
  const foot = box(w * 0.55, 0.03, 0.08, M.steelBlack, 0, 0.015, 0, g)
  const foot2 = box(0.08, 0.03, d * 0.7, M.steelBlack, 0, 0.015, 0, g)
  foot.castShadow = foot2.castShadow = true
  return g
}

// Chair faces +Z: a person sits looking +Z, backrest on the -Z side.
function makeChair(M) {
  const g = new THREE.Group()
  const seatH = 0.46
  box(0.44, 0.03, 0.42, M.darkMetal, 0, seatH - 0.03, 0, g)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.4, 1, 1, 1), M.cushion)
  seat.position.set(0, seatH + 0.012, 0.01)
  seat.castShadow = seat.receiveShadow = true
  g.add(seat)
  for (const [x, z] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) {
    const l = cyl(0.013, 0.011, seatH - 0.03, M.darkMetal, 10)
    l.position.set(x, (seatH - 0.03) / 2, z)
    g.add(l)
  }
  for (const x of [-0.2, 0.2]) {
    const p = cyl(0.013, 0.013, 0.46, M.darkMetal, 10)
    p.position.set(x, seatH + 0.23, -0.2)
    p.rotation.x = -0.1
    g.add(p)
  }
  const back = box(0.42, 0.26, 0.05, M.cushion, 0, seatH + 0.3, -0.215, g)
  back.rotation.x = -0.1
  return g
}

function setTable(root, M, x, z, decorate) {
  const y = LAYOUT.table.h
  // candle in a glass and a small cruet
  const pot = cyl(0.045, 0.035, 0.08, M.ceramic, 16)
  pot.position.set(x + 0.32, y + 0.04, z)
  root.add(pot)
  for (let i = 0; i < 7; i++) {
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshStandardMaterial({ color: '#3f8a35', roughness: 0.6 }))
    lf.scale.set(0.45, 1, 0.25)
    const a = (i / 7) * Math.PI * 2
    lf.position.set(x + 0.32 + Math.cos(a) * 0.025, y + 0.12, z + Math.sin(a) * 0.025)
    lf.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6)
    root.add(lf)
  }
  const oil = cyl(0.022, 0.026, 0.16, new THREE.MeshPhysicalMaterial({ color: '#9a8a2a', roughness: 0.05, transparent: true, opacity: 0.7 }), 16)
  oil.position.set(x - 0.38, y + 0.08, z + 0.05)
  root.add(oil)
  for (const side of [1, -1]) {
    const gl = cyl(0.033, 0.028, 0.11, M.clearGlass, 20)
    gl.position.set(x + 0.18 * side, y + 0.055, z + side * 0.22)
    gl.renderOrder = 3
    root.add(gl)
    const wtr = cyl(0.03, 0.026, 0.07, M.water, 20)
    wtr.position.set(x + 0.18 * side, y + 0.036, z + side * 0.22)
    root.add(wtr)
    if (decorate) {
      const plate = cyl(0.14, 0.1, 0.015, M.ceramic, 32)
      plate.position.set(x - 0.05 * side, y + 0.008, z + side * 0.24)
      root.add(plate)
    }
    const nap = box(0.1, 0.008, 0.18, M.linen, x - 0.26 * side, y + 0.004, z + side * 0.26, root)
    nap.castShadow = false
    for (const o of [-0.012, 0.012]) box(0.008, 0.004, 0.17, M.steel, x - 0.26 * side + o, y + 0.01, z + side * 0.26, root)
  }
}

function pendant(root, M, x, z) {
  const y = 2.25
  const cord = cyl(0.004, 0.004, 3.3 - y, M.steelBlack, 6)
  cord.position.set(x, y + (3.3 - y) / 2, z)
  root.add(cord)
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.2, 32, 1, true), new THREE.MeshStandardMaterial({ color: '#1f1c19', roughness: 0.45, metalness: 0.6, side: THREE.DoubleSide }))
  shade.position.set(x, y - 0.06, z)
  root.add(shade)
  const inner = new THREE.Mesh(new THREE.ConeGeometry(0.198, 0.198, 32, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe0b0', side: THREE.BackSide }))
  inner.position.copy(shade.position)
  root.add(inner)
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: '#fff1d6' }))
  bulb.position.set(x, y - 0.14, z)
  root.add(bulb)
  const light = new THREE.PointLight('#ffc48a', 4.5, 6, 1.5)
  light.position.set(x, y - 0.2, z)
  root.add(light)
  return light
}

function plant(root, M, x, z, y0 = 0) {
  if (!y0) {
    const pot = cyl(0.17, 0.13, 0.36, new THREE.MeshStandardMaterial({ color: '#e9e4dc', roughness: 0.5 }), 24)
    pot.position.set(x, 0.18, z)
    root.add(pot)
  }
  const leafM = new THREE.MeshPhysicalMaterial({ color: '#3f8f36', roughness: 0.45, clearcoat: 0.4, side: THREE.DoubleSide })
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI * 2 + i
    const lf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 6), leafM)
    lf.scale.set(0.42, 0.05, 1)
    const r = 0.08 + (i % 3) * 0.06
    lf.position.set(x + Math.cos(a) * r, y0 + 0.45 + (i % 5) * 0.12, z + Math.sin(a) * r)
    lf.rotation.set(0.6 + (i % 4) * 0.2, a, 0.4)
    lf.castShadow = true
    root.add(lf)
  }
}

function buildCounter(root, M, W) {
  const { z, h } = LAYOUT.counter
  const x0 = 0.3
  const x1 = 5.95
  const len = x1 - x0
  const cx = (x0 + x1) / 2
  // body with vertical oak slats
  box(len, h - 0.05, 0.55, new THREE.MeshStandardMaterial({ color: '#3a2a1e', roughness: 0.8 }), cx, (h - 0.05) / 2, z, root)
  const slat = new THREE.MeshStandardMaterial({ map: M.oak.map, color: '#f2c48a', roughness: 0.55 })
  for (let x = x0 + 0.05; x < x1; x += 0.09) box(0.07, h - 0.16, 0.02, slat, x, (h - 0.16) / 2 + 0.06, z + 0.285, root).castShadow = false
  // dark stone top with a warm LED strip glowing under its lip
  box(len + 0.06, 0.06, 0.7, new THREE.MeshPhysicalMaterial({ color: '#34302d', roughness: 0.3, clearcoat: 0.6 }), cx, h - 0.03, z + 0.02, root)
  const led = new THREE.Mesh(new THREE.BoxGeometry(len, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffc46b').multiplyScalar(3) }))
  led.position.set(cx, h - 0.085, z + 0.33)
  root.add(led)
  for (const x of [1.2, 3.1, 5.0]) {
    const wash = new THREE.SpotLight('#ffb35a', 2.5, 1.6, 1.2, 0.8, 1.2)
    wash.position.set(x, h - 0.1, z + 0.42)
    wash.target.position.set(x, 0, z + 0.3)
    root.add(wash, wash.target)
  }
  box(len, 0.08, 0.02, M.darkMetal, cx, 0.04, z + 0.29, root)

  // digital menu screens either side of the order board
  for (const [x, w, map] of [[0.75, 1.1, T.menuBoard()], [4.5, 1.2, T.pizzaPhoto()]]) {
    box(w + 0.08, w * 0.5625 + 0.08, 0.06, M.darkMetal, x, 2.5, -4.76, root)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.5625), new THREE.MeshBasicMaterial({ map, color: '#d8d8d8' }))
    scr.position.set(x, 2.5, -4.725)
    root.add(scr)
    const rod = cyl(0.006, 0.006, 0.5, M.darkMetal, 6)
    rod.position.set(x, 3.05, -4.76)
    root.add(rod)
  }
  // "Life is better with Pizza" wood panel on the right wall
  const life = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), new THREE.MeshStandardMaterial({ map: T.lifeIsBetter(), roughness: 0.6 }))
  life.position.set(5.99, 1.55, -2.3)
  life.rotation.y = -Math.PI / 2
  root.add(life)
  // the pass: heat lamps
  for (const x of [1.25, 2.05]) {
    const lamp = cyl(0.11, 0.14, 0.12, M.steelBlack, 24)
    lamp.position.set(x, 1.9, z)
    root.add(lamp)
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.1, 24), new THREE.MeshBasicMaterial({ color: '#ffb36b' }))
    glow.rotation.x = Math.PI / 2
    glow.position.set(x, 1.835, z)
    root.add(glow)
    const rod = cyl(0.006, 0.006, 1.35, M.steelBlack, 6)
    rod.position.set(x, 2.6, z)
    root.add(rod)
  }
  const heat = new THREE.SpotLight('#ffb070', 0.8, 3, 0.7, 0.6, 1.5)
  heat.position.set(1.65, 1.85, z)
  heat.target.position.set(1.65, 1.0, z)
  root.add(heat, heat.target)
  W.heatLight = heat
  // POS terminal + bell
  const bell = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.steel)
  bell.position.set(2.75, h + 0.005, z + 0.15)
  root.add(bell)
  W.bell = bell

  // token board hanging above the counter
  const { x: bx, y: by, z: bz } = LAYOUT.board
  box(1.86, 0.72, 0.08, M.steelBlack, bx, by, bz - 0.04, root)
  for (const dx of [-0.75, 0.75]) {
    const r = cyl(0.006, 0.006, 3.3 - by - 0.36, M.steelBlack, 6)
    r.position.set(bx + dx, by + 0.36 + (3.3 - by - 0.36) / 2, bz - 0.04)
    root.add(r)
  }
  W.boardScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.62), new THREE.MeshBasicMaterial({ toneMapped: false }))
  W.boardScreen.position.set(bx, by, bz + 0.002)
  root.add(W.boardScreen)
}

function buildKitchen(root, M, W) {
  const B = LAYOUT.bench
  // prep bench: stainless frame, marble top, flour dusting
  box(2.2, B.h - 0.05, 0.7, M.brushed, B.x, (B.h - 0.05) / 2, B.z, root)
  box(2.26, 0.05, 0.74, M.marble, B.x, B.h - 0.025, B.z, root)
  const flour = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshStandardMaterial({ map: T.flour(), transparent: true, roughness: 1, depthWrite: false }))
  flour.rotation.x = -Math.PI / 2
  flour.position.set(B.x, B.h + 0.001, B.z + 0.05)
  root.add(flour)
  // dough tray with resting balls
  const tray = box(0.5, 0.06, 0.35, new THREE.MeshStandardMaterial({ color: '#d9d4c8', roughness: 0.5 }), B.x - 0.75, B.h + 0.03, B.z - 0.12, root)
  const doughMat = new THREE.MeshPhysicalMaterial({ map: T.dough(), roughness: 0.65, sheen: 0.4, sheenColor: new THREE.Color('#fff8e8') })
  W.doughMat = doughMat
  for (let i = 0; i < 6; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 14), doughMat)
    b.scale.y = 0.7
    b.position.set(B.x - 0.92 + (i % 3) * 0.16, B.h + 0.085, B.z - 0.2 + Math.floor(i / 3) * 0.16)
    b.castShadow = true
    root.add(b)
  }
  // topping bain-marie on the bench
  const pans = ['#b32a14', '#f0ead8', '#3a7a34', '#2a2526', '#c98a4a']
  pans.forEach((c, i) => {
    const p = box(0.15, 0.08, 0.2, M.steel, B.x + 0.35 + i * 0.16, B.h + 0.04, B.z - 0.22, root)
    const f = box(0.13, 0.01, 0.18, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }), B.x + 0.35 + i * 0.16, B.h + 0.075, B.z - 0.22, root)
    p.castShadow = f.castShadow = false
  })
  // back counter + shelves
  box(3.6, 0.9, 0.6, M.brushed, 2.3, 0.45, -7.65, root)
  box(3.6, 0.03, 0.62, M.steel, 2.3, 0.915, -7.65, root)
  for (const y of [1.6, 2.1]) box(3.4, 0.03, 0.32, M.steel, 2.3, y, -7.82, root)
  const jarColors = ['#a33b1c', '#d9c38a', '#5e7d3a', '#c9a26b', '#7c2d17', '#e7dfc9']
  for (let i = 0; i < 16; i++) {
    const j = cyl(0.05, 0.05, 0.16, new THREE.MeshPhysicalMaterial({ color: jarColors[i % jarColors.length], roughness: 0.2, clearcoat: 1 }), 12)
    j.position.set(0.75 + (i % 8) * 0.42, (i < 8 ? 1.6 : 2.1) + 0.095, -7.82)
    root.add(j)
  }
  // tomato tins and a mixer on the back counter
  for (let i = 0; i < 4; i++) {
    const t = cyl(0.07, 0.07, 0.18, new THREE.MeshStandardMaterial({ color: i % 2 ? '#c4321c' : '#2b6b3a', roughness: 0.4, metalness: 0.5 }), 20)
    t.position.set(0.9 + i * 0.17, 1.0, -7.6)
    root.add(t)
  }
  const mixer = box(0.5, 0.6, 0.45, new THREE.MeshStandardMaterial({ color: '#d7d3c9', roughness: 0.4, metalness: 0.3 }), 3.4, 1.22, -7.65, root)
  mixer.castShadow = true

  // ---- wood-fired oven ----------------------------------------------------
  const O = LAYOUT.oven
  const oven = new THREE.Group()
  oven.position.set(O.x, 0, O.z)
  oven.rotation.y = Math.atan2(O.dir.x, O.dir.z) // local +Z faces out of the mouth
  root.add(oven)
  W.oven = oven
  const baseMat = new THREE.MeshStandardMaterial({ map: T.brick(), roughness: 0.9 })
  const base = cyl(1.05, 1.08, 1.0, baseMat, 40)
  base.position.y = 0.5
  oven.add(base)
  const lip = cyl(1.1, 1.1, 0.06, M.marble, 40)
  lip.position.y = 1.0
  oven.add(lip)
  // dome with dark mosaic tile
  const mosaic = mosaicTexture()
  const domeMat = new THREE.MeshPhysicalMaterial({ map: mosaic, roughness: 0.35, metalness: 0.25, clearcoat: 0.5 })
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.0, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), domeMat)
  dome.scale.y = 0.82
  dome.position.y = 1.03
  dome.castShadow = true
  oven.add(dome)
  // mouth arch
  const archShape = new THREE.Shape()
  archShape.moveTo(-0.42, 0)
  archShape.lineTo(-0.42, 0.22)
  archShape.absarc(0, 0.22, 0.42, Math.PI, 0, true)
  archShape.lineTo(0.42, 0)
  archShape.lineTo(-0.42, 0)
  const hole = new THREE.Path()
  hole.moveTo(-0.3, 0)
  hole.lineTo(-0.3, 0.18)
  hole.absarc(0, 0.18, 0.3, Math.PI, 0, true)
  hole.lineTo(0.3, 0)
  hole.lineTo(-0.3, 0)
  archShape.holes.push(hole)
  const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(archShape, { depth: 0.22, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }), new THREE.MeshStandardMaterial({ color: '#3b3632', roughness: 0.6, metalness: 0.4 }))
  arch.position.set(0, 1.03, 0.82)
  arch.castShadow = true
  oven.add(arch)
  // oven interior: dark cavity, glowing floor, fire at the back
  const cavity = new THREE.Mesh(new THREE.SphereGeometry(0.9, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#120c09', roughness: 1, side: THREE.BackSide, emissive: '#3a1606', emissiveIntensity: 0.6 }))
  cavity.scale.y = 0.6
  cavity.position.y = 1.04
  oven.add(cavity)
  const ovenFloor = new THREE.Mesh(new THREE.CircleGeometry(0.88, 40), new THREE.MeshStandardMaterial({ color: '#4a3a30', roughness: 0.9, emissive: '#5a2008', emissiveIntensity: 0.5 }))
  ovenFloor.rotation.x = -Math.PI / 2
  ovenFloor.position.y = 1.045
  oven.add(ovenFloor)
  // logs + fire at the back left
  const logM = new THREE.MeshStandardMaterial({ color: '#2a1a10', roughness: 1, emissive: '#ff4a0a', emissiveIntensity: 0.4 })
  for (let i = 0; i < 4; i++) {
    const log = cyl(0.045, 0.05, 0.5, logM, 10)
    log.rotation.z = Math.PI / 2
    log.rotation.y = -0.6 + i * 0.35
    log.position.set(-0.35 + i * 0.07, 1.1 + (i % 2) * 0.06, -0.45)
    oven.add(log)
  }
  W.flames = []
  const flameTex = flameTexture()
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(
      new THREE.PlaneGeometry(0.3, 0.55),
      new THREE.MeshBasicMaterial({ map: flameTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, color: i % 2 ? '#ffb04a' : '#ff7a24' }),
    )
    f.position.set(-0.45 + i * 0.07, 1.3, -0.42 + (i % 3) * 0.05)
    f.userData.seed = i * 1.7
    oven.add(f)
    W.flames.push(f)
  }
  W.fireLight = new THREE.PointLight('#ff8a3a', 6, 4, 1.6)
  W.fireLight.position.set(-0.2, 1.35, -0.2)
  oven.add(W.fireLight)
  W.mouthLight = new THREE.PointLight('#ff9a50', 3, 3.5, 1.8)
  W.mouthLight.position.set(0, 1.3, 1.25)
  oven.add(W.mouthLight)
  // flue to the ceiling
  const flue = cyl(0.16, 0.18, 1.5, new THREE.MeshStandardMaterial({ color: '#8a4b2a', roughness: 0.35, metalness: 0.9 }), 24)
  flue.position.set(0, 2.55, 0.35)
  oven.add(flue)
  // peel rack beside the oven
  const peels = new THREE.Group()
  for (let i = 0; i < 2; i++) {
    const p = makePeel(M, i === 0)
    p.rotation.x = -Math.PI / 2 + 0.12
    p.position.set(i * 0.25, 0.0, 0)
    peels.add(p)
  }
  peels.position.set(5.8, 1.85, -5.6)
  peels.rotation.y = -Math.PI / 2
  root.add(peels)

  // working peel used in the story (hidden until needed)
  W.peel = makePeel(M, true)
  W.peel.visible = false
  root.add(W.peel)
}

// Peel: metal blade on a long handle. Origin at the blade centre, handle along -Z.
export function makePeel(M, metal) {
  const g = new THREE.Group()
  const bladeM = metal ? M.brushed : M.oak
  const blade = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.006, 40), bladeM)
  blade.scale.z = 1.08
  blade.castShadow = true
  g.add(blade)
  const neck = box(0.12, 0.006, 0.12, bladeM, 0, 0, -0.24, g)
  const handle = cyl(0.016, 0.016, 1.1, M.oak, 10)
  handle.rotation.x = Math.PI / 2
  handle.position.z = -0.85
  handle.castShadow = true
  g.add(handle)
  neck.castShadow = true
  return g
}

function mosaicTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  g.fillStyle = '#111'
  g.fillRect(0, 0, 512, 512)
  const s = 16
  for (let y = 0; y < 512; y += s)
    for (let x = 0; x < 512; x += s) {
      const r = Math.random()
      g.fillStyle = r > 0.88 ? '#b8743a' : r > 0.76 ? '#8a4a24' : `hsl(20, 8%, ${10 + Math.random() * 12}%)`
      g.fillRect(x + 1, y + 1, s - 2, s - 2)
    }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(4, 2)
  return t
}

function flameTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 256
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(64, 190, 4, 64, 160, 110)
  grd.addColorStop(0, 'rgba(255,240,200,1)')
  grd.addColorStop(0.25, 'rgba(255,170,60,0.9)')
  grd.addColorStop(0.6, 'rgba(220,70,10,0.35)')
  grd.addColorStop(1, 'rgba(120,20,0,0)')
  g.fillStyle = grd
  g.beginPath()
  g.moveTo(64, 0)
  g.bezierCurveTo(120, 90, 128, 200, 64, 256)
  g.bezierCurveTo(0, 200, 8, 90, 64, 0)
  g.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}
