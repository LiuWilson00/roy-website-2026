/**
 * 天體的錨點（DESIGN.md §8.5）：引擎管位置、縮放、出現時機、tier、proximity、螢幕座標；
 * 長相交給 MW-4 的 `src/assets3d/index.ts`（`bodies[BodyId]`）。沒有對應元件就畫 placeholder。
 */
import { Component, Suspense, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Matrix4, Quaternion, TextureLoader, Vector3, type Group, type InstancedMesh, type PerspectiveCamera, type Texture } from 'three'
import type { BodyId } from '../../content/schema'
import { POSTER_FRAME } from '../../assets3d'
import { SECTORS, bodyPoster, type BodyProps } from '../../content'
import { anchorStore } from '../anchors'
import { BEACONS, BODY_ANCHORS, bodyAccent } from '../galaxy'
import { useStation } from '../hooks'
import { clamp, seeded, smoothstep, type Vec3 } from '../math'
import { ASTEROID_COUNT, type GlTier } from './shared'

type BodyComponent = ComponentType<BodyProps>
type BodyMap = Partial<Record<BodyId, BodyComponent>>

// MW-4 的資產模組：檔案不存在時 glob 是空的，引擎就全部畫 placeholder
const assetModules = import.meta.glob<{ bodies?: BodyMap }>('../../assets3d/index.ts')

function useAssetBodies(): BodyMap {
  const [bodies, setBodies] = useState<BodyMap>({})
  useEffect(() => {
    let alive = true
    const load = Object.values(assetModules)[0]
    load?.()
      .then((mod) => {
        if (alive && mod.bodies) setBodies(mod.bodies)
      })
      .catch((err) => console.warn('[engine] assets3d 載入失敗，改用 placeholder', err))
    return () => {
      alive = false
    }
  }, [])
  return bodies
}

/** 資產元件壞掉（載入失敗、shader 編譯錯）時退回 placeholder，不讓整個場景掛掉 */
class AssetBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.warn('[engine] 天體元件錯誤，改用 placeholder', err)
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

// ───────────────────────── placeholder ─────────────────────────

function Spin({ speed = 0.08, children }: { speed?: number; children: ReactNode }) {
  const ref = useRef<Group | null>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * speed
  })
  return <group ref={ref}>{children}</group>
}

function PlanetPlaceholder({ accent, low }: { accent: string; low: boolean }) {
  return (
    <Spin>
      <mesh>
        <sphereGeometry args={[0.97, low ? 20 : 48, low ? 14 : 32]} />
        <meshStandardMaterial color="#0a0f1e" emissive={accent} emissiveIntensity={0.08} roughness={0.85} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[1, low ? 1 : 3]} />
        <meshBasicMaterial color={accent} wireframe transparent opacity={0.35} />
      </mesh>
    </Spin>
  )
}

function LaunchpadPlaceholder({ accent }: { accent: string }) {
  return (
    <group>
      <mesh>
        <cylinderGeometry args={[1, 1.15, 0.08, 64]} />
        <meshStandardMaterial color="#0a0f1e" roughness={1} metalness={0} />
      </mesh>
      {[0.55, 0.8, 1.02].map((r) => (
        <mesh key={r} rotation-x={Math.PI / 2} position-y={0.05}>
          <torusGeometry args={[r, 0.006, 6, 96]} />
          <meshBasicMaterial color={accent} transparent opacity={0.7} />
        </mesh>
      ))}
    </group>
  )
}

function BeaconPlaceholder({ accent, double }: { accent: string; double: boolean }) {
  return (
    <Spin speed={0.6}>
      <mesh>
        <octahedronGeometry args={[0.55, 0]} />
        <meshBasicMaterial color={accent} wireframe />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.18, 12, 12]} />
        <meshBasicMaterial color={accent} />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[1, 0.02, 6, 48]} />
        <meshBasicMaterial color={accent} transparent opacity={0.6} />
      </mesh>
      {double && (
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[1.35, 0.02, 6, 48]} />
          <meshBasicMaterial color={accent} transparent opacity={0.4} />
        </mesh>
      )}
    </Spin>
  )
}

function StationPlaceholder({ accent }: { accent: string }) {
  return (
    <Spin speed={0.12}>
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.22, 0.22, 1.5, 16]} />
        <meshStandardMaterial color="#c9d2e0" roughness={0.5} metalness={0.5} />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.8, 0.04, 8, 64]} />
        <meshStandardMaterial color="#8894a8" emissive={accent} emissiveIntensity={0.6} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <coneGeometry args={[0.38, 0.22, 24, 1, true]} />
        <meshStandardMaterial color="#c9d2e0" side={2} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.72, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshBasicMaterial color={accent} />
      </mesh>
    </Spin>
  )
}

function AsteroidsPlaceholder({ tier }: { tier: GlTier }) {
  const ref = useRef<InstancedMesh | null>(null)
  const count = ASTEROID_COUNT[tier]
  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const rand = seeded(5)
    const m = new Matrix4()
    const q = new Quaternion()
    const p = new Vector3()
    const s = new Vector3()
    const axis = new Vector3()
    for (let i = 0; i < count; i++) {
      p.set((rand() - 0.5) * 3.4, (rand() - 0.5) * 0.5, (rand() - 0.5) * 2.2)
      q.setFromAxisAngle(axis.set(rand(), rand(), rand()).normalize(), rand() * Math.PI * 2)
      const k = 0.012 + Math.pow(rand(), 3) * 0.05
      s.set(k * (0.7 + rand() * 0.6), k * (0.6 + rand() * 0.5), k)
      mesh.setMatrixAt(i, m.compose(p, q, s))
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [count])
  if (count === 0) return null
  return (
    <Spin speed={0.01}>
      <instancedMesh ref={ref} args={[undefined, undefined, count]} frustumCulled={false}>
        <dodecahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#b8a78a" roughness={1} flatShading />
      </instancedMesh>
    </Spin>
  )
}

function Placeholder({ bodyId, accent, tier, variant }: { bodyId: BodyId; accent: string; tier: GlTier; variant: number }) {
  if (bodyId === 'launchpad') return <LaunchpadPlaceholder accent={accent} />
  if (bodyId === 'beacon') return <BeaconPlaceholder accent={accent} double={variant === 0} />
  if (bodyId === 'signal-station') return <StationPlaceholder accent={accent} />
  if (bodyId === 'asteroid-belt') return <AsteroidsPlaceholder tier={tier} />
  if (bodyId === 'nebula') return null // 星雲的雲氣在 Sky.tsx；星座由區域的 Scene 畫
  return <PlanetPlaceholder accent={accent} low={tier === 'low'} />
}

/** low tier：海報圖貼在面向相機的面片上；圖還沒有就用最簡單的 placeholder */
function PosterBody({ bodyId, fallback }: { bodyId: BodyId; fallback: ReactNode }) {
  const [texture, setTexture] = useState<Texture | null>(null)
  useEffect(() => {
    let alive = true
    let loaded: Texture | null = null
    new TextureLoader().load(
      bodyPoster(bodyId),
      (t) => {
        loaded = t
        if (alive) setTexture(t)
        else t.dispose()
      },
      undefined,
      () => undefined, // 沒有圖：留在 placeholder
    )
    return () => {
      alive = false
      loaded?.dispose()
    }
  }, [bodyId])
  if (!texture) return fallback
  return (
    // 海報的取景半徑每顆不同（有環的比較大）：照 POSTER_FRAME 放大，才會跟 3D 版一樣大
    <sprite scale={2 * (POSTER_FRAME[bodyId] ?? 1.1)}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  )
}

// ───────────────────────── 錨點 ─────────────────────────

interface SlotProps {
  bodyId: BodyId
  pos: Vec3
  radius: number
  accent: string
  tier: GlTier
  Asset?: BodyComponent
  focused: boolean
  /** 要不要寫螢幕座標（同一個 BodyId 有多顆時只有第一顆寫） */
  anchor: boolean
  variant: number
}

/** 多遠以外不畫 */
const CULL = 300
/**
 * MW-31：作品星球與小行星帶只露出下一顆——再遠的不畫，免得一整串排在主角旁邊搶戲。
 * 在 near–far 之間從小長到原本的大小（邊飛邊長，看起來是從遠方浮現）。
 */
const REVEAL = { near: 58, far: 100 }
/** 剛掛上的天體先用看不見的大小畫幾幀：shader 在遠處編譯好，真的出現時不會頓 */
const WARM_FRAMES = 60
const HIDDEN_SCALE = 1e-4

function BodySlot({ bodyId, pos, radius, accent, tier, Asset, focused, anchor, variant }: SlotProps) {
  const group = useRef<Group | null>(null)
  const proximity = useRef(0)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const world = useMemo(() => new Vector3(pos[0], pos[1], pos[2]), [pos])
  const tmp = useMemo(() => new Vector3(), [])
  // 進到看得見的距離才掛元件（掛了就留著）：一開場只編譯前兩區的 shader、只抓前兩區的模型，
  // 作品星球、小行星帶、訊號站等飛近了才載（DESIGN.md §9.4；手機的主執行緒阻塞主要在這裡）
  const [mounted, setMounted] = useState(false)
  const warm = useRef(0)
  const lineup = bodyId.startsWith('planet-') || bodyId === 'asteroid-belt'

  useFrame(() => {
    const g = group.current
    if (!g) return
    const dist = camera.position.distanceTo(world)
    // low：只留目前這一站附近的天體
    const inRange = dist < (tier === 'low' ? 110 : CULL) + radius
    if (inRange && !mounted) setMounted(true)
    const reveal = lineup ? 1 - smoothstep(clamp((dist - radius - REVEAL.near) / (REVEAL.far - REVEAL.near))) : 1
    const visible = inRange && reveal > 0.01
    const warming = inRange && !visible && warm.current < WARM_FRAMES
    if (warming && mounted) warm.current++
    g.visible = visible || warming
    g.scale.setScalar(radius * (visible ? reveal : HIDDEN_SCALE))
    const near = radius * 4.6
    proximity.current = visible ? 1 - smoothstep(clamp((dist - near) / 90)) : 0
    if (!anchor) return
    tmp.copy(world).project(camera)
    const x = (tmp.x * 0.5 + 0.5) * size.width
    const y = (-tmp.y * 0.5 + 0.5) * size.height
    const r = (radius / Math.max(0.001, dist) / Math.tan((camera.fov * Math.PI) / 360)) * (size.height / 2)
    const onScreen = visible && tmp.z < 1 && x > -r && x < size.width + r && y > -r && y < size.height + r
    anchorStore.write(bodyId, x, y, r, onScreen)
  })

  const fallback = <Placeholder bodyId={bodyId} accent={accent} tier={tier} variant={variant} />
  return (
    <group ref={group} position={pos}>
      {!mounted ? null : tier === 'low' ? (
        <PosterBody bodyId={bodyId} fallback={fallback} />
      ) : Asset ? (
        <AssetBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <Asset tier={tier} accent={accent} proximity={proximity} focused={focused} />
          </Suspense>
        </AssetBoundary>
      ) : (
        fallback
      )}
    </group>
  )
}

export function Bodies({ tier }: { tier: GlTier }) {
  const assets = useAssetBodies()
  const station = useStation()
  const slots = useMemo(
    () =>
      SECTORS.flatMap((def) =>
        def.bodies.flatMap((bodyId) => {
          const a = BODY_ANCHORS[bodyId]
          const accent = bodyAccent(bodyId, def.accent)
          const positions: readonly Vec3[] = bodyId === 'beacon' ? BEACONS : [a.pos]
          return positions.map((pos, i) => ({ key: `${bodyId}-${i}`, bodyId, pos, radius: a.radius, accent, sectorId: def.id, variant: i }))
        }),
      ),
    [],
  )
  useEffect(() => () => anchorStore.clear(), [])
  return (
    <>
      {slots.map((s) => (
        <BodySlot
          key={s.key}
          bodyId={s.bodyId}
          pos={s.pos}
          radius={s.radius}
          accent={s.accent}
          tier={tier}
          Asset={assets[s.bodyId]}
          focused={station?.bodyId === s.bodyId || (station?.sectorId === s.sectorId && s.sectorId !== 'works')}
          anchor={s.variant === 0}
          variant={s.variant}
        />
      ))}
    </>
  )
}
