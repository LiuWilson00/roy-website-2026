/**
 * 導引探測器 IRIS（DESIGN.md §4.6）：行為狀態機＋跟著相機的位置。
 * 模型：`GUIDE.model`（/models/guide/iris.glb，MW-4 產）有就載，沒有或載入失敗就用基本幾何體拼的 placeholder。
 * 兩者都照 `GUIDE.nodes` 的節點名稱（LensRing、Lens、ThrusterL／R…），程式直接操作那些節點。
 */
import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Matrix4, Quaternion, Vector3, type Group, type Mesh, type MeshBasicMaterial, type MeshStandardMaterial, type Object3D, type PerspectiveCamera } from 'three'
import { GUIDE } from '../../content'
import { anchorStore } from '../anchors'
import { BODY_ANCHORS } from '../galaxy'
import { DEFAULT_LOOK, guide, type GuideMode } from '../guide'
import { damp } from '../math'
import { voyage } from '../voyage'
import { isTouch } from '../tier'
import { cursorLean } from './guideFxMath'
import { guideClearance } from './clearance'
import { Precompile } from './Precompile'
import { portraitGuideY, rig, VOID_COLOR, type GlTier } from './shared'

const GuideGlb = lazy(() => import('./GuideGlb'))
// MW-14：尾跡＋掃描光錐，自己一個 chunk（low tier 不載）
const GuideFx = lazy(() => import('./GuideFx'))
// MW-22：外觀（塗裝、零件）套到模型上。外觀不是原廠、或開過機庫才載（iris-parts.glb 也是那時才抓）
const IrisLook = lazy(() => import('../../life/scene/iris/IrisLook'))

/** glb 在不在，null＝還在問（這時什麼都不畫：先畫 placeholder 要白白多編譯一組 shader）（dev server 對不存在的檔會回 index.html，所以要看 content-type） */
function useGuideModelAvailable(): boolean | null {
  const [ok, setOk] = useState<boolean | null>(null)
  useEffect(() => {
    let alive = true
    fetch(GUIDE.model, { method: 'HEAD' })
      .then((res) => {
        const type = res.headers.get('content-type') ?? ''
        if (alive) setOk(res.ok && !type.includes('text/html'))
      })
      .catch(() => alive && setOk(false))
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
/** 機庫姿勢：3/4 正面（模型 −Z 朝前，轉過來面對鏡頭再偏一點） */
const HANGAR_YAW = Math.PI - 0.48
const GLOW_KEYS = new Set(['LensRing', 'Lens'])
const THRUSTER_KEYS = new Set(['ThrusterL', 'ThrusterR'])
const TINT_KEYS = new Set(['Stripe', 'Antenna'])

/** IRIS 從中心到最遠處（機頭、噴口、翼尖）的世界長度（scale 0.44） */
const GUIDE_REACH = 0.85

export function Guide({ tier }: { tier: GlTier }) {
  const root = useRef<Group | null>(null)
  const model = useRef<Group | null>(null)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const invalidate = useThree((s) => s.invalidate)
  const dim = useRef<Mesh | null>(null)
  const [custom, setCustom] = useState(guide.state.look !== DEFAULT_LOOK || guide.state.hangar.open)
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
      parts: null as null | {
        ring: Object3D | undefined
        glows: MeshStandardMaterial[]
        thrusters: MeshStandardMaterial[]
        /** 只跟著換顏色、不調亮度的發光件（Stripe、Antenna、零件的 Glow*） */
        tints: MeshStandardMaterial[]
      },
      scale: 0.44,
      /** 前面有天體時拉近多少（clearance.ts；1＝不用讓） */
      room: 1,
      lookGlow: new Color('#3de8ff'),
      jet: new Color('#3de8ff'),
      yAxis: new Vector3(0, 1, 0),
      turn: new Quaternion(),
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
    // 外觀或機庫狀態變了：重新找發光件；主捲動鎖住時 frameloop 是 demand，要自己叫它畫
    const offGuide = guide.subscribe(() => {
      if (guide.state.look !== DEFAULT_LOOK || guide.state.hangar.open) setCustom(true)
      invalidate()
    })
    return () => {
      offGuide()
      offStation()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('keydown', wake)
      anchorStore.write('guide', 0, 0, 0, false)
    }
  }, [mem, invalidate])

  useFrame((_, dt) => {
    const g = root.current
    if (!g) return
    const v = voyage.state
    const now = performance.now() / 1000
    const speed = Math.abs(v.velocity)
    if (speed > 2) mem.activeAt = now
    const look = guide.state.look
    const hangar = guide.state.hangar
    if (hangar.open) {
      mem.activeAt = now
      // 機庫開著主捲動是鎖的（frameloop＝demand）：每幀要求下一幀（LIFE.md §4.4）
      invalidate()
    }

    // 狀態機
    let mode: GuideMode
    if (v.warp > 0.05) mode = 'boost'
    else if (speed > 6) mode = 'cruise'
    else if (v.station?.sectorId === 'signal') mode = 'dock'
    else if (v.station && now - mem.arrivedAt < 2.5) mode = 'scan'
    else if (now - mem.activeAt > 20) mode = 'sleep'
    else mode = 'idle'
    if (tier === 'low' && mode !== 'cruise') mode = 'idle'
    if (hangar.open) mode = 'idle'
    guide.setMode(mode)

    // 位置：相機前方、天體那一側的下方（面板在另一側）；直式移到右上角；曲速衝到中央領航
    const portrait = size.width / size.height < 0.8
    const d = mode === 'boost' ? 7 : 5
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * d
    const halfW = halfH * (size.width / size.height)
    const side = v.station?.bodyId ? BODY_ANCHORS[v.station.bodyId].side : 1
    if (hangar.open) mem.target.set(hangar.cx * halfW, hangar.cy * halfH, -d)
    else if (mode === 'boost') mem.target.set(0, -halfH * 0.18, -d)
    else if (portrait) mem.target.set(halfW * 0.62, halfH * portraitGuideY(size.width / size.height, v.sectorId === 'launch'), -d)
    // 訊號站：太空站的底部就在平常的位置，IRIS 停低一點，不疊在站體上（life/scene/residents/near.ts 有同一個數字）
    else mem.target.set(side * halfW * 0.6, -halfH * (mode === 'dock' ? 0.74 : 0.48), -d)
    const k = 1 - Math.exp(-dt * 2.4)
    mem.offset.lerp(mem.target, hangar.open ? 1 - Math.exp(-dt * 4) : k)
    mem.world.copy(mem.offset)
    camera.localToWorld(mem.world)
    // 前面有天體擋著就往鏡頭拉近、同比例縮小（畫面上看起來一樣，但不會插進星球裡）
    const room = hangar.open ? 1 : guideClearance(camera.position, mem.world, GUIDE_REACH)
    mem.room += (room - mem.room) * (1 - Math.exp(-dt * (room < mem.room ? 14 : 3)))
    mem.world.sub(camera.position).multiplyScalar(mem.room).add(camera.position)
    const bob = mode === 'sleep' ? 0.02 : 0.06
    g.position.copy(mem.world)
    g.position.y += Math.sin(now * ((Math.PI * 2) / 3)) * bob
    mem.scale = damp(mem.scale, hangar.open ? hangar.size * 2 * halfH : portrait ? 0.3 : 0.44, 0.22, dt)
    const base = mem.scale * mem.room
    // 伸展（睡醒）：身體往前後拉長再彈回來；立正：瞬間挺高一點
    const stretchT = (now - hangar.stretchAt) / 1.2
    const stretch = stretchT >= 0 && stretchT < 1 ? Math.sin(stretchT * Math.PI) : 0
    const saluteT = (now - hangar.saluteAt) / 1.4
    const salute = saluteT >= 0 && saluteT < 1 ? Math.min(1, saluteT * 8, (1 - saluteT) * 5) : 0
    g.scale.set(base * (1 - stretch * 0.1), base * (1 - stretch * 0.1 + salute * 0.08), base * (1 + v.warp * 1.4 + stretch * 0.32))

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
    // 機庫：站在轉盤上，yaw＝3/4 正面＋訪客拖的＋慢速來回擺；選到鎖住的選項會搖頭
    if (hangar.open) {
      if (!hangar.dragging) hangar.yaw = damp(hangar.yaw, hangar.rest, 0.3, dt)
      const settled = Math.max(0, 1 - Math.abs(hangar.yaw - hangar.rest) * 2)
      const sway = hangar.dragging ? 0 : Math.sin(now * ((Math.PI * 2) / 8)) * 0.3 * settled
      const st = now - hangar.shakeAt
      const shake = st < 0.5 ? Math.sin(st * Math.PI * 8) * 0.3 * (1 - st / 0.5) : 0
      hangar.shown = hangar.yaw + sway
      mem.q
        .copy(camera.quaternion)
        .multiply(mem.pitch.setFromAxisAngle(mem.xAxis, 0.16))
        .multiply(mem.turn.setFromAxisAngle(mem.yAxis, HANGAR_YAW + hangar.shown + shake))
    } else if ((hangar.hover || salute > 0) && mode !== 'cruise' && mode !== 'boost') {
      // 游標在 IRIS 按鈕上、或立正：看向訪客
      mem.q.setFromRotationMatrix(mem.m.lookAt(g.position, camera.position, mem.up))
    }
    g.quaternion.slerp(mem.q, 1 - Math.exp(-dt * (hangar.open || salute > 0 ? 12 : 4)))

    // 零件：虹膜環轉速＝情緒；推進器亮度跟速度；靠港變綠
    const inner = model.current
    if (inner && !mem.parts) {
      // 照材質名稱找（placeholder 的材質沒名字，用網格名稱）；換過零件的話原廠網格是藏起來的，找到的是現在裝著的
      const glows: MeshStandardMaterial[] = []
      const thrusters: MeshStandardMaterial[] = []
      const tints: MeshStandardMaterial[] = []
      inner.traverse((o) => {
        const mesh = o as Mesh
        if (!mesh.isMesh || !mesh.visible) return
        const m = mesh.material as MeshStandardMaterial
        if (!m?.emissive) return
        const key = m.name || mesh.name
        const list = GLOW_KEYS.has(key) ? glows : THRUSTER_KEYS.has(key) || key.startsWith('GlowThruster') ? thrusters : TINT_KEYS.has(key) || key.startsWith('Glow') ? tints : null
        if (list && !list.includes(m)) list.push(m)
      })
      if (inner.getObjectByName('Body')) mem.parts = { ring: inner.getObjectByName('LensRing'), glows, thrusters, tints }
    }
    const parts = mem.parts
    if (parts) {
      if (parts.ring) parts.ring.rotation.z += dt * RING_SPEED[mode] * (hangar.hover && !hangar.open ? 4 : 1)
      mem.lookGlow.set(look.glow)
      mem.glow.lerp(mode === 'dock' && !hangar.open ? SIGNAL : mem.lookGlow, hangar.open ? 1 - Math.exp(-dt * 8) : k)
      // 推進器：預設跟區域強調色（原本的行為）；選了尾跡顏色就用那個
      if (look.trail === 'rainbow') mem.jet.setHSL((now * 0.25) % 1, 1, 0.6)
      else if (look.trail) mem.jet.set(look.trail)
      else mem.jet.copy(rig.accent)
      const dimK = mode === 'sleep' ? 0.25 : 1
      // 換裝時發光件閃一下
      const pt = now - hangar.pulseAt
      const pulse = pt < 0.4 ? (1 - pt / 0.4) * 2.5 : 0
      for (const m of parts.glows) {
        m.emissive.copy(mem.glow)
        m.emissiveIntensity = damp(m.emissiveIntensity, (mode === 'scan' ? 2.6 : 1.4) * dimK + pulse, pulse > 0 ? 0.05 : 0.4, dt)
      }
      for (const m of parts.tints) m.emissive.copy(mem.glow)
      for (const m of parts.thrusters) {
        m.emissive.copy(mem.jet)
        m.emissiveIntensity = damp(m.emissiveIntensity, (0.3 + Math.min(1, speed / 60) * 3 + v.warp * 4 + (hangar.open ? 1.2 : 0)) * dimK, 0.3, dt)
      }
    }

    // 機庫的暗幕：一片面向相機的暗色面片，放在 IRIS 後面（場景變暗、IRIS 不變暗）
    const veil = dim.current
    if (veil) {
      const mat = veil.material as MeshBasicMaterial
      mat.opacity = damp(mat.opacity, hangar.open ? 0.68 : 0, 0.25, dt)
      veil.visible = mat.opacity > 0.01
      if (veil.visible) {
        veil.position.set(0, 0, -(d + 3.2))
        camera.localToWorld(veil.position)
        veil.quaternion.copy(camera.quaternion)
        veil.scale.set(halfW * 6, halfH * 6, 1)
        if (!hangar.open) invalidate()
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
      <mesh ref={dim} visible={false} renderOrder={10} frustumCulled={false}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={VOID_COLOR} transparent opacity={0} depthWrite={false} />
      </mesh>
      {custom && (
        <Suspense fallback={null}>
          <IrisLook
            model={model}
            onChange={() => {
              mem.parts = null
            }}
          />
        </Suspense>
      )}
      <group ref={root}>
        <group
          ref={(el) => {
            model.current = el
            mem.parts = null
          }}
        >
          {available === null ? null : available ? (
            <ModelBoundary fallback={placeholder}>
              <Suspense fallback={null}>
                {/* 船殼 shader 大，第一次來的訪客在畫面上編譯會卡近 1 秒：背景編好才出現 */}
                <Precompile tier={tier}>
                  <GuideGlb
                    tier={tier}
                    onReady={() => {
                      mem.parts = null
                    }}
                  />
                </Precompile>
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
