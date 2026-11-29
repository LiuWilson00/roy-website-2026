/**
 * 導引探測器 IRIS（DESIGN.md §4.6）：行為狀態機＋跟著相機的位置。
 * 模型：`GUIDE.model`（/models/guide/iris.glb，MW-4 產）有就載，沒有或載入失敗就用基本幾何體拼的 placeholder。
 * 兩者都照 `GUIDE.nodes` 的節點名稱（LensRing、Lens、ThrusterL／R…），程式直接操作那些節點。
 */
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Matrix4, Quaternion, Vector3, type Group, type Mesh, type MeshStandardMaterial, type Object3D, type PerspectiveCamera } from 'three'
import { GUIDE } from '../../content'
import { anchorStore } from '../anchors'
import { BODY_ANCHORS } from '../galaxy'
import { guide, type GuideMode } from '../guide'
import { damp } from '../math'
import { voyage } from '../voyage'
import { isTouch } from '../tier'
import { cursorLean } from './guideFxMath'
import { rig, type GlTier } from './shared'

const GuideGlb = lazy(() => import('./GuideGlb'))
// MW-14：尾跡＋掃描光錐，自己一個 chunk（low tier 不載）
const GuideFx = lazy(() => import('./GuideFx'))

/** glb 在不在（dev server 對不存在的檔會回 index.html，所以要看 content-type） */
function useGuideModelAvailable(): boolean {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let alive = true
    fetch(GUIDE.model, { method: 'HEAD' })
      .then((res) => {
        const type = res.headers.get('content-type') ?? ''
        if (alive && res.ok && !type.includes('text/html')) setOk(true)
      })
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [])
  return ok
}

class ModelBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.warn('[engine] IRIS 模型載入失敗，改用 placeholder', err)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/** 基本幾何體拼的探測器：身長約 1 單位、−Z 朝前，節點名稱與正式模型一致 */
function GuidePlaceholder() {
  return (
    <group>
      <mesh name="Body" scale={[0.3, 0.28, 0.46]}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color="#dfe5ee" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh name="LensRing" position={[0, 0, -0.4]}>
        <torusGeometry args={[0.17, 0.035, 10, 6]} />
        <meshStandardMaterial color="#3de8ff" emissive="#3de8ff" emissiveIntensity={1.6} />
      </mesh>
      <mesh name="Lens" position={[0, 0, -0.39]}>
        <sphereGeometry args={[0.13, 16, 12]} />
        <meshStandardMaterial color="#05080f" emissive="#3de8ff" emissiveIntensity={0.5} roughness={0.1} />
      </mesh>
      {(['ThrusterL', 'ThrusterR'] as const).map((name, i) => (
        <mesh key={name} name={name} position={[i === 0 ? -0.3 : 0.3, -0.04, 0.3]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.07, 0.1, 0.2, 12]} />
          <meshStandardMaterial color="#8894a8" emissive="#3de8ff" emissiveIntensity={0.4} />
        </mesh>
      ))}
      <mesh name="Antenna" position={[0, 0.36, 0.12]}>
        <cylinderGeometry args={[0.008, 0.008, 0.32, 6]} />
        <meshStandardMaterial color="#dfe5ee" emissive="#3de8ff" emissiveIntensity={0.3} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.42, 0.02, 0.05]} rotation-z={side * 0.25}>
          <boxGeometry args={[0.34, 0.012, 0.22]} />
          <meshStandardMaterial color="#aab4c6" roughness={0.5} metalness={0.4} />
        </mesh>
      ))}
    </group>
  )
}

const RING_SPEED: Record<GuideMode, number> = { idle: 0.6, cruise: 2.2, boost: 7, scan: 3.5, dock: 0.3, sleep: 0.1 }
const SIGNAL = new Color('#5cffb0')
const CYAN = new Color('#3de8ff')

export function Guide({ tier }: { tier: GlTier }) {
  const root = useRef<Group | null>(null)
  const model = useRef<Group | null>(null)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const available = useGuideModelAvailable()
  const mem = useMemo(
    () => ({
      offset: new Vector3(1.8, -0.9, -5),
      target: new Vector3(),
      world: new Vector3(),
      look: new Vector3(),
      q: new Quaternion(),
      m: new Matrix4(),
      up: new Vector3(0, 1, 0),
      pitch: new Quaternion(),
      xAxis: new Vector3(1, 0, 0),
      glow: new Color('#3de8ff'),
      fwd: new Vector3(),
      right: new Vector3(),
      camUp: new Vector3(),
      ndc: new Vector3(),
      /** 滑鼠位置（px）；還沒動過是 null。觸控裝置不追 */
      pointer: null as null | { x: number; y: number },
      arrivedAt: -10,
      activeAt: 0,
      parts: null as null | { ring: Object3D | undefined; glows: MeshStandardMaterial[]; thrusters: MeshStandardMaterial[] },
    }),
    [],
  )

  useEffect(() => {
    const now = () => performance.now() / 1000
    const offStation = voyage.onStation((s) => {
      if (s.station) mem.arrivedAt = now()
    })
    const wake = () => {
      mem.activeAt = now()
    }
    wake()
    const touch = isTouch()
    const onMove = (e: PointerEvent) => {
      wake()
      if (touch || e.pointerType !== 'mouse') return
      if (mem.pointer) {
        mem.pointer.x = e.clientX
        mem.pointer.y = e.clientY
      } else mem.pointer = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('keydown', wake)
    return () => {
      offStation()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('keydown', wake)
      anchorStore.write('guide', 0, 0, 0, false)
    }
  }, [mem])

  useFrame((_, dt) => {
    const g = root.current
    if (!g) return
    const v = voyage.state
    const now = performance.now() / 1000
    const speed = Math.abs(v.velocity)
    if (speed > 2) mem.activeAt = now

    // 狀態機
    let mode: GuideMode
    if (v.warp > 0.05) mode = 'boost'
    else if (speed > 6) mode = 'cruise'
    else if (v.station?.sectorId === 'signal') mode = 'dock'
    else if (v.station && now - mem.arrivedAt < 2.5) mode = 'scan'
    else if (now - mem.activeAt > 20) mode = 'sleep'
    else mode = 'idle'
    if (tier === 'low' && mode !== 'cruise') mode = 'idle'
    guide.setMode(mode)

    // 位置：相機前方、天體那一側的下方（面板在另一側）；直式移到右上角；曲速衝到中央領航
    const portrait = size.width / size.height < 0.8
    const d = mode === 'boost' ? 7 : 5
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * d
    const halfW = halfH * (size.width / size.height)
    const side = v.station?.bodyId ? BODY_ANCHORS[v.station.bodyId].side : 1
    if (mode === 'boost') mem.target.set(0, -halfH * 0.18, -d)
    else if (portrait) mem.target.set(halfW * 0.62, halfH * 0.66, -d)
    else mem.target.set(side * halfW * 0.6, -halfH * 0.48, -d)
    const k = 1 - Math.exp(-dt * 2.4)
    mem.offset.lerp(mem.target, k)
    mem.world.copy(mem.offset)
    camera.localToWorld(mem.world)
    const bob = mode === 'sleep' ? 0.02 : 0.06
    g.position.copy(mem.world)
    g.position.y += Math.sin(now * ((Math.PI * 2) / 3)) * bob
    const base = portrait ? 0.3 : 0.44
    g.scale.set(base, base, base * (1 + v.warp * 1.4))

    // 朝向：捲動中朝前進方向並前傾；停下來看重點（guide.focus 指定的 > 這一站的天體 > 訪客）
    const focus = guide.state.focus
    let hasLook = false
    if (mode !== 'cruise' && mode !== 'boost') {
      if (Array.isArray(focus)) {
        mem.look.set(focus[0], focus[1], focus[2])
        hasLook = true
      } else if (typeof focus === 'string') {
        const p = BODY_ANCHORS[focus as keyof typeof BODY_ANCHORS].pos
        mem.look.set(p[0], p[1], p[2])
        hasLook = true
      } else if (v.station?.sectorId === 'launch') {
        mem.look.copy(camera.position)
        hasLook = true
      } else if (v.station?.bodyId) {
        const p = BODY_ANCHORS[v.station.bodyId].pos
        mem.look.set(p[0], p[1], p[2])
        hasLook = true
      }
    }
    if (hasLook) {
      mem.q.setFromRotationMatrix(mem.m.lookAt(g.position, mem.look, mem.up))
    } else {
      const lean = Math.min(0.5, speed / 160) * Math.sign(v.velocity || 1)
      mem.q.copy(camera.quaternion).multiply(mem.pitch.setFromAxisAngle(mem.xAxis, -lean))
    }
    // look（MW-14）：桌機 idle 時頭微微偏向游標（在原本的朝向上加一點相機右／上方向的分量）
    if (mode === 'idle' && tier !== 'low' && mem.pointer) {
      mem.ndc.copy(g.position).project(camera)
      const dx = cursorLean((mem.pointer.x / size.width) * 2 - 1, mem.ndc.x)
      const dy = cursorLean(1 - (mem.pointer.y / size.height) * 2, mem.ndc.y, 0.35)
      mem.fwd.set(0, 0, -1).applyQuaternion(mem.q)
      mem.right.set(1, 0, 0).applyQuaternion(camera.quaternion)
      mem.camUp.set(0, 1, 0).applyQuaternion(camera.quaternion)
      mem.fwd.addScaledVector(mem.right, dx).addScaledVector(mem.camUp, dy).add(g.position)
      mem.q.setFromRotationMatrix(mem.m.lookAt(g.position, mem.fwd, mem.up))
    }
    g.quaternion.slerp(mem.q, 1 - Math.exp(-dt * 4))

    // 零件：虹膜環轉速＝情緒；推進器亮度跟速度；靠港變綠
    const inner = model.current
    if (inner && !mem.parts) {
      const mat = (name: string) => (inner.getObjectByName(name) as Mesh | undefined)?.material as MeshStandardMaterial | undefined
      const glows = [mat('LensRing'), mat('Lens')].filter((x): x is MeshStandardMaterial => !!x?.emissive)
      const thrusters = [mat('ThrusterL'), mat('ThrusterR')].filter((x): x is MeshStandardMaterial => !!x?.emissive)
      if (inner.getObjectByName('Body')) mem.parts = { ring: inner.getObjectByName('LensRing'), glows, thrusters }
    }
    const parts = mem.parts
    if (parts) {
      if (parts.ring) parts.ring.rotation.z += dt * RING_SPEED[mode]
      mem.glow.lerp(mode === 'dock' ? SIGNAL : CYAN, k)
      const dim = mode === 'sleep' ? 0.25 : 1
      for (const m of parts.glows) {
        m.emissive.copy(mem.glow)
        m.emissiveIntensity = damp(m.emissiveIntensity, (mode === 'scan' ? 2.6 : 1.4) * dim, 0.4, dt)
      }
      for (const m of parts.thrusters) {
        m.emissive.copy(rig.accent)
        m.emissiveIntensity = damp(m.emissiveIntensity, (0.3 + Math.min(1, speed / 60) * 3 + v.warp * 4) * dim, 0.3, dt)
      }
    }

    // 螢幕座標（對話泡泡用）
    mem.look.copy(g.position).project(camera)
    const x = (mem.look.x * 0.5 + 0.5) * size.width
    const y = (-mem.look.y * 0.5 + 0.5) * size.height
    anchorStore.write('guide', x, y, (base * 0.5 * size.height) / (2 * halfH), mem.look.z < 1)
  })

  const placeholder = <GuidePlaceholder />
  return (
    <>
      {tier !== 'low' && (
        <Suspense fallback={null}>
          <GuideFx tier={tier} root={root} model={model} />
        </Suspense>
      )}
      <group ref={root}>
        <group
          ref={(el) => {
            model.current = el
            mem.parts = null
          }}
        >
          {available ? (
            <ModelBoundary fallback={placeholder}>
              <Suspense fallback={placeholder}>
                <GuideGlb
                  onReady={() => {
                    mem.parts = null
                  }}
                />
              </Suspense>
            </ModelBoundary>
          ) : (
            placeholder
          )}
        </group>
      </group>
    </>
  )
}
