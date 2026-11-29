/**
 * 02 trail 的 3D 佈景（lazy chunk）：
 * - 一條穿過所有航標的發光航跡線；已經飛過的那段比較亮
 * - 目前的航標外面一圈往外擴的脈衝環
 * - 第一顆（長期合作）多兩圈環，跟其他顆的單環區分
 * 航標本體由引擎掛（assets3d/bodies/beacon，每段經歷一顆）。
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, CatmullRomCurve3, DoubleSide, TubeGeometry, Vector3, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import { experience, getSector } from '../../content'
import { BEACONS, BODY_ANCHORS, useTier } from '../../engine'
import { activeBeacon } from './store'

const def = getSector('trail')
const RADIAL = 6
const SEGMENTS = 240
const beaconRadius = BODY_ANCHORS.beacon.radius
const longTermIndex = experience.findIndex((e) => e.period === 'long-term')

export default function TrailScene() {
  const tier = useTier()
  const camera = useThree((s) => s.camera)
  const lit = useRef<Mesh | null>(null)
  const pulse = useRef<Mesh | null>(null)
  const rings = useRef<Group | null>(null)
  const mem = useMemo(() => ({ frac: 0, at: -1, t: 0 }), [])

  const { geometry, litGeometry } = useMemo(() => {
    const pts = BEACONS.map((b) => new Vector3(b[0], b[1], b[2]))
    // 頭尾各延伸一段：從母星那邊接過來、往星雲那邊延伸出去
    const first = pts[0]
    const last = pts[pts.length - 1]
    const lead = new Vector3(first.x + 3, first.y - 0.6, first.z + 16)
    const tail = new Vector3(last.x * 0.4, last.y + 0.8, last.z - 18)
    const curve = new CatmullRomCurve3([lead, ...pts, tail], false, 'catmullrom', 0.5)
    return {
      geometry: new TubeGeometry(curve, SEGMENTS, 0.01, RADIAL, false),
      litGeometry: new TubeGeometry(curve, SEGMENTS, 0.022, RADIAL, false),
    }
  }, [])

  useEffect(
    () => () => {
      geometry.dispose()
      litGeometry.dispose()
    },
    [geometry, litGeometry],
  )

  useFrame((_, dt) => {
    const active = activeBeacon.value
    const n = BEACONS.length
    // 已飛過的比例（頭尾延伸段各佔一點）
    const target = active < 0 ? 0 : (active + 1) / (n + 1)
    mem.frac += (target - mem.frac) * (1 - Math.exp(-dt * 2.5))
    const total = SEGMENTS * RADIAL * 6
    litGeometry.setDrawRange(0, Math.floor((mem.frac * total) / (RADIAL * 6)) * RADIAL * 6)

    const p = pulse.current
    if (p) {
      p.visible = active >= 0
      if (active >= 0) {
        if (mem.at !== active) {
          mem.at = active
          mem.t = 0
        }
        const b = BEACONS[Math.min(active, n - 1)]
        p.position.set(b[0], b[1], b[2])
        p.quaternion.copy(camera.quaternion)
        mem.t = (mem.t + dt / 1.8) % 1
        const k = beaconRadius * (1.3 + mem.t * 1.7)
        p.scale.set(k, k, k)
        ;(p.material as MeshBasicMaterial).opacity = (1 - mem.t) * 0.8
      }
    }
    if (rings.current) {
      rings.current.rotation.y += dt * 0.3
      rings.current.rotation.x = Math.sin(performance.now() / 4000) * 0.4 + 0.6
    }
  })

  if (tier === 'static') return null
  const long = longTermIndex >= 0 ? BEACONS[Math.min(longTermIndex, BEACONS.length - 1)] : null
  return (
    <>
      <mesh geometry={geometry}>
        <meshBasicMaterial color={def.accent} transparent opacity={0.28} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={lit} geometry={litGeometry}>
        <meshBasicMaterial color={def.accent} transparent opacity={0.75} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh ref={pulse} visible={false}>
        <ringGeometry args={[0.94, 1, 64]} />
        <meshBasicMaterial color={def.accent} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      {long && (
        <group ref={rings} position={long} scale={beaconRadius}>
          {[1.55, 1.95].map((r, i) => (
            <mesh key={r} rotation-x={Math.PI / 2} rotation-z={i * 0.5}>
              <torusGeometry args={[r, 0.025, 6, 72]} />
              <meshBasicMaterial color={def.accent} transparent opacity={0.7 - i * 0.25} blending={AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
        </group>
      )}
    </>
  )
}
