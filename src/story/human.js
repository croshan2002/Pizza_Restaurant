// A jointed human figure with clothing, plus a pose system.
// Every pose is a flat object of joint angles, so poses blend with a lerp and the
// whole story can be scrubbed forwards and backwards from the scroll position.
import * as THREE from 'three'

const DEG = Math.PI / 180

export const STAND = {
  hipsY: 0, hipsX: 0, hipsZ: 0, hipsYaw: 0, rootLean: 0,
  spineX: 0, chestX: 0, chestY: 0, neckX: 0, headX: 0, headY: 0, headZ: 0,
  lThighX: 0, lThighZ: 0.02, lShinX: 0.02, lFootX: 0,
  rThighX: 0, rThighZ: -0.02, rShinX: 0.02, rFootX: 0,
  lShoulderX: 0.04, lShoulderZ: 0.1, lShoulderY: 0, lElbowX: -0.18, lHandX: 0, lHandY: 0, lHandZ: 0,
  rShoulderX: 0.04, rShoulderZ: -0.1, rShoulderY: 0, rElbowX: -0.18, rHandX: 0, rHandY: 0, rHandZ: 0,
}

export function pose(over = {}) {
  return { ...STAND, ...over }
}

export function blend(a, b, t) {
  if (t <= 0) return a
  if (t >= 1) return b
  const o = {}
  for (const k in a) o[k] = a[k] + ((b[k] ?? a[k]) - a[k]) * t
  return o
}

export function add(a, d) {
  const o = { ...a }
  for (const k in d) o[k] = (o[k] || 0) + d[k]
  return o
}

// Walk cycle from a phase in radians (left heel strikes at phase = π/2).
// Built from gait-analysis landmarks: heel strike with the toes up, loading knee flex,
// toe-off push, a high knee early in swing, pelvis turn and drop, arms lagging the legs.
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a))
const bump = (x, c, w) => Math.exp(-((wrap(x - c) / w) ** 2))
function legPhase(f) {
  return {
    thigh: -0.44 * Math.sin(f) - 0.06 * bump(f, Math.PI * 1.75, 0.5),
    knee: 0.06 + 0.16 * bump(f, Math.PI / 2 + 0.45, 0.45) + 1.05 * bump(f, Math.PI * 1.5 + 0.8, 0.62),
    foot: -0.24 * bump(f, Math.PI / 2, 0.3) + 0.42 * bump(f, Math.PI * 1.5 - 0.15, 0.32) - 0.1 * bump(f, Math.PI * 2 + 0.2, 0.5),
  }
}
export function walkPose(phase, amount = 1) {
  const L = legPhase(phase)
  const Rr = legPhase(phase + Math.PI)
  const s = Math.sin(phase)
  const armL = Math.sin(phase - 0.3)
  const armR = -armL
  const a = amount
  return pose({
    // lowest at heel strike, highest over the standing foot
    hipsY: (-0.024 * (1 - Math.abs(Math.cos(phase))) + 0.006) * a,
    hipsZ: Math.sin(phase * 2 + 0.4) * 0.025 * a,
    hipsYaw: -0.09 * s * a,
    chestY: 0.11 * s * a,
    spineX: 0.035 * a,
    lThighX: L.thigh * a, rThighX: Rr.thigh * a,
    lShinX: L.knee * a, rShinX: Rr.knee * a,
    lFootX: L.foot * a, rFootX: Rr.foot * a,
    lShoulderX: 0.3 * armL * a + 0.04, rShoulderX: 0.3 * armR * a + 0.04,
    lElbowX: -0.2 - Math.max(0, -armL) * 0.38 * a, rElbowX: -0.2 - Math.max(0, -armR) * 0.38 * a,
    lHandX: -0.08 * a, rHandX: -0.08 * a,
    // the head stays level and steady while the body turns under it
    headY: -0.08 * s * a, headX: 0.04 * Math.sin(phase * 2) * a,
  })
}

export const SIT = pose({
  hipsY: -0.42,
  spineX: -0.04,
  lThighX: -1.5, rThighX: -1.5, lThighZ: 0.08, rThighZ: -0.08,
  lShinX: 1.45, rShinX: 1.45, lFootX: 0.05, rFootX: 0.05,
  lShoulderX: -0.35, rShoulderX: -0.35, lElbowX: -0.9, rElbowX: -0.9,
  lShoulderZ: 0.12, rShoulderZ: -0.12,
})

function mat(color, rough = 0.8, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra })
}

function skinMat(color) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.52,
    sheen: 0.35,
    sheenRoughness: 0.6,
    sheenColor: new THREE.Color('#ffb59a'),
    clearcoat: 0.08,
    clearcoatRoughness: 0.6,
  })
}

function clothMat(color, rough = 0.92) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: rough,
    sheen: 0.6,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color(color).offsetHSL(0, -0.1, 0.15),
  })
}

// A tapered limb: lathe profile hanging down -Y from its joint.
function limb(len, r0, r1, material, segs = 20) {
  const pts = []
  const n = 12
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const bulge = Math.sin(t * Math.PI) * 0.12
    let r = THREE.MathUtils.lerp(r0, r1, t) * (1 + bulge)
    if (i === 0) r *= 0.75
    if (i === n) r *= 0.8
    pts.push(new THREE.Vector2(r, -t * len))
  }
  pts.unshift(new THREE.Vector2(0.001, r0 * 0.4))
  pts.push(new THREE.Vector2(0.001, -len - r1 * 0.4))
  const g = new THREE.LatheGeometry(pts, segs)
  const m = new THREE.Mesh(g, material)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

function sphere(r, material, sx = 1, sy = 1, sz = 1, seg = 24) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), material)
  m.scale.set(sx, sy, sz)
  m.castShadow = true
  m.receiveShadow = true
  return m
}

function joint(parent, x, y, z) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// Torso shell from a lathe, flattened front-to-back.
function torso(height, rBottom, rWaist, rChest, rTop, material) {
  const pts = []
  const n = 16
  for (let i = 0; i <= n; i++) {
    const t = i / n
    let r
    if (t < 0.35) r = THREE.MathUtils.lerp(rBottom, rWaist, t / 0.35)
    else if (t < 0.8) r = THREE.MathUtils.lerp(rWaist, rChest, Math.sin(((t - 0.35) / 0.45) * Math.PI * 0.5))
    else r = THREE.MathUtils.lerp(rChest, rTop, (t - 0.8) / 0.2)
    pts.push(new THREE.Vector2(r, t * height))
  }
  pts.unshift(new THREE.Vector2(0.001, 0))
  pts.push(new THREE.Vector2(0.001, height))
  const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), material)
  m.scale.z = 0.62
  m.castShadow = true
  m.receiveShadow = true
  return m
}

function hand(material, side) {
  const g = new THREE.Group()
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.05, 6, 12), material)
  palm.scale.set(1, 1, 0.48)
  palm.position.y = -0.05
  palm.castShadow = true
  g.add(palm)
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.0085, 0.055 - Math.abs(i - 1.5) * 0.008, 4, 8), material)
    f.position.set((i - 1.5) * 0.017, -0.115, 0.004)
    f.rotation.x = -0.18
    f.castShadow = true
    g.add(f)
  }
  const th = new THREE.Mesh(new THREE.CapsuleGeometry(0.01, 0.04, 4, 8), material)
  th.position.set(side * 0.034, -0.06, 0.018)
  th.rotation.z = side * 0.6
  th.rotation.x = -0.4
  g.add(th)
  return g
}

function shoe(material, soleMat) {
  const g = new THREE.Group()
  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.16, 8, 16), material)
  upper.rotation.x = Math.PI / 2
  upper.scale.set(1, 1, 0.85)
  upper.position.set(0, -0.035, 0.06)
  upper.castShadow = true
  g.add(upper)
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.27), soleMat)
  sole.position.set(0, -0.072, 0.06)
  sole.castShadow = true
  g.add(sole)
  return g
}


// ---- sculpted head and hair ------------------------------------------------------
const HEAD_CY = 0.105
const g2 = (x, y, z, cx, cy, cz, sx, sy, sz) => Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2 + ((z - cz) / sz) ** 2))
// shape for a unit direction on the head sphere: axis scales plus a radial offset in metres
let PHOTO = false
function headShape(x, y, z) {
  // narrower jaw and chin, flatter face, fuller back of the skull
  const lower = Math.max(0, -y)
  const sx = PHOTO ? 0.9 * (1 - 0.2 * lower ** 1.6) : 0.86 * (1 - 0.32 * lower ** 1.4)
  const sy = 1.12
  const sz = z > 0 ? 1.0 - 0.06 * Math.max(0, z - 0.5) : 1.04 - 0.3 * lower * -z
  let d = 0
  if (PHOTO) {
    // a smooth face front, so the photograph isn't distorted, with a soft nose
    d += 0.006 * Math.exp(-((x / 0.09) ** 2)) * g2(0, y, 0, 0, -0.17, 0, 1, 0.12, 1) * Math.max(0, z - 0.75) * 4
    d += 0.004 * g2(x, y, z, 0, -0.78, 0.6, 0.3, 0.14, 0.3)
    return { sx, sy, sz: z > 0 ? 1.02 - 0.1 * Math.max(0, z - 0.6) : sz, d }
  }
  d += 0.006 * (g2(x, y, z, 0.55, -0.08, 0.75, 0.2, 0.15, 0.25) + g2(x, y, z, -0.55, -0.08, 0.75, 0.2, 0.15, 0.25)) // cheekbones
  d += 0.005 * g2(x, y, z, 0, 0.2, 0.95, 0.5, 0.07, 0.2) // brow ridge
  d -= 0.008 * (g2(x, y, z, 0.33, 0.1, 0.93, 0.13, 0.08, 0.2) + g2(x, y, z, -0.33, 0.1, 0.93, 0.13, 0.08, 0.2)) // eye sockets
  // nose: bridge rising to a rounded tip, with nostril wings
  const noseProfile = 0.011 * g2(0, y, 0, 0, 0.02, 0, 1, 0.14, 1) + 0.024 * g2(0, y, 0, 0, -0.2, 0, 1, 0.09, 1)
  d += noseProfile * Math.exp(-((x / (0.07 + 0.05 * Math.max(0, -y))) ** 2)) * Math.max(0, z - 0.75) * 4
  d += 0.006 * (g2(x, y, z, 0.11, -0.24, 0.95, 0.06, 0.05, 0.2) + g2(x, y, z, -0.11, -0.24, 0.95, 0.06, 0.05, 0.2))
  d += 0.005 * g2(x, y, z, 0, -0.43, 0.95, 0.2, 0.06, 0.2) // lips
  d -= 0.002 * g2(x, y, z, 0, -0.48, 0.95, 0.22, 0.012, 0.2) // mouth line
  d += 0.006 * g2(x, y, z, 0, -0.78, 0.6, 0.22, 0.12, 0.3) // chin
  return { sx, sy, sz, d }
}
function shapeVertex(v, extra = 0) {
  const n = v.clone().normalize()
  const { sx, sy, sz, d } = headShape(n.x, n.y, n.z)
  v.set(n.x * 0.1 * sx, n.y * 0.1 * sy, n.z * 0.1 * sz).addScaledVector(n, d + extra)
  return n
}
function sculptHead(o) {
  const g = new THREE.SphereGeometry(1, 96, 72)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  const base = new THREE.Color(o.skin)
  const blush = base.clone().lerp(new THREE.Color('#c25a4a'), 0.22)
  const stubble = base.clone().multiplyScalar(0.55).lerp(new THREE.Color(o.hair || '#222'), 0.35)
  const shade = base.clone().multiplyScalar(0.82)
  const cols = []
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = shapeVertex(v)
    p.setXYZ(i, v.x, v.y, v.z)
    const c = base.clone()
    c.lerp(blush, 0.7 * (g2(n.x, n.y, n.z, 0.5, -0.15, 0.8, 0.22, 0.15, 0.3) + g2(n.x, n.y, n.z, -0.5, -0.15, 0.8, 0.22, 0.15, 0.3)))
    c.lerp(blush, 0.4 * g2(n.x, n.y, n.z, 0, -0.2, 0.95, 0.08, 0.06, 0.2)) // nose tip
    c.lerp(shade, 0.5 * (g2(n.x, n.y, n.z, 0.33, 0.12, 0.93, 0.12, 0.07, 0.2) + g2(n.x, n.y, n.z, -0.33, 0.12, 0.93, 0.12, 0.07, 0.2))) // under the brow
    if (o.beard) c.lerp(stubble, 0.75 * THREE.MathUtils.smoothstep(-n.y, 0.38, 0.55) * THREE.MathUtils.smoothstep(n.z, -0.3, 0.2) * (1 - g2(n.x, n.y, n.z, 0, -0.45, 1, 0.16, 0.05, 0.3)))
    cols.push(c.r, c.g, c.b)
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3))
  g.computeVertexNormals()
  return g
}
// Hair follows the skull: a hairline across the forehead, over the ears, down to the nape.
function sculptHair(style) {
  const g = new THREE.SphereGeometry(1, 96, 72)
  const p = g.attributes.position
  const v = new THREE.Vector3()
  const keep = []
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = v.clone().normalize()
    const back = THREE.MathUtils.smoothstep(-n.z, -0.85, 0.75)
    // forehead hairline with a slight widow's peak, temples, then down to the nape
    const line = THREE.MathUtils.lerp(0.52 - 0.05 * Math.exp(-((n.x / 0.15) ** 2)), -0.62, back)
    const ear = Math.abs(n.x) > 0.72 && n.y < 0.22 && n.z > -0.45
    const above = ear ? -1 : n.y - line
    keep.push(above > -0.08)
    let lift = 0.005 + 0.004 * Math.max(0, n.y)
    // side part on the left, volume swept up and over to the right
    const part = Math.exp(-(((n.x - 0.32) / 0.05) ** 2)) * THREE.MathUtils.smoothstep(n.z, -0.2, 0.4)
    lift -= 0.004 * part
    if (style === 'swoop') lift += 0.018 * THREE.MathUtils.smoothstep(n.y, 0.4, 0.9) * (0.5 + 0.5 * Math.max(0, n.z)) * (n.x < 0.32 ? 1 : 0.55) + 0.01 * g2(n.x, n.y, n.z, -0.05, 0.6, 0.75, 0.3, 0.18, 0.3)
    if (style === 'bun') lift -= 0.002
    // at the hairline the hair surface dips smoothly under the skin instead of ending in a ragged edge
    const t = THREE.MathUtils.smoothstep(above, -0.04, 0.05)
    shapeVertex(v, THREE.MathUtils.lerp(-0.004, lift * THREE.MathUtils.smoothstep(above, 0, 0.12) + 0.002, t))
    p.setXYZ(i, v.x, v.y, v.z)
  }
  const idx = g.index.array
  const out = []
  for (let i = 0; i < idx.length; i += 3) if (keep[idx[i]] && keep[idx[i + 1]] && keep[idx[i + 2]]) out.push(idx[i], idx[i + 1], idx[i + 2])
  g.setIndex(out)
  g.computeVertexNormals()
  return g
}
let _hairTex
function hairTexture() {
  if (_hairTex) return _hairTex
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 512
  const g = c.getContext('2d')
  g.fillStyle = '#d4d4d4'
  g.fillRect(0, 0, 256, 512)
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 256
    g.strokeStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.09)'
    g.lineWidth = Math.random() * 1.6 + 0.4
    g.beginPath()
    g.moveTo(x, 0)
    g.bezierCurveTo(x + Math.random() * 10 - 5, 170, x + Math.random() * 14 - 7, 340, x + Math.random() * 10 - 5, 512)
    g.stroke()
  }
  _hairTex = new THREE.CanvasTexture(c)
  _hairTex.colorSpace = THREE.SRGBColorSpace
  _hairTex.wrapS = _hairTex.wrapT = THREE.RepeatWrapping
  _hairTex.repeat.set(6, 1)
  return _hairTex
}

// ---- continuous skinned body --------------------------------------------------
// Tubes of elliptical rings (torso, arms, legs) built in the rest pose, each ring weighted
// between neighbouring joints so the surface bends smoothly the way flesh and cloth do.
const smooth01 = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b)
let _fabric
// woven cloth relief plus a few soft folds, as a tangent-space normal map
function fabricNormal() {
  if (_fabric) return _fabric
  const N = 256
  const hgt = new Float32Array(N * N)
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const weave = Math.sin(x * 1.6) * Math.sin(y * 1.6) * 0.5 + 0.5
      const fold = Math.sin(y * 0.05 + Math.sin(x * 0.02) * 2) * 2 + Math.sin(x * 0.07 + y * 0.03) * 1.2
      hgt[y * N + x] = weave * 0.6 + fold
    }
  const c = document.createElement('canvas')
  c.width = c.height = N
  const g = c.getContext('2d')
  const img = g.createImageData(N, N)
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const hx = hgt[y * N + ((x + 1) % N)] - hgt[y * N + ((x - 1 + N) % N)]
      const hy = hgt[((y + 1) % N) * N + x] - hgt[((y - 1 + N) % N) * N + x]
      const v = new THREE.Vector3(-hx, -hy, 2).normalize()
      const i = (y * N + x) * 4
      img.data[i] = (v.x * 0.5 + 0.5) * 255
      img.data[i + 1] = (v.y * 0.5 + 0.5) * 255
      img.data[i + 2] = (v.z * 0.5 + 0.5) * 255
      img.data[i + 3] = 255
    }
  g.putImageData(img, 0, 0)
  _fabric = new THREE.CanvasTexture(c)
  _fabric.wrapS = _fabric.wrapT = THREE.RepeatWrapping
  return _fabric
}
function skinnedBody(h, o, colors) {
  const bones = [h.hips, h.spine, h.chest, h.neck, h.head, h.arm.l.sh, h.arm.l.el, h.arm.l.wr, h.arm.r.sh, h.arm.r.el, h.arm.r.wr, h.leg.l.th, h.leg.l.kn, h.leg.r.th, h.leg.r.kn]
  const B = { hips: 0, spine: 1, chest: 2, neck: 3, head: 4, lsh: 5, lel: 6, lwr: 7, rsh: 8, rel: 9, rwr: 10, lth: 11, lkn: 12, rth: 13, rkn: 14 }
  const col = (c) => new THREE.Color(c)
  const C = { skin: col(colors.skin), top: col(colors.top), pants: col(colors.pants) }
  const pos = []
  const nor = []
  const uvs = []
  const clr = []
  const si = []
  const sw = []
  const idx = []
  const SEG = 28
  // rings: { y, x, z, rx, rz, w: [[bone, weight], [bone, weight]], c: Color }
  function tube(rings) {
    const base = pos.length / 3
    rings.forEach((r) => {
      for (let i = 0; i < SEG; i++) {
        const a = (i / SEG) * Math.PI * 2
        const cx = Math.sin(a)
        const cz = Math.cos(a)
        pos.push(r.x + cx * r.rx, r.y, r.z + cz * r.rz)
        nor.push(cx, 0, cz)
        uvs.push((i / SEG) * 6, r.y * 9)
        clr.push(r.c.r, r.c.g, r.c.b)
        si.push(r.w[0][0], r.w[1][0], 0, 0)
        sw.push(r.w[0][1], r.w[1][1], 0, 0)
      }
    })
    for (let k = 0; k < rings.length - 1; k++)
      for (let i = 0; i < SEG; i++) {
        const a = base + k * SEG + i
        const b = base + k * SEG + ((i + 1) % SEG)
        const c = a + SEG
        const d = b + SEG
        idx.push(a, c, b, b, c, d)
      }
    // caps
    for (const [k, dir] of [[0, -1], [rings.length - 1, 1]]) {
      const r = rings[k]
      const ci = pos.length / 3
      pos.push(r.x, r.y + dir * 0.004, r.z)
      nor.push(0, dir, 0)
      uvs.push(0, r.y * 9)
      clr.push(r.c.r, r.c.g, r.c.b)
      si.push(r.w[0][0], r.w[1][0], 0, 0)
      sw.push(r.w[0][1], r.w[1][1], 0, 0)
      for (let i = 0; i < SEG; i++) {
        const a = base + k * SEG + i
        const b = base + k * SEG + ((i + 1) % SEG)
        if (dir < 0) idx.push(ci, a, b)
        else idx.push(ci, b, a)
      }
    }
  }
  const mix = (b0, b1, t) => [[b0, 1 - t], [b1, t]]

  // torso: pelvis, waist, ribcage, shoulders, neck
  const T = [
    [0.8, 0.07, 0.06, 0], [0.84, 0.13, 0.096, 0], [0.9, 0.158, 0.11, -0.005], [0.97, 0.156, 0.106, -0.004], [1.05, 0.139, 0.095, 0],
    [1.15, 0.143, 0.098, 0.004], [1.25, 0.16, 0.106, 0.008], [1.34, 0.172, 0.108, 0.006], [1.4, 0.178, 0.1, 0], [1.44, 0.17, 0.09, -0.004], [1.47, 0.122, 0.076, -0.006],
    [1.495, 0.07, 0.062, 0], [1.52, 0.058, 0.058, 0.004], [1.58, 0.054, 0.056, 0.008], [1.61, 0.046, 0.048, 0.012],
  ]
  tube(
    T.map(([y, rx, rz, z]) => {
      let w
      if (y < 0.97) w = mix(B.hips, B.spine, 0)
      else if (y < 1.05) w = mix(B.hips, B.spine, smooth01(y, 0.97, 1.05))
      else if (y < 1.2) w = mix(B.spine, B.chest, 0)
      else if (y < 1.3) w = mix(B.spine, B.chest, smooth01(y, 1.2, 1.3))
      else if (y < 1.47) w = mix(B.chest, B.neck, 0)
      else if (y < 1.53) w = mix(B.chest, B.neck, smooth01(y, 1.47, 1.53))
      else w = mix(B.neck, B.head, smooth01(y, 1.56, 1.62))
      const c = y < 0.985 ? C.pants : y < 1.462 ? C.top : C.skin
      return { y, x: 0, z, rx, rz, w, c }
    }),
  )
  // arms
  const sleeveCut = o.sleeves === 'short' ? 1.27 : 0.885
  for (const [side, sx] of [['l', 1], ['r', -1]]) {
    const sh = B[side + 'sh']
    const el = B[side + 'el']
    const wr = B[side + 'wr']
    const A = [
      [1.465, 0.03, 0.16], [1.445, 0.052, 0.176], [1.41, 0.058, 0.185], [1.36, 0.054, 0.186], [1.26, 0.047, 0.186], [1.17, 0.042, 0.186],
      [1.13, 0.04, 0.186], [1.08, 0.042, 0.186], [0.99, 0.037, 0.186], [0.91, 0.03, 0.186], [0.865, 0.027, 0.186],
    ]
    tube(
      A.map(([y, r, x]) => {
        let w
        if (y > 1.4) w = mix(B.chest, sh, smooth01(1.5 - y, 0, 0.1) * 0.6 + 0.4)
        else if (y > 1.17) w = mix(sh, el, 0)
        else if (y > 1.09) w = mix(sh, el, smooth01(1.17 - y, 0, 0.08))
        else if (y > 0.89) w = mix(el, wr, 0)
        else w = mix(el, wr, smooth01(0.89 - y, 0, 0.03))
        const sleeve = y > sleeveCut
        const rr = sleeve ? r * 1.06 : r
        return { y, x: sx * x, z: -0.005, rx: rr, rz: rr * 0.92, w, c: sleeve ? C.top : C.skin }
      }),
    )
  }
  // legs
  for (const [side, sx] of [['l', 1], ['r', -1]]) {
    const th = B[side + 'th']
    const kn = B[side + 'kn']
    const Lg = [
      [1.0, 0.06, 0], [0.955, 0.09, 0], [0.88, 0.088, 0.004], [0.75, 0.078, 0.006], [0.62, 0.064, 0.004], [0.53, 0.057, 0.004], [0.46, 0.057, -0.004],
      [0.36, 0.059, -0.012], [0.25, 0.048, -0.006], [0.15, 0.04, 0], [0.09, 0.038, 0],
    ]
    tube(
      Lg.map(([y, r, z]) => {
        let w
        if (y > 0.9) w = mix(B.hips, th, smooth01(1.0 - y, 0, 0.1) * 0.7 + 0.3)
        else if (y > 0.55) w = mix(th, kn, 0)
        else if (y > 0.47) w = mix(th, kn, smooth01(0.55 - y, 0, 0.08))
        else w = mix(kn, th, 0)
        return { y, x: sx * 0.09, z, rx: r, rz: r * 0.96, w, c: C.pants }
      }),
    )
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3))
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4))
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4))
  g.setIndex(idx)
  g.computeVertexNormals()
  const m = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 0.8,
    sheen: 0.18,
    sheenRoughness: 0.8,
    sheenColor: new THREE.Color('#ffffff'),
    normalMap: fabricNormal(),
    normalScale: new THREE.Vector2(0.35, 0.35),
  })
  const mesh = new THREE.SkinnedMesh(g, m)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  mesh.bind(new THREE.Skeleton(bones), new THREE.Matrix4())
  return mesh
}

/**
 * opts: skin, hair, hairStyle ('short' | 'bun' | 'none'), top, topLong, pants, shoes, sole,
 *       apron (colour) , chefHat, sleeves ('long'|'short'), beard
 */
export class Human {
  constructor(opts) {
    this.opts = opts
    const skin = skinMat(opts.skin)
    const top = clothMat(opts.top, 0.9)
    const pants = clothMat(opts.pants, 0.85)
    const shoes = mat(opts.shoes, 0.55)
    const sole = mat(opts.sole || '#e9e5dc', 0.7)
    const hairM = new THREE.MeshPhysicalMaterial({ color: opts.hair, roughness: 0.55, sheen: 1, sheenColor: new THREE.Color('#5a4a40'), sheenRoughness: 0.35 })
    this.skinMaterial = skin

    const root = (this.root = new THREE.Group())
    const hips = (this.hips = joint(root, 0, 0.97, 0))

    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.157, 0.008, 8, 40), mat(opts.belt || '#2a1a12', 0.5))
    belt.rotation.x = Math.PI / 2
    belt.scale.y = 0.69
    belt.position.y = 0.018
    hips.add(belt)

    const spine = (this.spine = joint(hips, 0, 0.04, 0))
    if (opts.apron) {
      const ap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.24, 0.72, 24, 1, true, -Math.PI * 0.42, Math.PI * 0.84), clothMat(opts.apron, 0.95))
      ap.material.side = THREE.DoubleSide
      ap.scale.z = 0.7
      ap.position.set(0, -0.25, 0.0)
      ap.castShadow = true
      spine.add(ap)
      this.apron = ap
    }
    const chest = (this.chest = joint(spine, 0, 0.26, 0))
    if (opts.chefJacket) {
      // double-breasted buttons
      const bm = mat('#d8d4cc', 0.4)
      for (let i = 0; i < 3; i++)
        for (const sx of [-1, 1]) {
          const b = sphere(0.009, bm, 1, 1, 0.5, 8)
          b.position.set(sx * 0.055, -0.04 - i * 0.075, 0.105)
          chest.add(b)
        }
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.04, 20), top)
      collar.position.y = 0.205
      chest.add(collar)
    }
    if (opts.collar) {
      // shirt collar: a band around the neck that opens at the front, with two soft points
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.066, 0.035, 32, 1, true, Math.PI * 0.18, Math.PI * 1.64), top)
      band.material = top.clone()
      band.material.side = THREE.DoubleSide
      band.position.set(0, 0.205, -0.006)
      band.rotation.x = -0.12
      band.castShadow = true
      chest.add(band)
      for (const sx of [-1, 1]) {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.006, 0.045), top)
        flap.position.set(sx * 0.045, 0.175, 0.07)
        flap.rotation.set(-0.9, sx * 0.5, sx * 0.35)
        flap.castShadow = true
        chest.add(flap)
      }
    }
    const neck = (this.neck = joint(chest, 0, 0.2, 0.0))

    const head = (this.head = joint(neck, 0, 0.1, 0.01))
    head.scale.setScalar(opts.headScale ?? 1.14)
    this.buildHead(head, skin, hairM, opts)

    // arms
    const armLen = [0.29, 0.26]
    const sleeveLong = opts.sleeves !== 'short'
    this.arm = {}
    for (const [side, sx] of [['l', 1], ['r', -1]]) {
      const sh = joint(chest, sx * 0.185, 0.15, -0.005)
      const el = joint(sh, 0, -armLen[0], 0)
      const wr = joint(el, 0, -armLen[1] - 0.02, 0)
      const hd = hand(skin, sx)
      hd.rotation.y = -sx * Math.PI / 2 // palms face the body
      wr.add(hd)
      this.arm[side] = { sh, el, wr }
    }

    // legs
    this.leg = {}
    for (const [side, sx] of [['l', 1], ['r', -1]]) {
      const th = joint(hips, sx * 0.09, -0.03, 0)
      const kn = joint(th, 0, -0.43, 0)
      const ft = joint(kn, 0, -0.43, 0)
      ft.add(shoe(shoes, sole))
      this.leg[side] = { th, kn, ft }
    }

    // one continuous skinned body over the joints: no seams at shoulders, elbows, hips, knees
    root.updateMatrixWorld(true)
    this.body = skinnedBody(this, opts, { skin: opts.skin, top: opts.top, pants: opts.pants })
    root.add(this.body)
    this.seed = Math.random() * 10

    this.current = { ...STAND }
    this.apply(STAND)
  }

  buildHead(head, skin, hairM, o) {
    // one sculpted head: jaw, chin, cheekbones, brow ridge, eye sockets, nose and lips
    const headMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true, roughness: 0.55, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffb59a'), clearcoat: 0.06, clearcoatRoughness: 0.5,
    })
    const skull = new THREE.Mesh(sculptHead(o), headMat)
    skull.position.y = HEAD_CY
    skull.castShadow = true
    skull.receiveShadow = true
    head.add(skull)
    this.skull = skull
    const jaw = new THREE.Object3D()
    jaw.userData.y0 = 0
    head.add(jaw)
    for (const sx of [-1, 1]) {
      const ear = sphere(0.021, skin, 0.42, 1.15, 0.78, 16)
      ear.position.set(sx * 0.084, 0.108, -0.004)
      ear.rotation.y = sx * 0.35
      head.add(ear)
      const lobe = sphere(0.008, skin, 0.6, 1, 0.8, 8)
      lobe.position.set(sx * 0.085, 0.088, 0.0)
      head.add(lobe)
      // eye socket shading + eye
      // the eyeball is a group so it can rotate to look at things and close to blink
      const eye = new THREE.Group()
      eye.position.set(sx * 0.031, 0.117, 0.075)
      head.add(eye)
      const white = sphere(0.016, new THREE.MeshPhysicalMaterial({ color: '#efe9e2', roughness: 0.15, clearcoat: 1 }), 1, 0.82, 0.6, 16)
      eye.add(white)
      const iris = sphere(0.0095, new THREE.MeshPhysicalMaterial({ color: o.eyes || '#3a2414', roughness: 0.1, clearcoat: 1 }), 1, 1, 0.4, 16)
      iris.position.set(0, 0, 0.011)
      eye.add(iris)
      const pupil = sphere(0.0048, new THREE.MeshBasicMaterial({ color: '#0b0705' }), 1, 1, 0.4, 10)
      pupil.position.set(0, 0, 0.0145)
      eye.add(pupil)
      const glint = sphere(0.0022, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 1, 1, 0.5, 8)
      glint.position.set(0.003, 0.0035, 0.0165)
      eye.add(glint)
      ;(this.eyes = this.eyes || []).push(eye)
      const lid = sphere(0.0172, skin, 1.08, 0.42, 0.68, 16)
      lid.position.set(sx * 0.031, 0.1275, 0.0745)
      head.add(lid)
      lid.userData.y0 = lid.position.y
      ;(this.lids = this.lids || []).push(lid)
      const lash = new THREE.Mesh(new THREE.CapsuleGeometry(0.0012, 0.022, 3, 6), new THREE.MeshBasicMaterial({ color: '#120b08' }))
      lash.rotation.z = Math.PI / 2
      lash.position.set(sx * 0.031, 0.1235, 0.0905)
      head.add(lash)
      ;(this.lashes = this.lashes || []).push(lash)
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.026, 4, 8), hairM)
      brow.scale.set(0.8, 1, 0.6)
      brow.rotation.z = Math.PI / 2 + sx * 0.1
      brow.position.set(sx * 0.033, 0.14, 0.088)
      ;(this.brows = this.brows || []).push(brow)
      head.add(brow)
    }
    const lips = sphere(0.016, new THREE.MeshPhysicalMaterial({ color: new THREE.Color(o.skin).multiplyScalar(0.68).lerp(new THREE.Color('#8a3a34'), 0.25), roughness: 0.38, clearcoat: 0.3 }), 1.6, 0.42, 0.6, 16)
    lips.position.set(0, 0.058, 0.087)
    head.add(lips)
    // dark mouth interior that shows when the lips part
    const mouth = sphere(0.013, new THREE.MeshBasicMaterial({ color: '#2a0f0c' }), 1.5, 0.05, 0.4, 12)
    mouth.position.set(0, 0.057, 0.0905)
    head.add(mouth)
    const teeth = sphere(0.011, new THREE.MeshBasicMaterial({ color: '#f2ece2' }), 1.4, 0.05, 0.4, 10)
    teeth.position.set(0, 0.0605, 0.092)
    head.add(teeth)
    this.lips = lips
    this.mouth = mouth
    this.teeth = teeth
    this.jaw = jaw

    if (o.hairStyle !== 'none') {
      hairM.map = hairTexture()
      hairM.roughness = 0.5
      const cap = (this.hairMesh = new THREE.Mesh(sculptHair(o.hairStyle), hairM))
      cap.position.y = HEAD_CY
      cap.castShadow = true
      head.add(cap)
      if (o.hairStyle === 'bun') {
        const bun = sphere(0.045, hairM)
        bun.position.set(0, 0.17, -0.1)
        head.add(bun)
      }
    }
    if (o.cap) {
      const cm = clothMat(o.cap, 0.8)
      const crown = new THREE.Mesh(new THREE.SphereGeometry(0.108, 32, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), cm)
      crown.scale.set(1, 0.75, 1.05)
      crown.position.set(0, 0.15, -0.005)
      crown.castShadow = true
      head.add(crown)
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.008, 24, 1, false, -Math.PI / 2, Math.PI), cm)
      brim.scale.set(1, 1, 0.9)
      brim.position.set(0, 0.155, 0.085)
      brim.rotation.x = 0.12
      head.add(brim)
      const badge = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), new THREE.MeshBasicMaterial({ color: '#ffffff' }))
      badge.position.set(0, 0.2, 0.103)
      badge.rotation.x = -0.4
      head.add(badge)
    }
    if (o.chefHat) {
      // kept in its own group so it can ride on a Mixamo character's head too
      const hat = (this.hat = new THREE.Group())
      head.add(hat)
      const hm = clothMat('#f6f4ef', 0.95)
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.09, 32), hm)
      band.position.y = 0.2
      band.castShadow = true
      hat.add(band)
      const puff = sphere(0.125, hm, 1, 0.75, 1)
      puff.position.y = 0.3
      hat.add(puff)
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2
        const p = sphere(0.06, hm)
        p.position.set(Math.cos(a) * 0.08, 0.31, Math.sin(a) * 0.08)
        hat.add(p)
      }
    }
  }

  apply(p) {
    this.current = p
    this.hips.position.y = 0.97 + p.hipsY
    this.hips.rotation.set(p.hipsX, p.hipsYaw || 0, p.hipsZ)
    this.spine.rotation.set(p.spineX + p.rootLean, p.chestY * 0.4 - (p.hipsYaw || 0), 0)
    this.chest.rotation.set(p.chestX, p.chestY * 0.6, 0)
    this.neck.rotation.set(p.neckX, p.headY * 0.4, 0)
    this.head.rotation.set(p.headX, p.headY * 0.6, p.headZ)
    for (const s of ['l', 'r']) {
      const L = this.leg[s]
      L.th.rotation.set(p[s + 'ThighX'] - p.hipsX, -(p.hipsYaw || 0) * 0.6, p[s + 'ThighZ'] - p.hipsZ)
      L.kn.rotation.set(p[s + 'ShinX'], 0, 0)
      L.ft.rotation.set(p[s + 'FootX'], 0, 0)
      const A = this.arm[s]
      // arms are counter-rotated against the trunk so shoulder angles stay in world-ish space
      A.sh.rotation.set(p[s + 'ShoulderX'] - (p.spineX + p.chestX + p.rootLean), p[s + 'ShoulderY'], p[s + 'ShoulderZ'], 'YXZ')
      A.el.rotation.set(p[s + 'ElbowX'], 0, 0)
      A.wr.rotation.set(p[s + 'HandX'], p[s + 'HandY'], p[s + 'HandZ'])
    }
  }

  // Faces: blinking, eyes that follow a target, talking and smiling.
  // f = { look: Vector3 (world) | null, talk: 0..1, smile: 0..1, brow: 0..1 }
  // Map a front-facing portrait onto the sculpted head. L gives the photo's landmarks in pixels:
  // { size, eyeL: [x, y], eyeR: [x, y], mouthY }. The photo's own eyes, brows and lips replace the
  // modelled ones; lids still close for blinks and the mouth still opens when talking.
  setFace(img, L) {
    const W = 256
    const k = W / L.size
    const ex = ((L.eyeL[0] + L.eyeR[0]) / 2) * k
    const ey = ((L.eyeL[1] + L.eyeR[1]) / 2) * k
    const sep = Math.abs(L.eyeR[0] - L.eyeL[0]) * k
    const em = (L.mouthY * k) - ey
    // real proportions: ~65 mm between pupils, ~62 mm from eyes to mouth on this head
    const sx = 0.074 / sep // metres per pixel, across
    const sy = 0.064 / em // metres per pixel, down
    // texture: the photo with a soft oval mask so it melts into the head's skin
    const c = document.createElement('canvas')
    c.width = c.height = W
    const g = c.getContext('2d')
    g.drawImage(img, 0, 0, W, W)
    g.globalCompositeOperation = 'destination-in'
    const cy = ey + em * 0.45
    const rx = sep * 1.22
    const ry = em * 1.75
    g.save()
    g.translate(ex, cy)
    g.scale(1, ry / rx)
    const grd = g.createRadialGradient(0, 0, rx * 0.5, 0, 0, rx)
    grd.addColorStop(0, 'rgba(0,0,0,1)')
    grd.addColorStop(1, 'rgba(0,0,0,0)')
    g.fillStyle = grd
    g.beginPath()
    g.arc(0, 0, rx, 0, Math.PI * 2)
    g.fill()
    g.restore()
    const tex = new THREE.CanvasTexture(c)
    tex.colorSpace = THREE.SRGBColorSpace
    tex.anisotropy = 4
    // a smoother face shape suits a photograph; rebuild the head and hair in that mode
    PHOTO = true
    this.skull.geometry.dispose()
    this.skull.geometry = sculptHead(this.opts)
    if (this.hairMesh) {
      this.hairMesh.geometry.dispose()
      this.hairMesh.geometry = sculptHair(this.opts.hairStyle)
    }
    PHOTO = false
    // geometry: the front of the head only, with a straight-on (planar) projection
    const src = this.skull.geometry
    const pos = src.attributes.position
    const uv = new Float32Array(pos.count * 2)
    const front = []
    const rgba = new Float32Array(pos.count * 4)
    const nrm = new THREE.Vector3()
    for (let i = 0; i < pos.count; i++) {
      nrm.fromBufferAttribute(pos, i).normalize()
      // fade the photo out where the head turns away, so profiles show plain skin
      rgba.set([1, 1, 1, THREE.MathUtils.smoothstep(nrm.z, 0.45, 0.8)], i * 4)
      const x = pos.getX(i)
      const y = pos.getY(i) + HEAD_CY
      const px = ex + x / sx
      const py = ey - (y - 0.117) / sy
      uv[i * 2] = px / W
      uv[i * 2 + 1] = 1 - py / W
      front.push(pos.getZ(i) > 0.03)
    }
    const geo = src.clone()
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
    geo.setAttribute('color', new THREE.BufferAttribute(rgba, 4))
    const idx = src.index.array
    const keep = []
    for (let i = 0; i < idx.length; i += 3) if (front[idx[i]] && front[idx[i + 1]] && front[idx[i + 2]]) keep.push(idx[i], idx[i + 1], idx[i + 2])
    geo.setIndex(keep)
    const m = new THREE.MeshStandardMaterial({ map: tex, color: '#d9d2cc', vertexColors: true, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    const mesh = new THREE.Mesh(geo, m)
    mesh.position.copy(this.skull.position)
    mesh.scale.setScalar(1.002)
    mesh.renderOrder = 1
    this.skull.parent.add(mesh)
    this.photoFace = mesh
    // the photo brings its own eyes, brows and lips
    for (const o of [...this.eyes, ...this.brows, ...this.lashes, this.lips, this.teeth]) o.visible = false
    for (const l of this.lids) {
      l.visible = false
      l.position.x = Math.sign(l.position.x) * 0.037
    }
    this.mouth.position.y = 0.117 - 0.064 + 0.001
  }

  face(time, f = {}) {
    if (!this.eyes) return
    const t = time + this.seed
    // blinks every 2.5–5 s, quick close and slower open, sometimes a double blink
    const period = 3.4 + Math.sin(this.seed * 7) * 1.1
    const tb = t % period
    const blink = tb < 0.07 ? tb / 0.07 : tb < 0.2 ? 1 - (tb - 0.07) / 0.13 : 0
    const dbl = Math.floor(t / period) % 3 === 0 && tb > 0.3 && tb < 0.5 ? Math.sin(((tb - 0.3) / 0.2) * Math.PI) : 0
    const closed = Math.max(blink, dbl)
    let yaw = 0
    let pitch = 0
    if (f.look) {
      this.root.updateMatrixWorld(true)
      const local = this.head.worldToLocal(f.look.clone()).sub(new THREE.Vector3(0, 0.117, 0.075))
      yaw = THREE.MathUtils.clamp(Math.atan2(local.x, local.z), -0.55, 0.55)
      pitch = THREE.MathUtils.clamp(-Math.atan2(local.y, Math.hypot(local.x, local.z)), -0.4, 0.45)
    }
    // tiny saccades: real eyes never hold perfectly still
    const sac = Math.floor(t * 1.7)
    yaw += Math.sin(sac * 12.9898) * 0.04
    pitch += Math.sin(sac * 78.233) * 0.025
    for (const e of this.eyes) {
      e.rotation.set(pitch, yaw, 0)
      e.scale.y = 1 - closed * 0.92
    }
    if (this.photoFace) {
      // a lid of skin slides down over the photographed eye for each blink
      for (const l of this.lids) {
        l.visible = closed > 0.04
        l.scale.y = 0.42 + closed * 0.55
        l.position.y = l.userData.y0 - closed * 0.0095
      }
    }
    const talk = f.talk || 0
    const smile = f.smile || 0
    // syllable rhythm: two overlapping frequencies so speech doesn't look mechanical
    const open = talk * Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3 + 1) * 0.5)
    this.lips.scale.set(1.6 + smile * 0.45 - open * 0.25, 0.42 + open * 0.55, 0.6)
    this.lips.position.y = 0.058 - open * 0.005 + smile * 0.002
    this.mouth.scale.set(1.5 + smile * 0.3, 0.05 + open * 0.75 + smile * 0.12, 0.4)
    // on a photographed face the lips are in the photo; only show the opening while speaking
    if (this.photoFace) {
      this.mouth.visible = open > 0.06
      this.mouth.scale.set(1.3, open * 0.6, 0.4)
    }
    this.teeth.scale.set(1.4 + smile * 0.3, 0.05 + smile * 0.25, 0.4)
    this.jaw.position.y = this.jaw.userData.y0 - open * 0.006
    const browUp = (f.brow || 0) * 0.006 + smile * 0.002 + talk * Math.max(0, Math.sin(t * 2.3)) * 0.003
    this.brows.forEach((b) => (b.position.y = 0.14 + browUp))
  }

  // Damped pose: every joint eases toward its target with critically damped smoothing,
  // plus breathing and small idle shifts so nobody is ever frozen.
  drive(target, dt, time, opts = {}) {
    if (!this.sm || opts.snap) this.sm = { ...target }
    const k = 1 - Math.exp(-(opts.stiffness ?? 16) * Math.min(dt, 0.05))
    const out = {}
    for (const key in target) {
      this.sm[key] += (target[key] - this.sm[key]) * k
      out[key] = this.sm[key]
    }
    const t = time + this.seed
    const breath = Math.sin(t * 1.55)
    out.chestX += breath * 0.012
    out.lShoulderZ += breath * 0.01
    out.rShoulderZ -= breath * 0.01
    out.neckX = (out.neckX || 0) - breath * 0.006
    const idle = opts.idle ?? 1
    out.headY += Math.sin(t * 0.37) * 0.03 * idle
    out.headZ += Math.sin(t * 0.29 + 1) * 0.02 * idle
    out.hipsZ += Math.sin(t * 0.21) * 0.008 * idle
    this.apply(out)
  }

  place(x, z, heading, y = 0) {
    this.root.position.set(x, y, z)
    this.root.rotation.y = heading
  }

  worldOf(obj, v = new THREE.Vector3()) {
    this.root.updateMatrixWorld(true)
    return obj.getWorldPosition(v)
  }
}

// ---- path helpers --------------------------------------------------------

export class Path {
  constructor(points) {
    this.pts = points.map((p) => new THREE.Vector2(p[0], p[1]))
    // round the corners with a Catmull-Rom curve for natural walking lines
    const curve = new THREE.SplineCurve(this.pts)
    this.curve = curve
    this.length = curve.getLength()
  }
  at(s) {
    const t = THREE.MathUtils.clamp(s, 0, 1)
    const p = this.curve.getPointAt(t)
    const a = this.curve.getTangentAt(Math.min(0.999, Math.max(0.001, t)))
    // heading for an object whose forward is +Z
    return { x: p.x, z: p.y, heading: Math.atan2(a.x, a.y) }
  }
}

// Walk along a path for local time t (0..1) with ease in/out. Returns placement and walk pose.
export function walk(path, t, stride = 1.32) {
  const e = easeWalk(t)
  const at = path.at(e)
  const dist = e * path.length
  const phase = (dist / stride) * Math.PI * 2
  // footsteps settle as the walker slows
  const speed = Math.min(1, Math.min(t, 1 - t) * 6 + 0.0001)
  const amt = t <= 0 || t >= 1 ? 0 : THREE.MathUtils.clamp(speed * 1.6, 0, 1)
  return { ...at, pose: blend(STAND, walkPose(phase, 1), amt), walkPhase: phase, walkAmt: amt }
}

function easeWalk(t) {
  // gentle accel/decel, mostly constant speed
  t = THREE.MathUtils.clamp(t, 0, 1)
  const a = 0.12
  if (t < a) return (t * t) / (2 * a * (1 - a))
  if (t > 1 - a) return 1 - ((1 - t) * (1 - t)) / (2 * a * (1 - a))
  return (t - a / 2) / (1 - a)
}

export const angleLerp = (a, b, t) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI
  if (d < -Math.PI) d += Math.PI * 2
  return a + d * t
}

export { DEG }
