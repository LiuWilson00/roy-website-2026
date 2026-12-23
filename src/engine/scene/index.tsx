/**
 * 3D 層的入口（lazy chunk：three／R3F 只在這個資料夾底下 import）。
 * fixed 的 <canvas> 在最底層、aria-hidden；static tier 整層不存在。
 */
import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { SECTORS } from '../../content'
import { SectorContext } from '../hooks'
import { tierStore, useTier } from '../tier'
import type { SectorModule } from '../VoyageRoot'
import { voyage } from '../voyage'
import { Bodies } from './Bodies'
import { CameraRig } from './CameraRig'
import { Guide } from './Guide'
import { setHullTier } from '../../assets3d/lib/hull'
import { BASE_FOV, DPR_MAX, VOID_COLOR, type GlTier } from './shared'
import { Precompile } from './Precompile'
import { Sky } from './Sky'
import { Warp } from './Warp'
import { Starfield } from './Starfield'

const Effects = lazy(() => import('./Effects'))
// 宇宙居民（MW-21，LIFE.md §6.1）：自己一個 lazy chunk；MW-22／MW-23 的 3D 由它再往下掛
const LifeScene = lazy(() => import('../../life/scene'))

/** 開機序列跑完（不搶 LCP 那 1.6 秒）才去載居民 */
function Life({ tier }: { tier: GlTier }) {
  const [go, setGo] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setGo(true), 1800)
    return () => window.clearTimeout(id)
  }, [])
  return go ? (
    <Suspense fallback={null}>
      <LifeScene tier={tier} />
    </Suspense>
  ) : null
}

/** 執行中連續掉到 45fps 以下就降一級（只降不升；?tier= 鎖住時不動） */
function FpsGuard() {
  const [m] = useState(() => ({ acc: 0, frames: 0, low: 0, warmup: 2 }))
  useFrame((_, dt) => {
    if (tierStore.locked || voyage.state.locked) return
    m.acc += Math.min(dt, 0.25)
    m.frames++
    if (m.acc < 2) return
    const fps = m.frames / m.acc
    m.acc = 0
    m.frames = 0
    if (m.warmup > 0) {
      m.warmup--
      return
    }
    m.low = fps < 45 ? m.low + 1 : 0
    if (m.low >= 3) {
      m.low = 0
      m.warmup = 2
      tierStore.degrade()
    }
  })
  return null
}

/** 人造物共用的環境反射（MW-31）：要排在所有人造物前面，它們建材質時就要有 */
function HullEnvironment({ tier }: { tier: GlTier }) {
  const gl = useThree((s) => s.gl)
  const dispose = useMemo(() => setHullTier(gl, tier), [gl, tier])
  useEffect(() => dispose, [dispose])
  return null
}

/** 各區自己的 3D 佈景：只掛目前這一區與前後各一區 */
function SectorScenes({ sectors, tier }: { sectors: readonly SectorModule[]; tier: GlTier }) {
  const [index, setIndex] = useState(voyage.state.sectorIndex)
  useEffect(() => voyage.onSector((s) => setIndex(s.sectorIndex)), [])
  return (
    <>
      {sectors.map((mod) => {
        const i = SECTORS.findIndex((d) => d.id === mod.id)
        if (!mod.Scene || Math.abs(i - index) > 1) return null
        return (
          <SectorContext.Provider key={mod.id} value={mod.id}>
            <Suspense fallback={null}>
              <Precompile tier={tier}>
                <mod.Scene />
              </Precompile>
            </Suspense>
          </SectorContext.Provider>
        )
      })}
    </>
  )
}

export default function Scene({ sectors }: { sectors: readonly SectorModule[] }) {
  const tier = useTier() as GlTier
  const [hidden, setHidden] = useState(document.hidden)
  const [locked, setLocked] = useState(voyage.state.locked)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const onVisibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    const offLock = voyage.onLock((s) => setLocked(s.locked))
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      offLock()
    }
  }, [])

  return (
    <Canvas
      className={ready ? 'is-ready' : undefined}
      dpr={[1, DPR_MAX[tier]]}
      gl={{ antialias: tier !== 'low', alpha: false, powerPreference: 'high-performance' }}
      camera={{ fov: BASE_FOV, near: 0.1, far: 2600, position: [0, 0.5, 8.5] }}
      // 分頁不可見：停；case study 開著：只在需要時畫
      frameloop={hidden ? 'never' : locked ? 'demand' : 'always'}
      // canvas 在內容底下：事件從 #root 收，區域的 Scene 還是可以有 onClick／onPointerOver
      eventSource={document.getElementById('root') ?? undefined}
      eventPrefix="client"
      onCreated={() => setReady(true)}
    >
      <color attach="background" args={[VOID_COLOR]} />
      <HullEnvironment tier={tier} />
      <CameraRig tier={tier} />
      <Sky tier={tier} />
      <Starfield tier={tier} />
      <Precompile tier={tier}>
        <Warp tier={tier} />
      </Precompile>
      <Bodies tier={tier} />
      <Guide tier={tier} />
      <Life tier={tier} />
      <SectorScenes sectors={sectors} tier={tier} />
      {tier === 'high' && (
        <Suspense fallback={null}>
          <Effects />
        </Suspense>
      )}
      <FpsGuard />
    </Canvas>
  )
}
