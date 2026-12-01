import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Physics, RigidBody, CuboidCollider, CylinderCollider, BallCollider } from '@react-three/rapier'
import * as THREE from 'three'
import { TOPPINGS, TOPPING_BY_ID } from '../lib/content'
import { bridge, prefersReducedMotion } from '../lib/store'

/* ---------------- shared noise (GLSL) ---------------- */
const NOISE = /* glsl */ `
float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*vnoise(p); p*=2.03; a*=.5; } return v; }
`

/* ---------------- cheese + sauce top, browns as it bakes ---------------- */
function cheeseMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uBake: { value: 0 }, uSeed: { value: Math.random() * 10 } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform float uBake; uniform float uSeed; varying vec2 vUv;
      void main(){
        vec2 p = (vUv - .5) * 2.;
        float r = length(p);
        vec3 sauce = vec3(.72,.16,.08);
        vec3 raw = vec3(.97,.93,.80);
        vec3 melt = vec3(.98,.84,.50);
        float n = fbm(p*3.2 + uSeed);
        // raw: separate blobs of cheese on sauce. baked: blobs melt together.
        float cover = smoothstep(.40 - uBake*.16, .45 - uBake*.16, n);
        vec3 cheese = mix(raw, melt, uBake);
        float spots = smoothstep(.62, .78, fbm(p*9. + uSeed*3.)) * uBake;
        cheese = mix(cheese, vec3(.62,.36,.12), spots*.75);
        vec3 col = mix(sauce * (0.9 + .2*n), cheese, cover);
        // sauce edge before the crust
        col = mix(col, sauce*.95, smoothstep(.86, .96, r));
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  })
}

/* ---------------- wooden peel texture ---------------- */
function woodTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 512
  const g = c.getContext('2d')
  g.fillStyle = '#c99a62'
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 140; i++) {
    const y = Math.random() * 512
    g.strokeStyle = `rgba(${90 + Math.random() * 40},${55 + Math.random() * 25},${25},${0.08 + Math.random() * 0.12})`
    g.lineWidth = 1 + Math.random() * 3
    g.beginPath()
    g.moveTo(0, y)
    for (let x = 0; x <= 512; x += 32) g.lineTo(x, y + Math.sin(x / 70 + i) * 4)
    g.stroke()
  }
  // flour dust
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(255,255,250,${Math.random() * 0.25})`
    g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/* ---------------- topping meshes ---------------- */
const geos = {
  cube: new THREE.BoxGeometry(0.24, 0.2, 0.24),
  slice: (() => {
    // mushroom slice: a cap with a stem, extruded thin
    const s = new THREE.Shape()
    s.absarc(0, 0.04, 0.2, 0, Math.PI, false)
    s.lineTo(-0.07, 0.04)
    s.lineTo(-0.06, -0.18)
    s.lineTo(0.06, -0.18)
    s.lineTo(0.07, 0.04)
    s.lineTo(0.2, 0.04)
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: false })
    g.rotateX(-Math.PI / 2)
    g.center()
    return g
  })(),
  strip: (() => {
    const g = new THREE.TorusGeometry(0.34, 0.045, 6, 16, Math.PI * 0.7)
    g.rotateX(Math.PI / 2)
    g.center()
    return g
  })(),
  ring: new THREE.TorusGeometry(0.17, 0.045, 8, 22).rotateX(Math.PI / 2),
  disc: new THREE.CylinderGeometry(0.15, 0.15, 0.05, 16),
  kernel: new THREE.SphereGeometry(0.075, 10, 8).scale(1, 0.8, 1.15),
  chunk: new THREE.DodecahedronGeometry(0.15, 0).scale(1.2, 0.75, 1),
}
const smallRing = new THREE.TorusGeometry(0.1, 0.05, 8, 18).rotateX(Math.PI / 2).scale(1.3, 1.3, 1.3)
Object.values(geos).forEach((g) => g.scale(1.3, 1.3, 1.3))

const mats = Object.fromEntries(
  TOPPINGS.map((t) => [t.id, new THREE.MeshStandardMaterial({ color: t.colour, roughness: 0.55 })])
)
const raw = Object.fromEntries(TOPPINGS.map((t) => [t.id, new THREE.Color(t.colour)]))
const charC = Object.fromEntries(TOPPINGS.map((t) => [t.id, new THREE.Color(t.char)]))

function collider(t) {
  switch (t.shape) {
    case 'cube':
      return <CuboidCollider args={[0.156, 0.13, 0.156]} />
    case 'slice':
      return <CuboidCollider args={[0.26, 0.033, 0.26]} />
    case 'strip':
      return <CuboidCollider args={[0.364, 0.058, 0.13]} />
    case 'ring':
      return t.id === 'olive' ? <CylinderCollider args={[0.065, 0.195]} /> : <CylinderCollider args={[0.058, 0.273]} />
    case 'disc':
      return <CylinderCollider args={[0.033, 0.195]} />
    case 'kernel':
      return <BallCollider args={[0.098]} />
    default:
      return <CuboidCollider args={[0.208, 0.13, 0.169]} />
  }
}

function Piece({ piece, onPick, locked }) {
  const t = TOPPING_BY_ID[piece.type]
  const geo = t.id === 'olive' ? smallRing : geos[t.shape]
  const rot = useMemo(() => [Math.random() * 0.6 - 0.3, Math.random() * Math.PI * 2, Math.random() * 0.6 - 0.3], [])
  return (
    <RigidBody
      position={[piece.x, piece.y, piece.z]}
      rotation={rot}
      colliders={false}
      restitution={0.15}
      friction={1}
      linearDamping={0.6}
      angularDamping={1.2}
      type={locked ? 'fixed' : 'dynamic'}
      ccd
    >
      {collider(t)}
      <mesh
        geometry={geo}
        material={mats[t.id]}
        castShadow
        onClick={(e) => {
          e.stopPropagation()
          onPick(piece.id)
        }}
        onPointerOver={(e) => {
          e.stopPropagation()
          if (!locked) document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => (document.body.style.cursor = '')}
      />
    </RigidBody>
  )
}

/* ---------------- the pizza ---------------- */
function Pizza({ radius, baked }) {
  const crust = useRef()
  const cheese = useRef()
  const group = useRef()
  const mat = useMemo(() => cheeseMaterial(), [])
  const crustMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e7bf82', roughness: 0.8 }), [])
  const bake = useRef(0)
  const r = useRef(radius)
  const rawCrust = useMemo(() => new THREE.Color('#e7bf82'), [])
  const doneCrust = useMemo(() => new THREE.Color('#c27a34'), [])

  useFrame((_, dt) => {
    // grow/shrink to the picked size
    r.current = THREE.MathUtils.damp(r.current, radius, 8, dt)
    if (group.current) group.current.scale.setScalar(r.current / 3)
    const target = baked ? 1 : 0
    bake.current = prefersReducedMotion ? target : THREE.MathUtils.damp(bake.current, target, baked ? 1.3 : 6, dt)
    mat.uniforms.uBake.value = bake.current
    crustMat.color.lerpColors(rawCrust, doneCrust, bake.current)
    TOPPINGS.forEach((t) => mats[t.id].color.lerpColors(raw[t.id], charC[t.id], bake.current * 0.32))
  })

  return (
    <group ref={group}>
      {/* sizes are modelled at radius 3 and scaled */}
      <mesh ref={crust} material={crustMat} position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[2.86, 0.26, 16, 72]} />
      </mesh>
      <mesh material={crustMat} position={[0, 0.02, 0]}>
        <cylinderGeometry args={[2.9, 2.95, 0.14, 72]} />
      </mesh>
      <mesh ref={cheese} material={mat} position={[0, 0.095, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[2.72, 72]} />
      </mesh>
    </group>
  )
}

function PizzaColliders({ radius }) {
  const n = 28
  return (
    <RigidBody type="fixed" colliders={false} key={radius}>
      <CylinderCollider args={[0.5, radius - 0.1]} position={[0, -0.41, 0]} friction={1} />
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2
        return (
          <CuboidCollider
            key={i}
            args={[0.2, 0.3, (Math.PI * radius) / n + 0.05]}
            position={[Math.cos(a) * (radius + 0.03), 0.05, Math.sin(a) * (radius + 0.03)]}
            rotation={[0, -a, 0]}
          />
        )
      })}
      {/* the peel and table below, so anything knocked off stays in view */}
      <CuboidCollider args={[12, 0.2, 12]} position={[0, -0.25, 0]} friction={1} />
    </RigidBody>
  )
}

function Peel({ theme }) {
  const tex = useMemo(() => woodTexture(), [])
  return (
    <group position={[0, -0.06, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[3.55, 72]} />
        <meshStandardMaterial map={tex} roughness={0.9} color={theme === 'dark' ? '#b89170' : '#ffffff'} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, -Math.PI / 4]} position={[3.5, -0.01, 3.5]} receiveShadow>
        <planeGeometry args={[1.0, 4.2]} />
        <meshStandardMaterial map={tex} roughness={0.9} color={theme === 'dark' ? '#b89170' : '#ffffff'} />
      </mesh>
    </group>
  )
}

/* ---------------- steam (shader on stacked discs rising toward the camera) ---------------- */
function Steam({ on }) {
  const group = useRef()
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { uTime: { value: 0 }, uOn: { value: 0 } },
        vertexShader: /* glsl */ `varying vec2 vUv; varying float vLayer; attribute float layer;
          void main(){ vUv = uv; vLayer = layer; gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
        fragmentShader: /* glsl */ `
          ${NOISE}
          uniform float uTime; uniform float uOn; varying vec2 vUv; varying float vLayer;
          void main(){
            vec2 p = (vUv - .5) * 2.;
            float t = fract(uTime*.12 + vLayer);
            float r = length(p);
            // wisps: domain-warped noise, swirling outwards as the layer rises
            vec2 q = p*(1.6 + t*1.2);
            q += vec2(fbm(q + uTime*.25 + vLayer*7.), fbm(q - uTime*.2 + 3.1));
            float w = smoothstep(.5, .85, fbm(q*1.4 + vLayer*13.));
            float a = w * smoothstep(1., .35, r) * sin(t*3.14159) * .55 * uOn;
            gl_FragColor = vec4(vec3(1.), a);
          }`,
      }),
    []
  )
  const mesh = useRef()
  const N = 6
  useEffect(() => {
    const m = new THREE.Matrix4()
    const layer = new Float32Array(N)
    for (let i = 0; i < N; i++) {
      layer[i] = i / N
      m.makeRotationX(-Math.PI / 2)
      m.setPosition(0, 0.6 + i * 0.5, 0)
      mesh.current.setMatrixAt(i, m)
    }
    mesh.current.geometry.setAttribute('layer', new THREE.InstancedBufferAttribute(layer, 1))
    mesh.current.instanceMatrix.needsUpdate = true
  }, [])
  useFrame((_, dt) => {
    mat.uniforms.uTime.value += dt
    mat.uniforms.uOn.value = THREE.MathUtils.damp(mat.uniforms.uOn.value, on && !prefersReducedMotion ? 1 : 0, 1.2, dt)
    if (group.current) group.current.visible = mat.uniforms.uOn.value > 0.01
  })
  return (
    <group ref={group}>
      <instancedMesh ref={mesh} args={[null, mat, N]} frustumCulled={false}>
        <planeGeometry args={[6.2, 6.2]} />
      </instancedMesh>
    </group>
  )
}

/* ---------------- camera: straight down, orthographic, fits the peel ---------------- */
function TopDown() {
  const { camera, size, gl, raycaster } = useThree()
  useEffect(() => {
    camera.up.set(0, 0, -1)
    camera.position.set(0, 20, 0)
    camera.lookAt(0, 0, 0)
    camera.zoom = Math.min(size.width, size.height) / (2 * 3.75)
    camera.updateProjectionMatrix()
  }, [camera, size])
  // Screen point → table point, for drops from the HTML tray.
  useEffect(() => {
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.3)
    const hit = new THREE.Vector3()
    const ndc = new THREE.Vector2()
    bridge.toTable = (cx, cy) => {
      const r = gl.domElement.getBoundingClientRect()
      if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null
      ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
      return raycaster.ray.intersectPlane(plane, hit) ? { x: hit.x, z: hit.z } : null
    }
    return () => (bridge.toTable = null)
  }, [camera, gl, raycaster])
  return null
}

export default function Scene({ theme, radius, pieces, baked, onPick, active }) {
  return (
    <Canvas
      className="peel__canvas"
      orthographic
      shadows
      camera={{ position: [0, 20, 0], zoom: 80, near: 0.1, far: 60 }}
      dpr={[1, 1.75]}
      gl={{ alpha: true, antialias: true }}
      frameloop={active ? 'always' : 'never'}
    >
      <TopDown />
      <ambientLight intensity={theme === 'dark' ? 0.5 : 1.1} />
      <directionalLight
        position={[-4, 10, -3]}
        intensity={theme === 'dark' ? 1.6 : 2.2}
        color={theme === 'dark' ? '#ffd2a8' : '#ffffff'}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
      />
      {theme === 'dark' && <pointLight position={[0, 4, 5]} intensity={18} color="#ff7a3a" distance={14} />}
      <Peel theme={theme} />
      <Pizza radius={radius} baked={baked} />
      <Physics gravity={[0, -14, 0]} paused={!active}>
        <PizzaColliders radius={radius} />
        {pieces.map((p) => (
          <Piece key={p.id} piece={p} onPick={onPick} locked={baked} />
        ))}
      </Physics>
      <Steam on={baked} />
    </Canvas>
  )
}
