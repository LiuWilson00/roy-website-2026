/**
 * IRIS 的加分特效（MW-14，DESIGN.md §4.6）：cruise／boost 的離子尾跡、scan 的掃描光錐。
 * 自己一個 lazy chunk，Guide.tsx 在 tier 不是 low 時才掛。
 * - high：尾跡 96 顆＋光錐
 * - mid（含手機）：尾跡 40 顆、噴得少；沒有光錐（抵達時的鏡頭閃光在 Guide.tsx 的 emissive）
 * static tier（prefers-reduced-motion）沒有 3D，這裡整個不存在。
 */
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  DoubleSide,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type Group,
  type Object3D,
  type PerspectiveCamera,
  type Points,
} from 'three'
import { guide } from '../guide'
import { damp } from '../math'
import { voyage } from '../voyage'
import { rig, type GlTier } from './shared'
import { emitRate } from './guideFxMath'

const COUNT: Record<GlTier, number> = { high: 96, mid: 40, low: 0 }
/** 模型沒有推進器節點時的位置（IRIS 的 local 座標，跟 placeholder 一致） */
const THRUSTER_FALLBACK = [
  [-0.3, -0.04, 0.42],
  [0.3, -0.04, 0.42],
] as const
/** 光錐：頂點在鏡頭，往 −Z 張開（IRIS 的 local 單位） */
const CONE_LENGTH = 5.2
const CONE_RADIUS = 1.15
const LENS_Z = -0.42

const TRAIL_VERT = /* glsl */ `
attribute float aFade;
attribute float aSize;
uniform float uScale;
varying float vFade;
void main() {
  vFade = aFade;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * (0.35 + 0.65 * aFade) * uScale / max(0.1, -mv.z);
}`

const TRAIL_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uRainbow;
uniform float uTime;
varying float vFade;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.0, d);
  a *= a;
  // rainbow（MW-22）：色相隨粒子年齡轉一圈
  float h = fract(1.0 - vFade + uTime * 0.15);
  vec3 rainbow = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  vec3 base = mix(uColor, rainbow, uRainbow);
  vec3 c = mix(base, vec3(1.0), a * 0.6 * vFade * (1.0 - 0.6 * uRainbow));
  gl_FragColor = vec4(c, a * vFade * vFade * 0.9);
}`

const CONE_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`

const CONE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;
varying vec2 vUv;
void main() {
  float t = 1.0 - vUv.y; // 0＝鏡頭、1＝光錐底
  float fade = pow(1.0 - t, 1.4);
  float bands = 0.55 + 0.45 * sin(t * 40.0 - uTime * 9.0);
  float sweep = smoothstep(0.12, 0.0, abs(t - fract(uTime * 0.55)));
  float a = uOpacity * (fade * 0.22 * bands + sweep * 0.35 * (1.0 - t));
  gl_FragColor = vec4(uColor, a);
}`

export default function GuideFx({ tier, root, model }: { tier: GlTier; root: RefObject<Group | null>; model: RefObject<Group | null> }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)
  const points = useRef<Points | null>(null)
  const cone = useRef<Group | null>(null)
  const count = COUNT[tier]
  const withCone = tier === 'high'

  const trail = useMemo(() => {
    const geometry = new BufferGeometry()
    const pos = new Float32Array(count * 3)
    const fade = new Float32Array(count)
    const sizes = new Float32Array(count)
    geometry.setAttribute('position', new BufferAttribute(pos, 3))
    geometry.setAttribute('aFade', new BufferAttribute(fade, 1))
    geometry.setAttribute('aSize', new BufferAttribute(sizes, 1))
    const material = new ShaderMaterial({
      vertexShader: TRAIL_VERT,
      fragmentShader: TRAIL_FRAG,
      uniforms: { uColor: { value: new Color('#3de8ff') }, uScale: { value: 1 }, uRainbow: { value: 0 }, uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
    return {
      geometry,
      material,
      pos,
      fade,
      sizes,
      vel: new Float32Array(count * 3),
      life: new Float32Array(count),
      max: new Float32Array(count).fill(1),
      next: 0,
      acc: 0,
      side: 0,
      alive: 0,
    }
  }, [count])

  const beam = useMemo(() => {
    const geometry = new ConeGeometry(CONE_RADIUS, CONE_LENGTH, 40, 1, true)
    // 頂點移到原點、往 −Z 張開
    geometry.translate(0, -CONE_LENGTH / 2, 0)
    geometry.rotateX(Math.PI / 2)
    const material = new ShaderMaterial({
      vertexShader: CONE_VERT,
      fragmentShader: CONE_FRAG,
      uniforms: { uColor: { value: new Color('#3de8ff') }, uOpacity: { value: 0 }, uTime: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
    })
    return { geometry, material }
  }, [])

  useEffect(
    () => () => {
      trail.geometry.dispose()
      trail.material.dispose()
    },
    [trail],
  )
  useEffect(
    () => () => {
      beam.geometry.dispose()
      beam.material.dispose()
    },
    [beam],
  )

  const mem = useMemo(
    () => ({
      inv: new Quaternion(),
      from: new Vector3(),
      back: new Vector3(),
      thrusters: [undefined, undefined] as (Object3D | undefined)[],
      lookupAt: -10,
    }),
    [],
  )

  useFrame((state, rawDt) => {
    const g = root.current
    const p = points.current
    if (!g || !p) return
    const dt = Math.min(rawDt, 0.05)
    const mode = guide.state.mode
    const v = voyage.state
    const now = state.clock.elapsedTime

    // ── 尾跡：粒子存在相機的 local 空間（IRIS 是跟著相機飛的，放世界座標會一下就被甩到鏡頭後面）──
    p.position.copy(camera.position)
    p.quaternion.copy(camera.quaternion)
    mem.inv.copy(camera.quaternion).invert()
    const t = trail
    const rate = emitRate(mode, v.velocity, v.warp) * (tier === 'mid' ? 0.45 : 1)
    t.acc = Math.min(t.acc + rate * dt, 8)
    if (t.acc >= 1) {
      if (now - mem.lookupAt > 1) {
        mem.lookupAt = now
        mem.thrusters[0] = model.current?.getObjectByName('ThrusterL')
        mem.thrusters[1] = model.current?.getObjectByName('ThrusterR')
      }
      mem.back.set(0, 0, 1).applyQuaternion(g.quaternion).applyQuaternion(mem.inv)
      const push = 1.1 + Math.min(1, Math.abs(v.velocity) / 80) * 2.2 + v.warp * 3
      while (t.acc >= 1) {
        t.acc -= 1
        const s = (t.side ^= 1)
        const node = mem.thrusters[s]
        if (node) node.getWorldPosition(mem.from)
        else {
          const f = THRUSTER_FALLBACK[s]
          mem.from.set(f[0], f[1], f[2]).multiply(g.scale).applyQuaternion(g.quaternion).add(g.position)
        }
        mem.from.sub(camera.position).applyQuaternion(mem.inv)
        const i = t.next
        t.next = (i + 1) % count
        const j = i * 3
        t.pos[j] = mem.from.x
        t.pos[j + 1] = mem.from.y
        t.pos[j + 2] = mem.from.z
        t.vel[j] = mem.back.x * push + (Math.random() - 0.5) * 0.3
        t.vel[j + 1] = mem.back.y * push + (Math.random() - 0.5) * 0.3
        t.vel[j + 2] = mem.back.z * push + (Math.random() - 0.5) * 0.3
        t.max[i] = t.life[i] = 0.45 + Math.random() * 0.4
        t.sizes[i] = 0.07 + Math.random() * 0.07
      }
    }
    // 沒有活著的粒子就不用更新 buffer
    if (t.alive > 0 || rate > 0) {
      const drag = Math.max(0, 1 - 1.6 * dt)
      let alive = 0
      for (let i = 0; i < count; i++) {
        if (t.life[i] <= 0) {
          t.fade[i] = 0
          continue
        }
        t.life[i] -= dt
        const j = i * 3
        t.pos[j] += t.vel[j] * dt
        t.pos[j + 1] += t.vel[j + 1] * dt
        t.pos[j + 2] += t.vel[j + 2] * dt
        t.vel[j] *= drag
        t.vel[j + 1] *= drag
        t.vel[j + 2] *= drag
        t.fade[i] = Math.max(0, t.life[i] / t.max[i])
        alive++
      }
      t.alive = alive
      t.geometry.attributes.position.needsUpdate = true
      t.geometry.attributes.aFade.needsUpdate = true
      t.geometry.attributes.aSize.needsUpdate = true
    }
    p.visible = t.alive > 0
    // 尾跡顏色（MW-22）：預設跟區域強調色；機庫選了顏色就用那個
    const trailColor = guide.state.look.trail
    if (trailColor && trailColor !== 'rainbow') t.material.uniforms.uColor.value.set(trailColor)
    else t.material.uniforms.uColor.value.copy(rig.accent)
    t.material.uniforms.uRainbow.value = trailColor === 'rainbow' ? 1 : 0
    t.material.uniforms.uTime.value = now
    t.material.uniforms.uScale.value = (size.height * dpr) / (2 * Math.tan((camera.fov * Math.PI) / 360))

    // ── 掃描光錐：抵達一站的那 2.5 秒，從鏡頭朝這一站的天體張開 ──
    const c = cone.current
    if (c) {
      const u = beam.material.uniforms
      u.uOpacity.value = damp(u.uOpacity.value, mode === 'scan' ? 1 : 0, 0.25, dt)
      c.visible = u.uOpacity.value > 0.01
      if (c.visible) {
        c.position.copy(g.position)
        c.quaternion.copy(g.quaternion)
        // 張開：長度跟著 opacity 伸出去
        c.scale.copy(g.scale).multiplyScalar(0.35 + 0.65 * u.uOpacity.value)
        u.uTime.value = now
        u.uColor.value.copy(rig.accent)
      }
    }
  })

  return (
    <>
      <points ref={points} geometry={trail.geometry} material={trail.material} frustumCulled={false} visible={false} />
      {withCone && (
        <group ref={cone} visible={false}>
          <mesh geometry={beam.geometry} material={beam.material} position-z={LENS_Z} frustumCulled={false} renderOrder={2} />
        </group>
      )}
    </>
  )
}
