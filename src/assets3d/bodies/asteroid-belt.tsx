/**
 * 小行星帶：4 種石塊 instancing。引擎只掛 1 次、外層縮放 14；帶狀範圍跟引擎的 placeholder 一樣
 * （x ±1.7、y ±0.25、z ±1.1），數量 high 400／mid 150。個別專案的小行星（可 hover）由 belt 區的 Scene 畫（../lib/rocks）。
 */
import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, Matrix4, MeshStandardMaterial, Quaternion, Vector3, type Group, type InstancedMesh } from 'three'
import type { BodyProps } from '../../content'
import { useRocks } from '../lib/rocks'

const COUNT = { high: 400, mid: 150, low: 0 } as const
const VARIANTS = 4

function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

export default function AsteroidBelt({ tier, accent }: BodyProps) {
  const rocks = useRocks()
  const group = useRef<Group | null>(null)
  const meshes = useRef<(InstancedMesh | null)[]>([])
  const per = Math.ceil(COUNT[tier] / VARIANTS)
  const material = useMemo(
    () => new MeshStandardMaterial({ color: new Color('#8c7f6a').lerp(new Color(accent), 0.35), roughness: 0.95, metalness: 0.05, flatShading: true }),
    [accent],
  )
  useLayoutEffect(() => {
    const rand = seeded(5)
    const m = new Matrix4()
    const q = new Quaternion()
    const p = new Vector3()
    const s = new Vector3()
    const axis = new Vector3()
    const tint = new Color()
    for (let v = 0; v < VARIANTS; v++) {
      const mesh = meshes.current[v]
      const rock = rocks[v]
      if (!mesh || !rock) continue
      for (let i = 0; i < per; i++) {
        // 中間密、上下薄的一條帶
        const y = (rand() + rand() + rand() - 1.5) * 0.22
        p.set((rand() - 0.5) * 3.4, y, (rand() - 0.5) * 2.2)
        q.setFromAxisAngle(axis.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(), rand() * Math.PI * 2)
        const k = 0.012 + Math.pow(rand(), 3) * 0.05
        s.set(k, k, k)
        mesh.setMatrixAt(i, m.compose(p, q, s).multiply(rock.base))
        // 明暗不一，少數帶一點強調色
        const shade = 0.55 + rand() * 0.6
        mesh.setColorAt(i, tint.setScalar(shade))
      }
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }, [rocks, per])
  useFrame((_, dt) => {
    if (group.current) group.current.rotation.y += dt * 0.008
  })
  if (per === 0) return null
  return (
    <group ref={group}>
      {rocks.slice(0, VARIANTS).map((rock, v) => (
        <instancedMesh
          key={v}
          ref={(el) => {
            meshes.current[v] = el
          }}
          args={[rock.geometry, material, per]}
          frustumCulled={false}
        />
      ))}
    </group>
  )
}
