/** 訊號站（glb）：居住環慢慢轉、碟型天線擺動並發出脈衝、泊位的對接環面向來船（+Z）。 */
import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { BodyProps } from '../../content'
import { useBodyModel } from '../lib/kit'

export default function SignalStation({ accent, proximity, focused }: BodyProps) {
  const model = useBodyModel('signal-station', accent)
  const parts = useMemo(() => {
    const joint = model.node('DishJoint')
    return { joint, baseX: joint?.rotation.x ?? 0, baseY: joint?.rotation.y ?? 0 }
  }, [model])
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    model.root.rotation.y = t * 0.05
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

