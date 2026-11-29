/** 發射平台（glb）：甲板、四座夾臂塔、發光的環與跑道燈。上表面在 y≈0，IRIS 從正上方起飛。 */
import { useFrame } from '@react-three/fiber'
import type { BodyProps } from '../../content'
import { useBodyModel } from '../lib/kit'

export default function Launchpad({ accent, proximity }: BodyProps) {
  const model = useBodyModel('launchpad', accent)
  useFrame(({ clock }) => {
    // 跑道燈呼吸；相機離開（proximity 變小）時暗下來
    const k = 1.1 + 0.5 * Math.sin(clock.elapsedTime * 1.4)
    for (const m of model.glows) m.emissiveIntensity = k * (0.5 + 0.5 * proximity.current)
  })
  return <primitive object={model.root} />
}
