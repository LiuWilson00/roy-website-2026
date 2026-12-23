/**
 * 航標（glb）：菱形核心＋三圈籠架＋刻度環。引擎會掛 7 次（每段經歷一顆）。
 * `double`：長期合作那顆的雙環造型（DESIGN.md §4.2）。引擎的 BodyProps 沒有這個欄位，
 * 所以引擎掛的 7 顆都是單環；要雙環的由 trail 區的 Scene 自己多掛一顆 <Beacon double />，或疊一個環。
 */
import { useEffect, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { BodyProps } from '../../content'
import type { HullOptions } from '../lib/hull'
import { useBodyModel } from '../lib/kit'

const HULL: Record<string, HullOptions> = { Frame: { cell: 0.24, metalness: 0.8, roughness: 0.34, envIntensity: 1.2 } }

let mounted = 0

export default function Beacon({ accent, proximity, focused, double = false }: BodyProps & { double?: boolean }) {
  const model = useBodyModel('beacon', accent, HULL)
  // 每顆的相位錯開，7 顆不會同步閃
  const phase = useMemo(() => (mounted++ % 7) * 0.9, [])
  const parts = useMemo(
    () => ({ core: model.node('Core'), frame: model.node('Frame'), ring: model.node('Ring'), outer: model.node('RingOuter') }),
    [model],
  )
  useEffect(() => {
    if (parts.outer) parts.outer.visible = double
  }, [parts, double])
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime + phase
    const near = proximity.current
    if (parts.ring) parts.ring.rotation.y += dt * 0.5
    if (parts.outer) parts.outer.rotation.y -= dt * 0.25
    if (parts.frame) {
      parts.frame.rotation.y += dt * 0.15
      parts.frame.rotation.x = Math.sin(t * 0.3) * 0.2
    }
    if (parts.core) parts.core.rotation.y -= dt * 0.8
    // 相機經過（proximity 高）就亮起來
    const pulse = 0.6 + 0.4 * Math.sin(t * 2.2)
    for (const m of model.glows) m.emissiveIntensity = (m.name === 'GlowCore' ? 0.9 + 1.5 * near : 0.6 + 0.9 * near) * pulse * (focused ? 1.15 : 1)
  })
  return <primitive object={model.root} />
}
