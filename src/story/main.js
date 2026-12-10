// Scroll-driven story: one continuous 3D restaurant, scrubbed by the scroll position.
// Every frame is a pure function of `u` (0..SCENES.length), so scrolling back plays it in reverse.
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { buildWorld, LAYOUT, makePeel } from './world.js'
import { Human, Path, walk, pose, blend, add, SIT, STAND, angleLerp } from './human.js'
import { buildPizza } from './pizza.js'
import { tokenBoard, tablet } from './screens.js'
import { loadAvatars } from './avatars.js'
import { SCENES } from './scenes.js'
import './story.css'

const { clamp, lerp, smoothstep } = THREE.MathUtils
const ss = (t, a, b) => smoothstep(t, a, b)
const seg = (u, i) => clamp(u - i, 0, 1)
const v3 = (x, y, z) => new THREE.Vector3(x, y, z)
const over = (base, o) => ({ ...base, ...o })

// ---------------------------------------------------------------------------
// renderer, scene, post
const canvas = document.getElementById('stage')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75))
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.92
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap

const scene = new THREE.Scene()
scene.background = new THREE.Color('#e9dccb')
const pmrem = new THREE.PMREMGenerator(renderer)
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
scene.environmentIntensity = 0.4

const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.03, 80)

const composer = new EffectComposer(renderer)
composer.addPass(new RenderPass(scene, camera))
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.5, 0.45, 1.6)
composer.addPass(bloom)
composer.addPass(new OutputPass())

// ---------------------------------------------------------------------------
// lights
scene.add(new THREE.HemisphereLight('#fff1de', '#8a5a3a', 0.55))

function spot(color, intensity, pos, target, angle, castShadow = true) {
  const s = new THREE.SpotLight(color, intensity, 14, angle, 0.65, 1.4)
  s.position.copy(pos)
  s.target.position.copy(target)
  s.castShadow = castShadow
  s.shadow.mapSize.set(1024, 1024)
  s.shadow.bias = -0.0002
  s.shadow.normalBias = 0.02
  s.shadow.radius = 4
  scene.add(s, s.target)
  return s
}
// warm practical-style key lights
spot('#ffc996', 11, v3(-2.6, 3.2, -1.6), v3(-2.0, 0.6, -2.9), 0.75)
spot('#ffe4c4', 3.0, v3(2.2, 3.2, -5.0), v3(2.4, 0.8, -6.3), 0.85)
spot('#ffd7a8', 10, v3(-4.3, 3.2, -5.0), v3(-4, 0, -4.5), 0.9, false)
spot('#ffe2c0', 9, v3(3.0, 3.2, -2.5), v3(3.0, 0, -3.5), 1.0, false)
// bright mall concourse outside the shop
const street = spot('#fff0dc', 22, v3(-1.5, 4.4, 4.2), v3(-3.0, 0, 1.2), 0.95)
street.shadow.camera.far = 12
const mall = new THREE.DirectionalLight('#fff3e2', 0.5)
mall.position.set(4, 8, 10)
scene.add(mall)
// interior glow spilling out of the windows
const spill = new THREE.PointLight('#ffb070', 6, 6, 1.5)
spill.position.set(-2.5, 1.8, -0.8)
scene.add(spill)

// ---------------------------------------------------------------------------
// world + cast
const W = buildWorld(scene)
const pizza = buildPizza(W.doughMat)
scene.add(pizza.group)

// the cast, dressed like the reference: blue shirt and jeans, staff in red with caps
const customer = new Human({
  skin: '#b48a73', hair: '#1c1512', hairStyle: 'swoop',
  top: '#2c5fcf', collar: true, innerShirt: '#2c5fcf', pants: '#1f2b4a', shoes: '#f4f2ee', sole: '#ffffff', belt: '#1a1a1a',
})
const waiter = new Human({
  skin: '#b8907b', hair: '#16100d', hairStyle: 'bun', cap: '#c8202a',
  top: '#c8202a', sleeves: 'short', collar: true, pants: '#1d1d1f', shoes: '#151515', sole: '#222', apron: '#1d1b1b',
})
const chef = new Human({
  skin: '#a87862', hair: '#110d0b', hairStyle: 'short', chefHat: true, chefJacket: true,
  top: '#f4f2ec', pants: '#1e1e20', shoes: '#151515', sole: '#222', apron: '#c8202a',
})

// other diners, so the room feels alive
const DINERS = [
  { x: -4.5, z: -4.9, heading: Math.PI, o: { skin: '#9a6444', hair: '#2a1a12', hairStyle: 'short', top: '#8a1e2c', pants: '#2a3350' } },
  { x: -4.5, z: -6.5, heading: 0, o: { skin: '#c48d68', hair: '#1c120c', hairStyle: 'bun', top: '#f2a3b8', sleeves: 'short', pants: '#3a3f5a' } },
  { x: -2.0, z: -6.5, heading: 0, o: { skin: '#8a5a3c', hair: '#151010', hairStyle: 'swoop', top: '#1f8a7a', pants: '#2b2b2b' } },
  { x: -4.5, z: -3.95, heading: 0, o: { skin: '#b3805c', hair: '#3b2417', hairStyle: 'short', top: '#b9a6e0', pants: '#4a4a52', beard: true } },
].map((d, i) => {
  const h = new Human({ shoes: '#f0f0f0', sole: '#ffffff', ...d.o })
  h.place(d.x, d.z, d.heading)
  scene.add(h.root)
  return { ...d, h, seed: i * 1.9 }
})
// a pizza already on the couple's table
const tablePizza = buildPizza(W.doughMat)
tablePizza.setState({ press: 1, stretch: 1, sauce: 1, cheese: 1, basil: 1, bake: 1, slice: 1 })
tablePizza.group.position.set(-4.5, LAYOUT.table.h + 0.012, -5.7)
scene.add(tablePizza.group)
{
  const tray = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.012, 40), W.mat.brushed)
  tray.position.set(-4.5, LAYOUT.table.h + 0.006, -5.7)
  scene.add(tray)
}
function updateDiners(time) {
  for (const d of DINERS) {
    const t = time + d.seed
    const talk = Math.sin(t * 0.7) > 0.2 ? 1 : 0
    const gest = Math.max(0, Math.sin(t * 1.3)) * talk
    d.h.drive(
      over(SIT, {
        lShoulderX: -0.5, rShoulderX: -0.55 - gest * 0.35, lElbowX: -1.0, rElbowX: -0.9 - gest * 0.5,
        lShoulderZ: 0.16, rShoulderZ: -0.2, lHandY: -1.2, rHandY: 1.2,
        headX: 0.05 + Math.sin(t * 2.1) * 0.04 * talk, headY: Math.sin(t * 0.4) * 0.15, spineX: 0.08 + Math.sin(t * 0.9) * 0.03,
      }),
      frameDt, time, { stiffness: 6 },
    )
  }
  // the couple look at each other and take turns talking; the others glance around
  const [a, b, c2, d2] = DINERS
  const aTalk = Math.sin((time + 1) * 0.45) > 0 ? 1 : 0
  a.h.face(time, { look: b.h.head.getWorldPosition(new THREE.Vector3()), talk: aTalk * 0.8, smile: 0.4 + (1 - aTalk) * 0.4 })
  b.h.face(time, { look: a.h.head.getWorldPosition(new THREE.Vector3()), talk: (1 - aTalk) * 0.8, smile: 0.5 + aTalk * 0.4 })
  c2.h.face(time, { look: v3(-2.0, 0.8, -5.7), smile: 0.2 })
  d2.h.face(time, { look: v3(-4.5 + Math.sin(time * 0.2), 1.2, -2.0), smile: 0.3 })
}
let frameDt = 1 / 60
scene.add(customer.root, waiter.root, chef.root)
// photographic faces (fictional people, generated for this story) mapped onto the heads
const FACES = [
  [customer, 'customer', { size: 200, eyeL: [80, 86], eyeR: [120, 86], mouthY: 122 }],
  [waiter, 'waiter', { size: 200, eyeL: [81, 86.5], eyeR: [119, 86.5], mouthY: 120 }],
  [chef, 'chef', { size: 200, eyeL: [81, 74], eyeR: [119, 74], mouthY: 107 }],
]
for (const [h, name, L] of FACES) {
  const img = new Image()
  img.onload = () => h.setFace(img, L)
  img.src = `${import.meta.env.BASE_URL}faces/${name}.jpg`
}
// Mixamo characters replace the mannequins when their files are present (public/characters/)
let avatars = {}
let lastU = 0
loadAvatars({ customer, waiter, chef }, scene).then((a) => {
  avatars = a
  update(lastU, 0)
})

// props
const menu = buildMenu()
scene.add(menu.group)
const tabScreen = tablet()
const tab = new THREE.Group()
{
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.012, 0.18), new THREE.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.4, metalness: 0.6 }))
  body.castShadow = true
  tab.add(body)
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.235, 0.165), new THREE.MeshBasicMaterial({ map: tabScreen.texture, color: '#9a9a9a' }))
  scr.rotation.x = -Math.PI / 2
  scr.position.y = 0.0065
  tab.add(scr)
}
scene.add(tab)
const board = tokenBoard()
W.boardScreen.material.map = board.texture
W.boardScreen.material.needsUpdate = true

const ladle = new THREE.Group()
{
  const m = new THREE.MeshStandardMaterial({ color: '#c9ccd0', roughness: 0.25, metalness: 0.95 })
  const cup = new THREE.Mesh(new THREE.SphereGeometry(0.04, 20, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m)
  cup.scale.y = 0.45
  ladle.add(cup)
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.3, 8), m)
  h.position.set(0, 0.12, -0.06)
  h.rotation.x = -0.6
  ladle.add(h)
  ladle.traverse((o) => (o.castShadow = true))
}
scene.add(ladle)
const cutter = new THREE.Group()
{
  const m = new THREE.MeshStandardMaterial({ color: '#d0d3d6', roughness: 0.2, metalness: 1 })
  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.003, 32), m)
  wheel.rotation.z = Math.PI / 2
  wheel.position.y = 0.045
  cutter.add(wheel)
  const h = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.13, 10), new THREE.MeshStandardMaterial({ color: '#1a1a1a', roughness: 0.5 }))
  h.rotation.x = Math.PI / 2 - 0.7
  h.position.set(0, 0.095, -0.06)
  cutter.add(h)
}
scene.add(cutter)
const serveBoard = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 48), W.mat.oak)
serveBoard.position.set(1.65, LAYOUT.counter.h + 0.01, -5.0)
serveBoard.castShadow = serveBoard.receiveShadow = true
scene.add(serveBoard)

// ---------------------------------------------------------------------------
// paths
const P = {
  approach: new Path([[-3.55, 3.7], [-3.52, 2.2], [-3.5, 0.7]]),
  enter: new Path([[-3.5, 0.7], [-3.45, -0.2], [-3.25, -1.2]]),
  toTable: new Path([[-3.25, -1.2], [-3.0, -1.75], [-2.55, -2.14], [-2.0, -2.2]]),
  waiterIn: new Path([[0.05, -4.35], [-0.45, -3.55], [-0.95, -2.65], [-1.2, -2.42]]),
  waiterOut: new Path([[-1.2, -2.42], [-0.9, -3.05], [-0.4, -3.85], [0.15, -4.35]]),
  chefToOven: new Path([[2.0, -6.78], [2.9, -6.85], [3.45, -6.4], [3.62, -5.55]]),
  chefToPass: new Path([[3.62, -5.55], [2.8, -5.68], [1.65, -5.66]]),
}
const STANCE = v3(3.62, 0, -5.55) // in front of the oven mouth
const OVEN_IN = LAYOUT.oven.dir.clone().negate() // direction from the stance into the oven
const MENU_TABLE = { pos: v3(-2.0, LAYOUT.table.h + 0.006, -2.98), rotX: -Math.PI / 2 }
const MENU_HELD = { pos: v3(-2.0, 0.97, -2.8), rotX: -0.5 }

// ---------------------------------------------------------------------------
// the timeline
function update(u, time) {
  lastU = u
  updateDiners(time)
  // ---- door ----
  const s0 = seg(u, 0)
  const s1 = seg(u, 1)
  const open = ss(s0, 0.42, 0.62) * (1 - ss(s1, 0.25, 0.65))
  W.door.rotation.y = open * 1.42

  // ---- customer ----
  let c = { x: 0, z: 0, heading: Math.PI, pose: STAND }
  if (u < 1) {
    if (s0 < 0.4) {
      const w = walk(P.approach, s0 / 0.4)
      c = { ...w }
      // reach for the handle as they arrive
      const r = ss(s0, 0.3, 0.4)
      c.pose = blend(c.pose, pose({ rShoulderX: -0.95, rShoulderZ: -0.05, rElbowX: -0.45, rHandX: -0.2 }), r * 0.0)
    } else if (s0 < 0.52) {
      const at = P.approach.at(1)
      const r = ss(s0, 0.4, 0.47)
      c = { ...at, pose: blend(STAND, pose({ rShoulderX: -1.05, rShoulderZ: 0.02, rElbowX: -0.35, rHandX: 0.1, spineX: 0.05, headX: 0.05 }), r) }
    } else {
      const t = (s0 - 0.52) / 0.48
      const w = walk(P.enter, t)
      const push = 1 - ss(t, 0.2, 0.45)
      c = { ...w, pose: blend(w.pose, add(w.pose, { rShoulderX: -1.05 - w.pose.rShoulderX, rElbowX: -0.35 - w.pose.rElbowX }), push) }
    }
  } else if (u < 2) {
    const t = s1 / 0.85
    if (t <= 1) {
      c = walk(P.toTable, t)
    } else {
      const at = P.toTable.at(1)
      const k = ss(s1, 0.85, 1)
      c = { ...at, heading: angleLerp(at.heading, Math.PI, k), pose: blend(STAND, pose({ lThighX: -0.12, rThighX: 0.08, lShinX: 0.15 }), Math.sin(k * Math.PI) * 0.6) }
    }
  } else if (u < 3) {
    const s = seg(u, 2)
    const lower = ss(s, 0.12, 0.62)
    const scoot = ss(s, 0.68, 0.95)
    const z = lerp(lerp(-2.2, -1.97, lower), -2.34, scoot)
    const lean = Math.sin(lower * Math.PI) * 0.28
    let p = blend(STAND, SIT, lower)
    p = add(p, { spineX: lean, headX: -lean * 0.5, lShoulderX: -lean * 0.9, rShoulderX: -lean * 0.9, lElbowX: -lean * 1.2, rElbowX: -lean * 1.2 })
    // hands grip the seat while scooting in
    p = blend(p, over(SIT, { lShoulderX: 0.1, rShoulderX: 0.1, lElbowX: -0.15, rElbowX: -0.15, lShoulderZ: 0.28, rShoulderZ: -0.28 }), Math.sin(scoot * Math.PI) * 0.8)
    c = { x: -2.0, z, heading: Math.PI, pose: p }
  } else {
    c = { x: -2.0, z: -2.34, heading: Math.PI, pose: SIT }
  }

  // chair: pulled out until the scoot
  W.custChair.position.z = lerp(LAYOUT.chairOut, LAYOUT.chairIn, ss(seg(u, 2), 0.68, 0.95))

  // ---- menu ----
  const s3 = seg(u, 3)
  const s4 = seg(u, 4)
  const lift = ss(s3, 0.22, 0.45) * (1 - ss(s4, 0.84, 0.98))
  const openAmt = ss(s3, 0.38, 0.55) * (1 - ss(s4, 0.8, 0.9))
  const lowerForOrder = ss(s4, 0.42, 0.55) * (1 - ss(s4, 0.8, 0.9))
  {
    const p = MENU_TABLE.pos.clone().lerp(MENU_HELD.pos, lift)
    p.y += Math.sin(lift * Math.PI) * 0.05 - lowerForOrder * 0.12
    p.z -= lowerForOrder * 0.04
    menu.group.position.copy(p)
    menu.group.rotation.set(lerp(MENU_TABLE.rotX, MENU_HELD.rotX, lift) - lowerForOrder * 0.5, 0, 0)
    menu.setOpen(openAmt)
  }
  if (u >= 3) {
    const reach = ss(s3, 0.02, 0.22) * (1 - ss(s3, 0.25, 0.4))
    const hold = lift
    let p = SIT
    p = blend(p, over(SIT, { spineX: 0.3, lShoulderX: -1.15, rShoulderX: -1.15, lElbowX: -0.25, rElbowX: -0.25, lShoulderZ: 0.06, rShoulderZ: -0.06, lHandX: -0.3, rHandX: -0.3, headX: 0.3 }), reach)
    const holdPose = over(SIT, { spineX: 0.06, lShoulderX: -0.7, rShoulderX: -0.7, lElbowX: -1.38, rElbowX: -1.38, lShoulderZ: 0.12, rShoulderZ: -0.12, lHandX: 0.2, rHandX: 0.2, headX: 0.38 })
    p = blend(p, holdPose, hold)
    // reading: eyes move across the page
    const read = ss(s3, 0.5, 0.6) * (1 - ss(s4, 0.3, 0.42))
    p = add(p, { headY: Math.sin(s3 * 18) * 0.06 * read, headX: Math.sin(s3 * 9) * 0.03 * read })
    // look up at the server, point at the Margherita
    const look = ss(s4, 0.3, 0.42) * (1 - ss(s4, 0.9, 1))
    p = add(p, { headY: -0.55 * look, headX: -0.28 * look, chestY: -0.15 * look })
    const point = ss(s4, 0.48, 0.58) * (1 - ss(s4, 0.7, 0.8))
    p = blend(p, over(p, { rShoulderX: -0.95, rElbowX: -0.35, rShoulderZ: 0.08, rShoulderY: 0.1, rHandX: 0.3 }), point)
    // later: glance at the order board, then relax
    const s5 = seg(u, 5)
    const glance = ss(s5, 0.05, 0.25) * (1 - ss(u, 6.3, 6.8))
    p = add(p, { headY: -0.75 * glance, chestY: -0.3 * glance, headX: -0.18 * glance })
    const relax = ss(s4, 0.9, 1)
    p = blend(p, over(SIT, { lShoulderX: -0.45, rShoulderX: -0.5, lElbowX: -1.05, rElbowX: -0.95, lShoulderZ: 0.16, rShoulderZ: -0.2, lHandY: -1.2, rHandY: 1.2, headX: 0.05, headY: p.headY, chestY: p.chestY }), relax)
    c.pose = p
  }
  customer.place(c.x, c.z, c.heading)
  customer.drive(c.pose, frameDt, time, { stiffness: c.walkAmt ? 40 : 14, idle: c.walkAmt ? 0.3 : 1 })
  avatars.customer?.sync(c)

  // ---- waiter ----
  let w = { x: 0.15, z: -4.35, heading: 0.4, pose: STAND }
  const s5 = seg(u, 5)
  if (u >= 4 && u < 5) {
    if (s4 < 0.38) w = walk(P.waiterIn, s4 / 0.38)
    else {
      const at = P.waiterIn.at(1)
      w = { ...at, heading: angleLerp(at.heading, -1.49, ss(s4, 0.38, 0.46)), pose: STAND }
    }
  } else if (u >= 5) {
    if (s5 < 0.6) w = walk(P.waiterOut, s5 / 0.6)
    else {
      const at = P.waiterOut.at(1)
      w = { ...at, heading: angleLerp(at.heading, 0.9, ss(s5, 0.6, 0.75)), pose: STAND }
    }
  }
  // tablet: held in the left hand, tapped by the right
  const tabUp = (u >= 4 ? ss(s4, 0.3, 0.48) : 0) * (1 - ss(s5, 0.0, 0.12))
  const tapIdx = u >= 4 && u < 5 ? s4 : 0
  const taps = [0.6, 0.76].map((t0) => Math.max(0, 1 - Math.abs(tapIdx - t0) / 0.04))
  const tapNow = Math.max(...taps)
  w.pose = blend(w.pose, add(w.pose, { lShoulderX: -0.25 - w.pose.lShoulderX, lElbowX: -1.25 - w.pose.lElbowX, lShoulderZ: -0.02 - w.pose.lShoulderZ + 0.06, lHandX: -0.3, rShoulderX: -0.35 - w.pose.rShoulderX, rElbowX: -1.35 - w.pose.rElbowX + tapNow * 0.2, rShoulderZ: 0.02, rShoulderY: 0.25, headX: 0.38, rHandX: -0.5 }), tabUp)
  if (u >= 4 && u < 5) {
    const nod = Math.sin(ss(s4, 0.86, 0.96) * Math.PI) * 0.2
    w.pose = add(w.pose, { headX: nod })
  }
  waiter.place(w.x, w.z, w.heading)
  waiter.drive(w.pose, frameDt, time, { stiffness: w.walkAmt ? 40 : 14, idle: w.walkAmt ? 0.3 : 1 })
  avatars.waiter?.sync(w)
  // tablet in world space, relative to the waiter's chest
  {
    tab.visible = tabUp > 0.02
    const off = v3(0.04, 1.1, 0.42).applyAxisAngle(v3(0, 1, 0), w.heading)
    tab.position.set(w.x + off.x, off.y, w.z + off.z)
    tab.rotation.set(0, w.heading, 0)
    tab.rotateX(0.55)
    tab.scale.setScalar(lerp(0.6, 1, tabUp))
    const step = u < 4.6 ? 0 : u < 4.76 ? 1 : u < 4.82 ? 2 : 3
    tabScreen.update({ step, tap: +tapNow.toFixed(2), tapX: tapIdx < 0.68 ? 0.3 : 0.83, tapY: tapIdx < 0.68 ? 0.27 : 0.87 })
  }

  // ---- order board ----
  {
    const arrive = ss(u, 5.12, 5.3)
    const glow = arrive * (0.55 + 0.45 * Math.sin(time * 4)) * (1 - ss(u, 6.2, 6.6)) + ss(u, 9.72, 9.82) * (0.6 + 0.4 * Math.sin(time * 5))
    let st
    if (u < 9.72) st = { prep: arrive > 0 ? [25, 26, 27] : [24, 25, 26], ready: arrive > 0 ? [22, 23, 24] : [21, 22, 23], prepHi: { n: 27, slide: arrive, glow: u < 9.72 ? glow : 0 }, readyHi: { n: -1, slide: 1, glow: 0 } }
    else {
      const r = ss(u, 9.72, 9.82)
      st = { prep: [28, 29], ready: [25, 26, 27], prepHi: { n: -1, slide: 1, glow: 0 }, readyHi: { n: 27, slide: r, glow } }
    }
    const round = (o) => JSON.parse(JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v * 20) / 20 : v)))
    board.update(round(st))
  }

  // ---- chef & pizza ----
  updateKitchen(u, time)
  updateFaces(u, time)
}

const B = LAYOUT.bench
const PIZ = v3(B.x, B.h + 0.001, B.z + 0.08) // where the pizza is made
const BALL_FROM = v3(B.x - 0.75, B.h + 0.06, B.z - 0.1)
const CHEF_HOME = { x: 2.0, z: -6.78 }

// Where each person looks, when they talk and smile, scene by scene.
const headOf = (h) => h.head.getWorldPosition(new THREE.Vector3()).add(v3(0, 0.1, 0))
function updateFaces(u, time) {
  const s4 = seg(u, 4)
  const s5 = seg(u, 5)
  // customer
  let look = null
  let talk = 0
  let smile = 0.25
  let brow = 0
  if (u < 0.5) look = v3(-1.5, 3.2, 0.2) // the glowing sign
  else if (u < 1) look = W.doorHandle.clone().add(v3(0, 0.2, -1.5))
  else if (u < 2) look = v3(LAYOUT.table.x, 0.9, LAYOUT.table.z)
  else if (u < 3) look = v3(-2.0, 0.85, -3.3)
  else if (u < 4.3) look = menu.group.position.clone()
  else if (u < 4.92) {
    look = headOf(waiter)
    // he orders: "One Margherita, please", then smiles while she confirms
    talk = ss(s4, 0.46, 0.5) * (1 - ss(s4, 0.66, 0.7))
    smile = 0.35 + ss(s4, 0.7, 0.8) * 0.5
    brow = ss(s4, 0.3, 0.4) * (1 - ss(s4, 0.5, 0.6))
  } else if (u < 6.3) {
    look = v3(LAYOUT.board.x, LAYOUT.board.y, LAYOUT.board.z)
    smile = 0.3 + ss(s5, 0.15, 0.35) * 0.55
    brow = ss(s5, 0.1, 0.25) * (1 - ss(s5, 0.4, 0.6))
  } else look = v3(2.0, 1.2, -5.8)
  customer.face(time, { look, talk, smile, brow })
  // server
  let wl = null
  let wt = 0
  let ws = 0.45
  if (u >= 4 && u < 5) {
    wl = s4 < 0.4 ? null : s4 > 0.55 && s4 < 0.8 ? tab.position.clone() : headOf(customer)
    // greets him, then repeats the order back
    wt = ss(s4, 0.38, 0.42) * (1 - ss(s4, 0.46, 0.48)) + ss(s4, 0.8, 0.83) * (1 - ss(s4, 0.9, 0.93))
    ws = 0.7
  }
  waiter.face(time, { look: wl, talk: wt, smile: ws })
  // chef: eyes on the work
  let cl = pizza.group.position.clone()
  let cs = 0.2
  if (u < 6) cl = v3(2.0, 0.92, -6.1)
  if (u >= 9) cs = 0.2 + ss(seg(u, 9), 0.85, 0.95) * 0.7
  chef.face(time, { look: cl, smile: cs })
}

function updateKitchen(u, time) {
  const s6 = seg(u, 6)
  const s7 = seg(u, 7)
  const s8 = seg(u, 8)
  const s9 = seg(u, 9)
  const state = {
    press: ss(s6, 0.18, 0.4),
    stretch: ss(s6, 0.42, 0.85),
    sauce: u >= 7 ? ss(s7, 0.04, 0.32) : 0,
    cheese: u >= 7 ? ss(s7, 0.36, 0.62) : 0,
    basil: u >= 7 ? ss(s7, 0.66, 0.78) : 0,
    bake: u >= 8 ? ss(s8, 0.5, 0.9) : 0,
    slice: u >= 9 ? ss(s9, 0.55, 0.82) : 0,
    steam: u >= 8 ? ss(s8, 0.86, 1) : 0,
  }
  pizza.setState(state, time, camera)
  pizza.group.visible = u > 5.6

  let c = { x: CHEF_HOME.x, z: CHEF_HOME.z, heading: 0, pose: STAND }
  // idle prep before the order arrives: wiping the bench
  if (u < 6) {
    const wipe = Math.sin(u * 14) * 0.25
    c.pose = pose({ spineX: 0.18, headX: 0.35, rShoulderX: -0.7 + wipe * 0.3, rElbowX: -0.5, rShoulderY: wipe, lShoulderX: -0.2, lElbowX: -0.4 })
  }
  const peel = W.peel
  peel.visible = false
  ladle.visible = false
  cutter.visible = false
  let pizzaPos = PIZ.clone()
  let pizzaRot = 0

  if (u >= 6 && u < 7) {
    // take a dough ball, press it out, stretch it by hand
    const take = ss(s6, 0.02, 0.14)
    if (s6 < 0.16) pizzaPos = BALL_FROM.clone().lerp(PIZ, take)
    const press = ss(s6, 0.18, 0.4) * (1 - ss(s6, 0.86, 0.95))
    const pump = Math.abs(Math.sin(s6 * 60)) * press
    const reachR = Math.sin(take * Math.PI)
    let p = pose({ spineX: 0.28, headX: 0.45, lShoulderX: -0.8, rShoulderX: -0.8, lElbowX: -0.55, rElbowX: -0.55, lShoulderZ: 0.1, rShoulderZ: -0.1, lHandX: -0.5, rHandX: -0.5, lHandY: -1.5, rHandY: 1.5 })
    p = add(p, { rShoulderZ: -0.5 * reachR, rShoulderY: 0.4 * reachR, spineX: 0.06 * pump, lElbowX: 0.2 * pump, rElbowX: 0.2 * pump })
    const st = ss(s6, 0.42, 0.85) * (1 - ss(s6, 0.88, 0.98))
    p = add(p, { lShoulderZ: 0.3 * st + Math.sin(s6 * 50) * 0.08 * st, rShoulderZ: -0.3 * st - Math.sin(s6 * 50) * 0.08 * st, lShoulderY: -0.2 * st, rShoulderY: 0.2 * st })
    c.pose = p
  } else if (u >= 7 && u < 8) {
    let p = pose({ spineX: 0.24, headX: 0.45, lShoulderX: -0.55, lElbowX: -0.7, lShoulderZ: 0.15, rShoulderX: -0.9, rElbowX: -0.5, rShoulderZ: -0.05, lHandY: -1.2, rHandY: 1.2, lHandX: -0.3, rHandX: -0.3 })
    // sauce: spiral with the ladle
    const sc = ss(s7, 0.04, 0.32)
    if (s7 < 0.34) {
      ladle.visible = s7 > 0.02
      const a = sc * Math.PI * 6
      const r = 0.02 + sc * 0.09
      ladle.position.set(PIZ.x + Math.cos(a) * r, PIZ.y + 0.018, PIZ.z + Math.sin(a) * r)
      ladle.rotation.y = -a
      p = add(p, { rShoulderY: Math.cos(a) * 0.25, rShoulderX: Math.sin(a) * 0.12 })
    }
    // cheese and basil: alternating hands drop pieces
    const drop = (ss(s7, 0.36, 0.62) + ss(s7, 0.66, 0.78)) * (1 - ss(s7, 0.8, 0.86))
    const alt = Math.sin(s7 * 70)
    p = add(p, { lShoulderX: -0.35 * drop + alt * 0.12 * drop, rShoulderX: 0.1 * drop - alt * 0.12 * drop })
    // peel slides under the pizza
    const pk = ss(s7, 0.84, 0.98)
    if (s7 > 0.8) {
      peel.visible = true
      peel.position.set(PIZ.x, B.h + 0.004, lerp(PIZ.z - 0.75, PIZ.z, pk))
      peel.rotation.set(0, 0, 0)
      pizzaPos.y += pk * 0.006
      p = blend(p, pose({ spineX: 0.2, headX: 0.35, lShoulderX: -0.65, rShoulderX: -0.35, lElbowX: -0.5, rElbowX: -0.9, lShoulderZ: 0.05, rShoulderZ: -0.15 }), ss(s7, 0.8, 0.86))
    }
    c.pose = p
  } else if (u >= 8 && u < 9) {
    // carry to the oven, launch, bake, turn, retrieve
    const holdPose = pose({ lShoulderX: -0.7, lElbowX: -0.6, lShoulderZ: 0.02, rShoulderX: -0.2, rElbowX: -1.0, rShoulderZ: -0.12, spineX: 0.05, headX: 0.15 })
    let reach = 0.62
    let y = 0.98
    if (s8 < 0.32) {
      const w = walk(P.chefToOven, s8 / 0.32)
      c = { ...w, pose: add(w.pose, { lShoulderX: -0.7 - w.pose.lShoulderX, lElbowX: -0.6 - w.pose.lElbowX, rShoulderX: -0.2 - w.pose.rShoulderX, rElbowX: -1.0 - w.pose.rElbowX }) }
    } else {
      const h0 = P.chefToOven.at(1).heading
      const heading = angleLerp(h0, Math.atan2(OVEN_IN.x, OVEN_IN.z), ss(s8, 0.32, 0.38))
      c = { x: STANCE.x, z: STANCE.z, heading, pose: holdPose }
      // reach profile: in (launch) -> out -> in (turn) -> out -> in (retrieve) -> out
      const k1 = ss(s8, 0.38, 0.47) * (1 - ss(s8, 0.5, 0.56))
      const k2 = ss(s8, 0.64, 0.68) * (1 - ss(s8, 0.73, 0.77))
      const k3 = ss(s8, 0.86, 0.9) * (1 - ss(s8, 0.93, 0.99))
      const k = Math.max(k1, k2, k3)
      reach = lerp(0.62, 1.42, k)
      y = lerp(0.98, 1.065, Math.min(1, k * 1.6))
      c.pose = add(holdPose, { lShoulderX: -0.35 * k, lElbowX: 0.45 * k, rShoulderX: -0.5 * k, rElbowX: 0.6 * k, spineX: 0.15 * k })
    }
    const fwd = v3(Math.sin(c.heading), 0, Math.cos(c.heading))
    peel.visible = true
    peel.position.set(c.x + fwd.x * reach, y, c.z + fwd.z * reach)
    peel.rotation.set(0, c.heading, 0)
    const inOven = s8 > 0.5 && s8 < 0.92
    if (inOven) {
      pizzaPos = STANCE.clone().addScaledVector(OVEN_IN, 1.42)
      pizzaPos.y = 1.052
      pizzaRot = ss(s8, 0.68, 0.73) * Math.PI * 0.6
    } else {
      pizzaPos = peel.position.clone()
      pizzaPos.y += 0.006
      pizzaRot = s8 >= 0.92 ? Math.PI * 0.6 : 0
    }
  } else if (u >= 9) {
    const holdPose = pose({ lShoulderX: -0.7, lElbowX: -0.6, rShoulderX: -0.2, rElbowX: -1.0, rShoulderZ: -0.12, spineX: 0.05, headX: 0.15 })
    const servePos = serveBoard.position.clone()
    servePos.y += 0.012
    if (s9 < 0.3) {
      const w = walk(P.chefToPass, s9 / 0.3)
      c = { ...w, pose: add(w.pose, { lShoulderX: -0.7 - w.pose.lShoulderX, lElbowX: -0.6 - w.pose.lElbowX, rShoulderX: -0.2 - w.pose.rShoulderX, rElbowX: -1.0 - w.pose.rElbowX }) }
    } else {
      const at = P.chefToPass.at(1)
      c = { ...at, heading: angleLerp(at.heading, 0, ss(s9, 0.3, 0.38)), pose: holdPose }
    }
    const fwd = v3(Math.sin(c.heading), 0, Math.cos(c.heading))
    const slide = ss(s9, 0.38, 0.52)
    const peelOn = s9 < 0.56
    peel.visible = peelOn
    const reach = lerp(0.62, 0.66, slide)
    const peelPos = v3(c.x + fwd.x * reach, lerp(0.98, 1.075, ss(s9, 0.3, 0.4)), c.z + fwd.z * reach)
    peel.position.copy(peelPos)
    peel.rotation.set(0, c.heading, 0)
    pizzaRot = Math.PI * 0.6
    if (s9 < 0.4) {
      pizzaPos = peelPos.clone()
      pizzaPos.y += 0.006
    } else pizzaPos = peelPos.clone().lerp(servePos, slide)
    if (s9 > 0.52) pizzaPos.copy(servePos)
    // slice with the wheel
    const cut = ss(s9, 0.55, 0.82)
    if (s9 > 0.53 && s9 < 0.86) {
      cutter.visible = true
      const i = Math.min(3, Math.floor(cut * 4))
      const k = cut * 4 - i
      const a = (i / 4) * Math.PI + pizzaRot
      const d = lerp(-0.16, 0.16, k)
      cutter.position.set(servePos.x + Math.sin(a) * d, servePos.y, servePos.z + Math.cos(a) * d)
      cutter.rotation.set(0, a, 0)
      c.pose = pose({ spineX: 0.3, headX: 0.4, rShoulderX: -0.95, rElbowX: -0.4, rShoulderY: Math.sin(a) * 0.3, lShoulderX: -0.6, lElbowX: -0.6 })
    } else if (s9 >= 0.86) {
      // ring the bell
      const ring = Math.sin(ss(s9, 0.88, 0.96) * Math.PI)
      c.pose = pose({ rShoulderX: -0.7 + ring * 0.1, rElbowX: -0.6, rShoulderY: -0.3, headX: 0.1 })
      W.bell.scale.setScalar(1 + ring * 0.12)
    }
  }
  if (!(u >= 9)) W.bell.scale.setScalar(1)

  pizza.group.position.copy(pizzaPos)
  pizza.group.rotation.y = pizzaRot
  chef.place(c.x, c.z, c.heading)
  chef.drive(c.pose, frameDt, time, { stiffness: c.walkAmt ? 40 : 18, idle: 0.5 })
  avatars.chef?.sync(c)

  // fire: always alive, roars while the pizza bakes
  const roar = 1 + ss(s8, 0.45, 0.55) * 0.6 * (1 - ss(s8, 0.9, 1))
  W.fireLight.intensity = (5 + Math.sin(time * 13) * 0.8 + Math.sin(time * 31) * 0.5) * roar
  W.mouthLight.intensity = (2.6 + Math.sin(time * 17) * 0.4) * roar
  W.flames.forEach((f, i) => {
    const sd = f.userData.seed
    f.scale.set(0.8 + Math.sin(time * 9 + sd) * 0.15, (0.8 + Math.sin(time * 11 + sd * 2) * 0.25) * roar, 1)
    f.position.y = 1.28 + Math.sin(time * 7 + sd) * 0.03
    f.lookAt(camera.position.x, f.getWorldPosition(tmp).y, camera.position.z)
  })
}
const tmp = new THREE.Vector3()

// ---------------------------------------------------------------------------
// camera rail
const CAM = [
  [0.0, [-2.1, 1.75, 8.4], [-2.0, 2.0, 0.0]],
  [0.3, [-2.0, 1.6, 4.6], [-3.3, 1.35, 0.6]],
  [0.55, [-2.3, 1.62, 2.6], [-3.6, 1.15, -0.2]],
  [0.82, [-3.0, 1.66, 1.6], [-3.3, 1.1, -1.4]],
  [1.0, [-3.5, 1.68, 0.6], [-3.0, 1.05, -2.0]],
  [1.45, [-4.6, 1.75, -0.3], [-2.6, 1.0, -2.3]],
  [2.0, [-4.0, 1.62, -1.05], [-2.1, 0.92, -2.5]],
  [2.5, [-3.75, 1.45, -1.7], [-2.0, 0.8, -2.25]],
  [3.0, [-3.2, 1.32, -3.5], [-2.0, 0.95, -2.4]],
  [3.4, [-2.7, 1.32, -3.85], [-2.0, 1.0, -2.5]],
  [3.9, [-2.28, 1.2, -3.55], [-2.0, 1.04, -2.45]],
  [4.15, [-3.3, 1.5, -4.3], [-1.7, 1.0, -2.6]],
  [4.5, [-3.0, 1.45, -4.05], [-1.5, 1.05, -2.5]],
  [4.75, [-0.95, 1.9, -3.1], [-1.6, 1.0, -2.4]],
  [4.95, [-1.2, 1.6, -1.2], [-1.7, 1.05, -2.6]],
  [5.2, [-2.35, 1.38, -1.55], [0.6, 1.85, -4.6]],
  [5.55, [0.9, 1.75, -2.35], [2.6, 2.4, -4.72]],
  [6.0, [1.7, 1.95, -3.4], [2.1, 1.0, -6.2]],
  [6.3, [2.25, 1.62, -4.85], [2.0, 0.95, -6.15]],
  [6.7, [2.5, 1.42, -5.3], [2.0, 0.93, -6.12]],
  [7.0, [1.55, 1.5, -5.4], [2.0, 0.93, -6.12]],
  [7.4, [2.3, 1.42, -5.55], [2.0, 0.92, -6.12]],
  [7.8, [1.75, 1.38, -5.55], [2.0, 0.92, -6.12]],
  [8.0, [2.4, 1.7, -4.9], [2.7, 1.0, -6.0]],
  [8.3, [2.2, 1.75, -3.6], [3.9, 1.1, -6.0]],
  [8.55, [3.4, 1.7, -3.7], [4.3, 1.1, -6.1]],
  [8.85, [3.75, 1.5, -4.2], [4.5, 1.07, -6.4]],
  [9.0, [3.4, 1.7, -3.9], [3.2, 1.1, -5.6]],
  [9.3, [1.0, 1.6, -3.85], [1.8, 1.1, -5.2]],
  [9.62, [1.65, 1.45, -4.15], [1.65, 1.06, -5.0]],
  [9.85, [1.2, 1.6, -3.9], [1.9, 1.5, -4.9]],
  [10.0, [-0.6, 2.0, -1.2], [1.0, 1.25, -4.6]],
]
const camPos = new THREE.CatmullRomCurve3(CAM.map((k) => v3(...k[1])), false, 'centripetal')
const camLook = new THREE.CatmullRomCurve3(CAM.map((k) => v3(...k[2])), false, 'centripetal')
function camAt(u) {
  let i = 0
  while (i < CAM.length - 2 && u > CAM[i + 1][0]) i++
  const a = CAM[i][0]
  const b = CAM[i + 1][0]
  const local = clamp((u - a) / (b - a), 0, 1)
  const t = (i + local) / (CAM.length - 1)
  return { pos: camPos.getPoint(t), look: camLook.getPoint(t) }
}

// ---------------------------------------------------------------------------
// menu book
function buildMenu() {
  const group = new THREE.Group()
  const W_ = 0.23
  const H_ = 0.32
  const D = 0.004
  const cover = new THREE.MeshStandardMaterial({ map: (awaitTex('cover')), roughness: 0.7 })
  const edge = new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.8 })
  const p0 = new THREE.MeshStandardMaterial({ map: awaitTex('p0'), color: '#bdb5a8', roughness: 0.9 })
  const p1 = new THREE.MeshStandardMaterial({ map: awaitTex('p1'), color: '#bdb5a8', roughness: 0.9 })
  const back = new THREE.MeshStandardMaterial({ color: '#2c1c14', roughness: 0.75 })
  const left = new THREE.Group()
  const right = new THREE.Group()
  const lm = new THREE.Mesh(new THREE.BoxGeometry(W_, H_, D), [edge, edge, edge, edge, p0, cover])
  lm.position.x = -W_ / 2
  left.add(lm)
  const rm = new THREE.Mesh(new THREE.BoxGeometry(W_, H_, D), [edge, edge, edge, edge, p1, back])
  rm.position.x = W_ / 2
  right.add(rm)
  lm.castShadow = rm.castShadow = true
  left.position.z = D
  group.add(left, right)
  // offset so the closed book rests centred on the table
  return {
    group,
    setOpen(o) {
      left.rotation.y = lerp(Math.PI, 0.32, o)
      right.rotation.y = lerp(0, -0.32, o)
      left.position.z = lerp(D, 0.002, o)
      // keep the book centred: closed, both leaves sit on the right
      group.children.forEach((ch) => (ch.position.x = lerp(-W_ / 2, 0, o)))
    },
  }
}
import * as TX from './textures.js'
function awaitTex(k) {
  return k === 'cover' ? TX.menuCover() : k === 'p0' ? TX.menuPage(0) : TX.menuPage(1)
}

// ---------------------------------------------------------------------------
// scroll -> u, captions, loop
const N = SCENES.length
const track = document.getElementById('track')
track.style.height = `${N * 150 + 100}vh`
const rail = document.getElementById('rail')
const cap = document.getElementById('caption')
SCENES.forEach((s, i) => {
  const li = document.createElement('li')
  li.innerHTML = `<button type="button" aria-label="Go to scene ${i + 1}: ${s.title}"><span class="n">${String(i + 1).padStart(2, '0')}</span><span class="t">${s.title}</span></button>`
  li.querySelector('button').addEventListener('click', () => scrollToScene(i))
  rail.appendChild(li)
})
const railItems = [...rail.children]

function scrollMax() {
  return document.documentElement.scrollHeight - innerHeight
}
function scrollToScene(i) {
  window.scrollTo({ top: ((i + 0.02) / N) * scrollMax(), behavior: 'smooth' })
}

let target = 0
let current = 0
function readScroll() {
  target = clamp(scrollY / Math.max(1, scrollMax()), 0, 1) * N
}
addEventListener('scroll', readScroll, { passive: true })
readScroll()
current = target

let lastScene = -1
function setCaption(u) {
  const i = Math.min(N - 1, Math.floor(u))
  const local = u - i
  if (i !== lastScene) {
    lastScene = i
    const s = SCENES[i]
    cap.querySelector('.step').textContent = `${String(i + 1).padStart(2, '0')} / ${N}`
    cap.querySelector('h2').textContent = s.title
    cap.querySelector('p').textContent = s.text
    cap.classList.remove('in')
    void cap.offsetWidth
    cap.classList.add('in')
    railItems.forEach((li, k) => li.classList.toggle('on', k === i))
    railItems.forEach((li, k) => li.classList.toggle('done', k < i))
  }
  cap.style.setProperty('--p', local.toFixed(3))
  document.body.classList.toggle('started', u > 0.04)
}

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const clock = new THREE.Timer()
const lookV = new THREE.Vector3()
function frame() {
  clock.update()
  const dt = Math.min(0.05, clock.getDelta())
  const time = clock.getElapsed()
  frameDt = dt
  // smooth the scroll: the scene eases to where the reader is
  const k = reduce ? 1 : 1 - Math.pow(0.0012, dt)
  current += (target - current) * k
  if (Math.abs(target - current) < 1e-4) current = target
  const u = Math.min(current, N - 1e-4)
  update(u, time)
  const cam = camAt(u)
  camera.position.copy(cam.pos)
  lookV.copy(cam.look)
  camera.lookAt(lookV)
  setCaption(u)
  composer.render()
  requestAnimationFrame(frame)
}

function resize() {
  camera.aspect = innerWidth / innerHeight
  // keep a cinematic horizontal field on tall phone screens
  camera.fov = camera.aspect < 1 ? 58 : 42
  camera.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight, false)
  composer.setSize(innerWidth, innerHeight)
}
addEventListener('resize', resize)
resize()
update(0, 0)
renderer.compile(scene, camera)
document.body.classList.add('ready')
requestAnimationFrame(frame)

// debugging / screenshots: ?u=4.5 jumps straight to a moment
const q = new URLSearchParams(location.search).get('u')
if (q !== null) {
  requestAnimationFrame(() => {
    window.scrollTo(0, (parseFloat(q) / N) * scrollMax())
    readScroll()
    current = target
  })
}
window.__story = { setU: (x) => { window.scrollTo(0, (x / N) * scrollMax()); readScroll(); current = target } }
