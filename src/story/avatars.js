// Mixamo characters for the story.
//
// The procedural Human (human.js) stays in the scene as an invisible "driver": the whole
// timeline still poses it from the scroll position. Each frame its joint rotations are
// retargeted onto the Mixamo skeleton (world-space, through a T-pose calibration), so every
// pose, walk and gesture already in the story plays on the realistic character.
// An optional Mixamo walk clip replaces the procedural legs while walking.
//
// Files (see public/characters/README.md): customer, waiter, chef (.fbx or .glb) and an
// optional walking.fbx / walking.glb ("In Place" walk). A missing file keeps the mannequin.
import * as THREE from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { STAND, pose } from './human.js'

const BASE = (import.meta.env.BASE_URL || '/') + 'characters/'

// driver joint -> Mixamo bone (without the "mixamorig:" prefix)
function jointMap(h) {
  return [
    [h.hips, 'Hips'],
    [h.spine, 'Spine'],
    [h.chest, 'Spine2'],
    [h.neck, 'Neck'],
    [h.head, 'Head'],
    [h.arm.l.sh, 'LeftArm'],
    [h.arm.l.el, 'LeftForeArm'],
    [h.arm.l.wr, 'LeftHand'],
    [h.arm.r.sh, 'RightArm'],
    [h.arm.r.el, 'RightForeArm'],
    [h.arm.r.wr, 'RightHand'],
    [h.leg.l.th, 'LeftUpLeg'],
    [h.leg.l.kn, 'LeftLeg'],
    [h.leg.l.ft, 'LeftFoot'],
    [h.leg.r.th, 'RightUpLeg'],
    [h.leg.r.kn, 'RightLeg'],
    [h.leg.r.ft, 'RightFoot'],
  ]
}
// bones the mocap walk clip drives (arms stay procedural so carried props still line up)
const WALK_BONES = ['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase']

// "mixamorig:LeftArm", "mixamorigLeftArm", "mixamorig1:LeftArm" -> "LeftArm"
export const boneKey = (name) => name.replace(/^.*?mixamorig[^A-Za-z]*/i, '')

const T_POSE = pose({
  lShoulderZ: Math.PI / 2, rShoulderZ: -Math.PI / 2, lShoulderX: 0, rShoulderX: 0,
  lElbowX: 0, rElbowX: 0, lThighZ: 0, rThighZ: 0, lShinX: 0, rShinX: 0,
})

async function loadAny(name) {
  for (const ext of ['glb', 'fbx']) {
    const url = BASE + name + '.' + ext
    try {
      const head = await fetch(url, { method: 'HEAD' })
      const type = head.headers.get('content-type') || ''
      // dev servers answer missing files with index.html
      if (!head.ok || type.includes('text/html')) continue
      if (ext === 'glb') {
        const g = await new GLTFLoader().loadAsync(url)
        return { root: g.scene, clips: g.animations }
      }
      const f = await new FBXLoader().loadAsync(url)
      return { root: f, clips: f.animations }
    } catch (e) {
      console.info(`[story] ${url} could not be loaded`, e)
    }
  }
  return null
}

function realisticMaterials(root) {
  root.traverse((o) => {
    if (!o.isMesh) return
    o.castShadow = true
    o.receiveShadow = true
    o.frustumCulled = false // skinned bounds don't follow the pose
    const mats = Array.isArray(o.material) ? o.material : [o.material]
    const out = mats.map((m) => {
      if (m.isMeshStandardMaterial) return m
      // FBX exports Phong; convert so the characters take the same PBR light as the room
      const s = new THREE.MeshStandardMaterial({
        name: m.name,
        color: m.color ? m.color.clone() : new THREE.Color('#ffffff'),
        map: m.map || null,
        normalMap: m.normalMap || null,
        alphaMap: m.alphaMap || null,
        transparent: m.transparent || !!m.alphaMap,
        opacity: m.opacity ?? 1,
        alphaTest: m.transparent || m.alphaMap ? 0.4 : 0,
        roughness: /hair|eye|lash|brow/i.test(m.name) ? 0.45 : 0.72,
        metalness: 0,
        side: /hair|lash|brow/i.test(m.name) ? THREE.DoubleSide : THREE.FrontSide,
      })
      if (s.map) s.map.colorSpace = THREE.SRGBColorSpace
      return s
    })
    o.material = Array.isArray(o.material) ? out : out[0]
  })
}

function bonesOf(root) {
  const bones = {}
  root.traverse((o) => {
    if (o.isBone) bones[boneKey(o.name)] = o
  })
  return bones
}

const q1 = new THREE.Quaternion()
const q2 = new THREE.Quaternion()
const v1 = new THREE.Vector3()

export class Avatar {
  constructor(driver, model, walkClip, scene) {
    this.driver = driver
    this.model = model
    this.bones = bonesOf(model)
    if (!this.bones.Hips) throw new Error('no mixamorig:Hips bone: is this a Mixamo character?')
    this.map = jointMap(driver).filter(([, b]) => this.bones[b])
    // parents before children, so each bone's parent world rotation is already final
    const order = []
    model.traverse((o) => o.isBone && order.push(o))
    this.order = order
    this.mapped = new Map(this.map.map(([j, b]) => [this.bones[b], j]))

    this.holder = new THREE.Group()
    this.holder.add(model)
    scene.add(this.holder)
    realisticMaterials(model)
    this.calibrate()
    this.setupWalk(walkClip)

    // hide the mannequin's body but keep accessories (the chef's toque) riding on it
    driver.root.traverse((o) => {
      if (o.isMesh && !isInside(o, driver.hat)) o.visible = false
    })
  }

  calibrate() {
    const d = this.driver
    const savedPose = d.current
    const savedPos = d.root.position.clone()
    const savedRot = d.root.rotation.y
    d.place(0, 0, 0)
    d.apply(T_POSE)
    d.root.updateMatrixWorld(true)

    // scale the character so its hips sit at the driver's hip height
    this.holder.position.set(0, 0, 0)
    this.holder.rotation.set(0, 0, 0)
    this.model.scale.setScalar(1)
    this.holder.updateMatrixWorld(true)
    const hipY = this.bones.Hips.getWorldPosition(v1).y
    const box = new THREE.Box3().setFromObject(this.model)
    const ground = box.min.y
    const s = (0.97 - 0.0) / Math.max(0.01, hipY - ground)
    this.model.scale.multiplyScalar(s)
    this.model.position.y = -ground * s
    this.holder.updateMatrixWorld(true)

    this.offset = new Map()
    for (const [j, b] of this.map) {
      const jw = j.getWorldQuaternion(new THREE.Quaternion())
      const bw = this.bones[b].getWorldQuaternion(new THREE.Quaternion())
      this.offset.set(this.bones[b], jw.invert().multiply(bw))
    }
    this.rest = new Map(this.order.map((b) => [b, b.quaternion.clone()]))

    // lift the toque to the top of this character's head
    if (d.hat && this.bones.HeadTop_End) {
      const top = this.bones.HeadTop_End.getWorldPosition(new THREE.Vector3()).y
      d.hat.position.y = top - (0.97 + 0.04 + 0.26 + 0.2 + 0.1 + 0.205) + 0.02
    }

    d.apply(savedPose)
    d.root.position.copy(savedPos)
    d.root.rotation.y = savedRot
  }

  setupWalk(clip) {
    this.walk = null
    if (!clip) return
    // keep rotations only, renamed to this character's bone names
    const names = Object.fromEntries(Object.values(this.bones).map((b) => [boneKey(b.name), b.name]))
    const tracks = clip.tracks
      .filter((t) => t.name.endsWith('.quaternion'))
      .map((t) => {
        const [node] = t.name.split('.')
        const key = boneKey(node)
        if (!names[key] || !WALK_BONES.includes(key)) return null
        const c = t.clone()
        c.name = names[key] + '.quaternion'
        return c
      })
      .filter(Boolean)
    if (!tracks.length) return
    const c = new THREE.AnimationClip('walk', clip.duration, tracks)
    const mixer = new THREE.AnimationMixer(this.model)
    const action = mixer.clipAction(c)
    action.play()
    // find when the left leg swings furthest forward, to line up with the procedural phase (π/2)
    let best = 0
    let bestZ = -Infinity
    const up = this.bones.LeftUpLeg
    const knee = this.bones.LeftLeg
    for (let i = 0; i < 48; i++) {
      const t = (i / 48) * c.duration
      mixer.setTime(t)
      this.holder.updateMatrixWorld(true)
      const z = knee.getWorldPosition(v1).z - up.getWorldPosition(new THREE.Vector3()).z
      if (z > bestZ) {
        bestZ = z
        best = t
      }
    }
    this.walk = { mixer, duration: c.duration, peak: best, keys: WALK_BONES.map((k) => this.bones[k]).filter(Boolean) }
    for (const b of this.order) b.quaternion.copy(this.rest.get(b))
  }

  // call after driver.place() + driver.apply()
  sync(state = {}) {
    const d = this.driver
    d.root.updateMatrixWorld(true)
    this.holder.position.copy(d.root.position)
    this.holder.rotation.set(0, d.root.rotation.y, 0)
    this.holder.updateMatrixWorld(true)

    // optional mocap walk: sample it first and remember the leg/spine rotations
    let walkQ = null
    const amt = state.walkAmt || 0
    if (this.walk && amt > 0.001) {
      const w = this.walk
      const t = w.peak + ((state.walkPhase - Math.PI / 2) / (Math.PI * 2)) * w.duration
      w.mixer.setTime(((t % w.duration) + w.duration) % w.duration)
      walkQ = w.keys.map((b) => b.quaternion.clone())
    }

    for (const b of this.order) {
      const j = this.mapped.get(b)
      if (j) {
        // world rotation = driver joint * calibration offset, then into the parent's space
        j.getWorldQuaternion(q1).multiply(this.offset.get(b))
        b.parent.getWorldQuaternion(q2)
        b.quaternion.copy(q2.invert().multiply(q1))
      } else b.quaternion.copy(this.rest.get(b))
      if (b === this.bones.Hips) {
        d.hips.getWorldPosition(v1)
        b.parent.worldToLocal(v1)
        b.position.copy(v1)
      }
      b.updateMatrixWorld(true)
    }

    if (walkQ) {
      this.walk.keys.forEach((b, i) => b.quaternion.slerp(walkQ[i], amt))
      this.bones.Hips.updateMatrixWorld(true)
    }
  }
}

function isInside(o, group) {
  if (!group) return false
  for (let p = o; p; p = p.parent) if (p === group) return true
  return false
}

// Load whatever characters are present; resolves to { customer?, waiter?, chef? }.
export async function loadAvatars(drivers, scene) {
  const walking = await loadAny('walking')
  const walkClip = walking?.clips?.[0] || null
  const out = {}
  await Promise.all(
    Object.entries(drivers).map(async ([name, driver]) => {
      const got = await loadAny(name)
      if (!got) return
      try {
        // a clip baked into the character file wins over the shared one
        const own = await loadAny(name + '-walking')
        out[name] = new Avatar(driver, got.root, own?.clips?.[0] || walkClip, scene)
        console.info(`[story] ${name}: Mixamo character loaded${out[name].walk ? ' with walk cycle' : ''}`)
      } catch (e) {
        console.warn(`[story] ${name}: kept the mannequin:`, e.message)
      }
    }),
  )
  return out
}

export { STAND }
