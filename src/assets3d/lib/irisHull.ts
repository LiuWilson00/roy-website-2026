/**
 * IRIS（與換裝零件）的船殼：白色陶瓷塗裝＋深色金屬＋像鏡頭的玻璃（MW-31 追加）。
 * 材質名稱不變——塗裝（IrisLook）照名稱改顏色與粗糙度，發光件由 Guide.tsx 每幀調亮度。
 */
import type { Mesh, MeshStandardMaterial, Object3D } from 'three'
import { applyHull, hullEnabled, type HullOptions } from './hull'

const IRIS: Record<string, HullOptions> = {
  Hull: { cell: 0.24, polar: 'z', metalness: 0.3, roughness: 0.3, envIntensity: 0.95, amount: 0.65 },
  Nacelle: { cell: 0.14, metalness: 0.8, roughness: 0.32, envIntensity: 1.15, amount: 0.8 },
  Gunmetal: { cell: 0.12, metalness: 0.85, roughness: 0.34, envIntensity: 1.5, amount: 0.6 },
  Wing: { cell: 0.075, metalness: 0.7, roughness: 0.2, envIntensity: 1.6, amount: 0.8 },
  Lens: { cell: 1, metalness: 0, roughness: 0.04, envIntensity: 2.2, amount: 0 },
}

/** 整棵 clone 共用的 glb 材質換成套好船殼的（同一份材質、不同縮放的網格各一份）。做過就跳過 */
export function plateIris(root: Object3D): void {
  const on = hullEnabled()
  const done = new Map<string, MeshStandardMaterial>()
  root.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh) return
    const src = (mesh.userData.rawMaterial ??= mesh.material) as MeshStandardMaterial
    if (!on || !src.isMeshStandardMaterial) {
      mesh.material = src
      return
    }
    const glow = src.name === 'LensRing' || src.name === 'Stripe' || src.name.startsWith('Glow') || src.name.startsWith('Thruster')
    if (!glow && !IRIS[src.name]) return
    const key = `${src.uuid}:${glow ? '' : mesh.scale.x}`
    let mat = done.get(key)
    if (!mat) {
      mat = src.clone()
      applyHull(mat, glow ? { cell: 1, glow: true } : { ...IRIS[src.name], scale: mesh.scale.x })
      done.set(key, mat)
    }
    mesh.material = mat
  })
}
