/** 訊號站（glb）：碟型天線擺動並發出脈衝、泊位的對接環面向來船（+Z）。 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { BodyProps } from '../../content'
import { SIGNAL_YAW } from '../../engine/galaxy'
import type { HullOptions } from '../lib/hull'
import { useBodyModel } from '../lib/kit'

/** 塗裝的艙體、偏亮的碟盤（放射狀接縫）、深色金屬桁架、會反光的太陽能板 */
const HULL: Record<string, HullOptions> = {
  StationHull: { cell: 0.17, polar: 'y', metalness: 0.45, roughness: 0.46, envIntensity: 0.9 },
  Dish: { cell: 0.13, polar: 'y', split: 16, metalness: 0.5, roughness: 0.4, envIntensity: 0.85 },
  StationDark: { cell: 0.12, metalness: 0.85, roughness: 0.36, envIntensity: 1.3 },
  StationPanel: { cell: 0.085, metalness: 0.7, roughness: 0.2, envIntensity: 1.6, amount: 0.8 },
}

export default function SignalStation({ accent, proximity, focused }: BodyProps) {
  const model = useBodyModel('signal-station', accent, HULL)
  const parts = useMemo(() => {
    const joint = model.node('DishJoint')
    return { joint, baseX: joint?.rotation.x ?? 0, baseY: joint?.rotation.y ?? 0 }
  }, [model])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    // 站體不轉：泊位有船在靠（life/scene/berth.ts）
    model.root.rotation.y = SIGNAL_YAW
    if (parts.joint) {
      parts.joint.rotation.x = parts.baseX + Math.sin(t * 0.35) * 0.12
      parts.joint.rotation.y = parts.baseY + Math.sin(t * 0.22) * 0.3
    }
    // 天線每 2.4 秒發一道脈衝；靠近、成為焦點時整站更亮
    const beat = Math.pow(Math.max(0, Math.sin(t * (Math.PI / 1.2))), 8)
    for (const m of model.glows) {
      const dish = m.name === 'GlowDish'
      m.emissiveIntensity = (dish ? 1.4 + 4 * beat : 1.1 + 0.3 * Math.sin(t * 1.1)) * (0.6 + 0.4 * proximity.current) * (focused ? 1.2 : 1)
    }
  })
  return <primitive object={model.root} />
}

