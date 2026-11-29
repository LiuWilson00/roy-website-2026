/**
 * 01 origin 的 3D 佈景（lazy chunk）：五顆衛星繞母星＝五個核心價值。
 * 目前展開的那顆轉到正面（面板與母星之間）、放大、套上 HUD 刻度環；IRIS 轉頭看它。可以直接點衛星。
 * 母星本體由引擎掛（assets3d/bodies/homeworld）；這裡只加衛星與軌道線。
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, Vector3, type Group } from 'three'
import { HudRing } from '../../assets3d/lib/kit'
import Moon from '../../assets3d/lib/Moon'
import { coreValues, getSector } from '../../content'
import { BODY_ANCHORS, guide, useTier } from '../../engine'
import { activeValue, moonRequest } from './store'

const def = getSector('origin')
const home = BODY_ANCHORS.homeworld
const COUNT = coreValues.length
const STEP = (Math.PI * 2) / COUNT
/** 軌道半徑（母星半徑的倍數）與軌道面的傾角 */
const ORBIT = home.radius * 1.52
const TILT: [number, number, number] = [0.3, 0, 0.12]
/** 「正面」的角度：朝相機、偏面板那一側（母星在右，所以是左前方） */
const FRONT = Math.PI * 0.95
/** 直式（手機）：母星在上半部正中央，正面＝正對相機、偏上（面板在下半部） */
const FRONT_PORTRAIT = Math.PI * 0.42
const SIZE = 0.5
const SIZE_ACTIVE = 0.92

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

export default function OriginScene() {
  const tier = useTier()
  const orbit = useRef<Group | null>(null)
  const moons = useRef<(Group | null)[]>([])
  const rings = useRef<(Group | null)[]>([])
  const mem = useMemo(() => ({ offset: 0, scale: coreValues.map(() => SIZE), ring: coreValues.map(() => 0), tmp: new Vector3() }), [])
  const proximity = useRef(1)
  const portrait = useThree((s) => s.size.width / s.size.height < 0.8)
  const front = portrait ? FRONT_PORTRAIT : FRONT

  // 換了一顆：IRIS 看它停下來的位置
  useEffect(() => {
    const look = (i: number) => {
      const g = orbit.current
      if (i < 0 || !g) return guide.focus(null)
      g.updateWorldMatrix(true, false)
      const p = g.localToWorld(mem.tmp.set(Math.cos(front) * ORBIT, 0, Math.sin(front) * ORBIT))
      guide.focus([p.x, p.y, p.z])
    }
    look(activeValue.value)
    const off = activeValue.subscribe(look)
    return () => {
      off()
      guide.focus(null)
      document.body.style.cursor = ''
    }
  }, [mem, front])

  useFrame((_, dt) => {
    const active = activeValue.value
    const k = 1 - Math.exp(-dt * 3.2)
    if (active >= 0) mem.offset += wrap(front - active * STEP - mem.offset) * k
    else mem.offset += dt * 0.06
    for (let i = 0; i < COUNT; i++) {
      const g = moons.current[i]
      if (!g) continue
      const a = mem.offset + i * STEP
      g.position.set(Math.cos(a) * ORBIT, 0, Math.sin(a) * ORBIT)
      mem.scale[i] += ((i === active ? SIZE_ACTIVE : SIZE) - mem.scale[i]) * k
      g.scale.setScalar(mem.scale[i])
      g.rotation.y += dt * 0.12
      const ring = rings.current[i]
      if (ring) {
        mem.ring[i] += ((i === active ? 1 : 0) - mem.ring[i]) * k
        ring.visible = mem.ring[i] > 0.02
        ring.scale.setScalar(0.6 + 0.4 * mem.ring[i])
      }
    }
  })

  if (tier === 'static') return null
  return (
    <group ref={orbit} position={home.pos} rotation={TILT}>
      {/* 軌道線 */}
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[ORBIT, 0.012, 6, 160]} />
        <meshBasicMaterial color={def.accent} transparent opacity={0.28} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      {coreValues.map((v, i) => (
        <group
          key={v.id}
          ref={(el) => {
            moons.current[i] = el
          }}
          onClick={(e) => {
            e.stopPropagation()
            moonRequest.set({ index: i, n: performance.now() })
          }}
          onPointerOver={(e) => {
            e.stopPropagation()
            document.body.style.cursor = 'pointer'
          }}
          onPointerOut={() => {
            document.body.style.cursor = ''
          }}
        >
          <Moon tier={tier} accent={def.accent} seed={i + 1} proximity={proximity} focused={false} />
          {tier !== 'low' && (
            <group
              ref={(el) => {
                rings.current[i] = el
              }}
              visible={false}
            >
              <HudRing inner={1.45} outer={1.8} color={def.accent} major={12} minor={60} dash={24} opacity={0.85} speed={0.25} tilt={[0.5, 0, 0.2]} />
            </group>
          )}
        </group>
      ))}
    </group>
  )
}
