/**
 * 小行星的石塊網格（public/models/bodies/asteroids.glb：Rock0–Rock3 低面數、Rock4 高一階）。
 * 給 asteroid-belt 元件與 belt 區的 Scene（MW-6：一顆小行星＝一個舊專案）共用。
 */
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import type { BufferGeometry, Matrix4, Mesh } from 'three'
import { bodyModelPath } from './kit'

export interface Rock {
  geometry: BufferGeometry
  /** 壓縮（量化）後幾何要乘的矩陣：instance 的矩陣要寫成 `instanceMatrix × base`；單顆 mesh 就把它設成子節點的 matrix */
  base: Matrix4
}

export const ROCK_COUNT = 5

export function useRocks(): Rock[] {
  const { scene } = useGLTF(bodyModelPath('asteroids'), false, true)
  return useMemo(() => {
    const rocks: Rock[] = []
    for (let i = 0; i < ROCK_COUNT; i++) {
      const mesh = scene.getObjectByName(`Rock${i}`) as Mesh | undefined
      if (!mesh?.isMesh) continue
      mesh.updateMatrix()
      rocks.push({ geometry: mesh.geometry, base: mesh.matrix.clone() })
    }
    return rocks
  }, [scene])
}
