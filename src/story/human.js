// A jointed human figure with clothing, plus a pose system.
// Every pose is a flat object of joint angles, so poses blend with a lerp and the
// whole story can be scrubbed forwards and backwards from the scroll position.
import * as THREE from 'three'

const DEG = Math.PI / 180

export const STAND = {
  hipsY: 0, hipsX: 0, hipsZ: 0, rootLean: 0,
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

// Natural walk cycle from a phase in radians. Weight shifts, hips bob, arms counter-swing.
export function walkPose(phase, amount = 1) {
  const s = Math.sin(phase)
  const c = Math.cos(phase)
  const s2 = Math.sin(phase + Math.PI)
  const knee = (x) => Math.max(0, Math.sin(x - 0.9)) * 0.95 + 0.06
  return pose({
    hipsY: -Math.abs(c) * 0.022 * amount + 0.01 * amount,
    hipsZ: s * 0.035 * amount,
    chestY: -s * 0.09 * amount,
    spineX: 0.04 * amount,
    lThighX: -s * 0.42 * amount,
    rThighX: -s2 * 0.42 * amount,
    lShinX: knee(phase) * amount,
    rShinX: knee(phase + Math.PI) * amount,
    lFootX: Math.max(0, -s) * 0.25 * amount - 0.05 * amount,
    rFootX: Math.max(0, -s2) * 0.25 * amount - 0.05 * amount,
    lShoulderX: s * 0.32 * amount + 0.04,
    rShoulderX: s2 * 0.32 * amount + 0.04,
    lElbowX: -0.22 - Math.max(0, -s) * 0.3 * amount,
    rElbowX: -0.22 - Math.max(0, -s2) * 0.3 * amount,
    headY: s * 0.03 * amount,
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

    // pelvis
    const pelvis = sphere(0.14, pants, 1, 0.72, 0.7)
    pelvis.position.y = -0.01
    hips.add(pelvis)
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.012, 8, 32), mat(opts.belt || '#2a1a12', 0.5))
    belt.rotation.x = Math.PI / 2
    belt.scale.y = 0.7
    belt.position.y = 0.06
    hips.add(belt)

    const spine = (this.spine = joint(hips, 0, 0.04, 0))
    const t = torso(0.5, 0.14, 0.132, 0.17, 0.12, top)
    t.position.y = -0.03
    spine.add(t)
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
      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 24), top)
      collar.rotation.x = Math.PI / 2 - 0.25
      collar.position.set(0, 0.19, 0.005)
      chest.add(collar)
      if (opts.innerShirt) {
        const tee = new THREE.Mesh(new THREE.CircleGeometry(0.05, 16), clothMat(opts.innerShirt))
        tee.position.set(0, 0.13, 0.093)
        tee.rotation.x = -0.25
        chest.add(tee)
      }
    }

    const yoke = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.24, 8, 20), top)
    yoke.rotation.z = Math.PI / 2
    yoke.scale.set(1, 1, 0.75)
    yoke.position.set(0, 0.145, -0.005)
    yoke.castShadow = true
    chest.add(yoke)
    const neck = (this.neck = joint(chest, 0, 0.2, 0.0))
    const neckM = limb(0.09, 0.045, 0.05, skin)
    neckM.rotation.x = Math.PI
    neckM.position.y = -0.02
    neck.add(neckM)

    const head = (this.head = joint(neck, 0, 0.1, 0.01))
    head.scale.setScalar(opts.headScale ?? 1.14)
    this.buildHead(head, skin, hairM, opts)

    // arms
    const armLen = [0.29, 0.26]
    const sleeveLong = opts.sleeves !== 'short'
    this.arm = {}
    for (const [side, sx] of [['l', 1], ['r', -1]]) {
      const sh = joint(chest, sx * 0.185, 0.15, -0.005)
      const delt = sphere(0.05, top, 1, 1.05, 0.95)
      delt.position.y = -0.01
      sh.add(delt)
      const upper = limb(armLen[0], 0.05, 0.04, sleeveLong ? top : top)
      sh.add(upper)
      if (!sleeveLong) {
        const sk = limb(armLen[0] * 0.55, 0.041, 0.037, skin)
        sk.position.y = -armLen[0] * 0.45
        sh.add(sk)
      }
      const el = joint(sh, 0, -armLen[0], 0)
      const fore = limb(armLen[1], 0.039, 0.03, sleeveLong ? top : skin)
      el.add(fore)
      if (sleeveLong) {
        const wrist = limb(0.04, 0.03, 0.028, skin)
        wrist.position.y = -armLen[1] + 0.01
        el.add(wrist)
      }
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
      th.add(limb(0.43, 0.082, 0.058, pants))
      const kn = joint(th, 0, -0.43, 0)
      kn.add(limb(0.42, 0.058, 0.044, pants))
      const ft = joint(kn, 0, -0.43, 0)
      ft.add(shoe(shoes, sole))
      this.leg[side] = { th, kn, ft }
    }

    this.current = { ...STAND }
    this.apply(STAND)
  }

  buildHead(head, skin, hairM, o) {
    const skull = sphere(0.098, skin, 0.92, 1.12, 1.02, 32)
    skull.position.y = 0.1
    head.add(skull)
    const jaw = sphere(0.075, skin, 1.0, 0.8, 1.0, 24)
    jaw.position.set(0, 0.045, 0.02)
    head.add(jaw)
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.045, 12), skin)
    nose.rotation.x = Math.PI / 2 + 0.35
    nose.position.set(0, 0.095, 0.098)
    nose.castShadow = true
    head.add(nose)
    for (const sx of [-1, 1]) {
      const ear = sphere(0.022, skin, 0.5, 1.1, 0.8, 12)
      ear.position.set(sx * 0.09, 0.1, 0)
      head.add(ear)
      // eye socket shading + eye
      const white = sphere(0.016, new THREE.MeshPhysicalMaterial({ color: '#efe9e2', roughness: 0.15, clearcoat: 1 }), 1, 0.82, 0.6, 16)
      white.position.set(sx * 0.035, 0.118, 0.082)
      head.add(white)
      const iris = sphere(0.0095, new THREE.MeshPhysicalMaterial({ color: o.eyes || '#3a2414', roughness: 0.1, clearcoat: 1 }), 1, 1, 0.4, 16)
      iris.position.set(sx * 0.035, 0.118, 0.093)
      head.add(iris)
      const pupil = sphere(0.0048, new THREE.MeshBasicMaterial({ color: '#0b0705' }), 1, 1, 0.4, 10)
      pupil.position.set(sx * 0.035, 0.118, 0.0965)
      head.add(pupil)
      const glint = sphere(0.0022, new THREE.MeshBasicMaterial({ color: '#ffffff' }), 1, 1, 0.5, 8)
      glint.position.set(sx * 0.035 + 0.003, 0.1215, 0.0985)
      head.add(glint)
      const lid = sphere(0.0168, skin, 1.05, 0.42, 0.62, 12)
      lid.position.set(sx * 0.035, 0.13, 0.081)
      head.add(lid)
      const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, 0.026, 4, 8), hairM)
      brow.rotation.z = Math.PI / 2 + sx * 0.12
      brow.position.set(sx * 0.036, 0.147, 0.09)
      head.add(brow)
    }
    const lips = sphere(0.016, new THREE.MeshPhysicalMaterial({ color: new THREE.Color(o.skin).multiplyScalar(0.72), roughness: 0.4 }), 1.6, 0.42, 0.6, 12)
    lips.position.set(0, 0.052, 0.085)
    head.add(lips)
    if (o.beard) {
      const b = sphere(0.08, hairM, 1.02, 0.7, 1.02, 24)
      b.position.set(0, 0.045, 0.018)
      b.material = hairM.clone()
      b.material.roughness = 0.9
      head.add(b)
    }
    if (o.hairStyle !== 'none') {
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.104, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), hairM)
      cap.scale.set(0.95, 1.1, 1.06)
      cap.position.set(0, 0.112, -0.008)
      cap.rotation.x = -0.28
      cap.castShadow = true
      head.add(cap)
      const back = sphere(0.1, hairM, 0.93, 0.95, 0.9)
      back.position.set(0, 0.1, -0.03)
      head.add(back)
      if (o.hairStyle === 'swoop') {
        // a full, swept quiff like an animated-film lead
        const top = sphere(0.1, hairM, 1.0, 0.55, 1.12, 32)
        top.position.set(0.005, 0.19, 0.005)
        top.rotation.set(-0.25, 0, -0.12)
        head.add(top)
        const quiff = sphere(0.06, hairM, 1.35, 0.6, 0.9, 24)
        quiff.position.set(0.02, 0.205, 0.07)
        quiff.rotation.set(-0.5, 0, -0.25)
        head.add(quiff)
      }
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
    this.hips.rotation.set(p.hipsX, 0, p.hipsZ)
    this.spine.rotation.set(p.spineX + p.rootLean, p.chestY * 0.4, 0)
    this.chest.rotation.set(p.chestX, p.chestY * 0.6, 0)
    this.neck.rotation.set(p.neckX, p.headY * 0.4, 0)
    this.head.rotation.set(p.headX, p.headY * 0.6, p.headZ)
    for (const s of ['l', 'r']) {
      const L = this.leg[s]
      L.th.rotation.set(p[s + 'ThighX'] - p.hipsX, 0, p[s + 'ThighZ'] - p.hipsZ)
      L.kn.rotation.set(p[s + 'ShinX'], 0, 0)
      L.ft.rotation.set(p[s + 'FootX'], 0, 0)
      const A = this.arm[s]
      // arms are counter-rotated against the trunk so shoulder angles stay in world-ish space
      A.sh.rotation.set(p[s + 'ShoulderX'] - (p.spineX + p.chestX + p.rootLean), p[s + 'ShoulderY'], p[s + 'ShoulderZ'], 'YXZ')
      A.el.rotation.set(p[s + 'ElbowX'], 0, 0)
      A.wr.rotation.set(p[s + 'HandX'], p[s + 'HandY'], p[s + 'HandZ'])
    }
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
