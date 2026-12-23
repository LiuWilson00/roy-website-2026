/** 發射平台（glb）：甲板、四座夾臂塔、發光的環與跑道燈。上表面在 y≈0，IRIS 從正上方起飛。 */
import { useFrame } from '@react-three/fiber'
import type { BodyProps } from '../../content'
import type { HullOptions } from '../lib/hull'
import { useBodyModel } from '../lib/kit'

const HULL: Record<string, HullOptions> = {
  Deck: { cell: 0.17, polar: 'y', metalness: 0.75, roughness: 0.5, envIntensity: 1.1 },
  Struct: { cell: 0.15, metalness: 0.7, roughness: 0.42, envIntensity: 1.2 },
}

export default function Launchpad({ accent, proximity }: BodyProps) {
  const model = useBodyModel('launchpad', accent, HULL)
  useFrame(({ clock }) => {
    // 跑道燈呼吸；相機離開（proximity 變小）時暗下來
    const k = 1.1 + 0.5 * Math.sin(clock.elapsedTime * 1.4)
    for (const m of model.glows) m.emissiveIntensity = k * (0.5 + 0.5 * proximity.current)
  })
  return <primitive object={model.root} />
}
