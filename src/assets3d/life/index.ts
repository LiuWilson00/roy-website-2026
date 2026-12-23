/**
 * 生態資產（MW-20，LIFE.md §3）：四個 glb pack 的清單與載入工具。只能從 lazy 的 3D chunk import（這個檔 import three）。
 *
 *   public/models/life/ships.glb       Hauler／Scout／Tender／Ark（各有 _LOD1）＋PadTug
 *   public/models/life/creatures.glb   Whale／Jelly（各有 _LOD1）＋Pip
 *   public/models/life/locals.glb      SurveyDrone／SyncShuttle／LanternFerry／RingButler／LedgerFreighter／ExhibitBuoy／RockMiner／DockHand
 *   public/models/life/iris-parts.glb  12 個 IRIS 零件（Part_<slot>_<id>；thruster／wing 再加 _L／_R）
 *   public/models/life/cards/<kind>.webp  收集冊圖 ×19（256²、透明底）
 *
 * 實際的數字（大小、三角面、clip 長度）在 ./manifest.ts（`node tools/blender/check.mjs --manifest` 產生）。
 *
 * ## 居民的模型怎麼用
 * 每個居民是一個**空的根節點** `<Node>`，底下 `<Node>_Rig` → 樞紐 → 葉子網格；clip 名稱 `<Node>.<clip>`，只動 Rig 與樞紐，
 * 不動根節點（位置、朝向、縮放留給程式）。機頭朝 −Z、+Y 上（水母往 +Y 漂）。
 * 材質只有 `Life`／`LifeGlass`，**顏色全在頂點色**：rgb＝底色，a＝0 的是發光件（rgb 是預設發光色）。所以要用這裡的
 * `lifeMaterial()` 畫（它把發光件變成 emissive，並可以換成區域強調色）；直接用 glb 帶的材質只會看到不發光的色塊。
 *
 * - 單獨一隻、要播 clip：`useLifeModel('Whale', { accent })` → `{ root, clips, material }`，自己開 AnimationMixer(root)。
 * - instancing（一種一個 draw call）：`lifeGeometry(node)` 把那個節點底下的網格烤成一個 BufferGeometry，
 *   配 `lifeMaterial()` 丟進 InstancedMesh。遠景用 `<Node>_LOD1`。動作用程式算（clip 不能用在 instancing 上）。
 */
import { useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { BufferAttribute, BufferGeometry, Color, Matrix3, Matrix4, MeshStandardMaterial, Vector3, type AnimationClip, type Mesh, type Object3D } from 'three'
import type { PartSlot } from '../../life/types'
import { GLOW_CORE, HULL_CELL, HULL_ROUND, hullEnabled, hullKey, injectHull, tuneHull, type HullOptions } from '../lib/hull'
import { LIFE_MANIFEST } from './manifest'

export { LIFE_MANIFEST }
export type LifePack = keyof typeof LIFE_MANIFEST.packs
export type LifeNode = keyof typeof LIFE_MANIFEST.nodes
export type LifePartNode = keyof typeof LIFE_MANIFEST.parts

export const lifePackUrl = (pack: LifePack): string => LIFE_MANIFEST.packs[pack].url
export const lifeCardUrl = (kind: string): string => `/models/life/cards/${kind}.webp`

/** 載入一個 pack（Meshopt）。scene 是 drei 快取共用的那一份：要掛進場景請 clone，不要直接改它。 */
export function useLifePack(pack: LifePack): { scene: Object3D; animations: AnimationClip[] } {
  const { scene, animations } = useGLTF(lifePackUrl(pack), false, true)
  return { scene, animations }
}

/** 先抓檔（LIFE.md §3.1 的載入時機由呼叫的人決定）。 */
export const preloadLifePack = (pack: LifePack): void => useGLTF.preload(lifePackUrl(pack), false, true)

/* ───────────────────────── 材質 ───────────────────────── */

export interface LifeMaterialOptions {
  /** 發光件的顏色（區域強調色）。不給＝用模型自己的預設發光色（頂點色） */
  accent?: string
  /** 發光強度（預設 1.6；遠景請壓到 ≤ 0.5，不過 Bloom 門檻） */
  strength?: number
  /** 半透明件（LifeGlass；烤成 instancing 幾何後是頂點色 a≈0.5 的面）的不透明度。給了材質就會是 transparent */
  glass?: number
  /** MW-25 輪廓光：掠射角的邊緣亮一圈（底色與發光色各半），深色背景上才看得出形狀。預設 0.35；0＝關 */
  rim?: number
  /**
   * MW-25 生物用（instancing 的水母）：y < 0 的頂點（觸鬚、口腕）照時間左右擺，幅度＝世界單位；發光件跟著呼吸（±pulse）。
   * 每一隻的相位從 instance 的位置來。時間讀 `lifeTime.value`（場景每幀寫一次）。
   */
  sway?: number
  pulse?: number
  /**
   * MW-26 星鯨唱歌：帶編號的發光件（頂點色 a＝0.04＋0.03×i，i＝0…5，見 tools/blender/life/kit.py 的 glow_id）
   * 照 `sing.value`（唱歌進度 0…1，其餘時間 −1）由第 0 組到第 5 組依序亮，額外亮度＝`singGain.value`。
   */
  sing?: boolean
  /** MW-31 船殼（鋼板接縫、反射；見 lib/hull.ts）：居民的節點名稱（查 HULL_CELL；LOD1、生物不套）或直接給參數 */
  hull?: string | HullOptions
}

export interface LifeUniforms {
  glow: { value: Color }
  /** 0＝用頂點色當發光色，1＝全部換成 glow */
  tint: { value: number }
  strength: { value: number }
  glass: { value: number }
  rim: { value: number }
  sway: { value: number }
  pulse: { value: number }
  sing: { value: number }
  singGain: { value: number }
}

export type LifeMaterial = MeshStandardMaterial & { userData: { life: LifeUniforms } }

/** 居民材質共用的時間（秒）：場景的 useFrame 每幀寫一次；只有 sway／pulse 的材質會讀 */
export const lifeTime = { value: 0 }

/**
 * 居民的材質：MeshStandardMaterial＋頂點色，另外讀頂點色的 alpha 當遮罩（a < 0.25＝發光件、0.25–0.75＝半透明件）。
 * 每幀要改亮度／顏色：直接改 `material.userData.life.strength.value`、`.glow.value.set(…)`，不用重編 shader。
 * instanceColor 照常可用（會乘在底色與預設發光色上）。
 */
export function lifeMaterial(opts: LifeMaterialOptions = {}, shared?: LifeUniforms): LifeMaterial {
  const life: LifeUniforms = shared ?? {
    glow: { value: new Color(opts.accent ?? '#3DE8FF') },
    tint: { value: opts.accent ? 1 : 0 },
    strength: { value: opts.strength ?? 1.6 },
    glass: { value: opts.glass ?? 1 },
    rim: { value: opts.rim ?? 0.35 },
    sway: { value: opts.sway ?? 0 },
    pulse: { value: opts.pulse ?? 0 },
    sing: { value: -1 },
    singGain: { value: 0 },
  }
  const sing = !!opts.sing
  const alive = opts.sway != null || opts.pulse != null
  const mat = new MeshStandardMaterial({ vertexColors: true, metalness: 0.15, roughness: 0.5 }) as LifeMaterial
  const hull = hullOf(opts.hull)
  if (hull) tuneHull(mat, hull)
  if (opts.glass != null) {
    mat.transparent = true
    mat.depthWrite = false
  }
  mat.name = 'Life'
  mat.userData.life = life
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uLifeGlow = life.glow
    shader.uniforms.uLifeTint = life.tint
    shader.uniforms.uLifeStrength = life.strength
    shader.uniforms.uLifeGlass = life.glass
    shader.uniforms.uLifeRim = life.rim
    shader.uniforms.uLifeSway = life.sway
    shader.uniforms.uLifePulse = life.pulse
    shader.uniforms.uLifeTime = lifeTime
    shader.uniforms.uLifeSing = life.sing
    shader.uniforms.uLifeSingGain = life.singGain
    if (hull) injectHull(shader, hull)
    if (alive) {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uLifeSway;\nuniform float uLifeTime;\nvarying float vLifePhase;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
  float lifePhase = 0.0;
#ifdef USE_INSTANCING
  lifePhase = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z * 2.3;
#endif
  vLifePhase = lifePhase;
  float lifeHang = smoothstep( 0.0, -0.55, position.y );
  float lifeWave = uLifeTime * 1.6 + position.y * 6.0 + lifePhase;
  transformed.x += sin( lifeWave ) * uLifeSway * lifeHang;
  transformed.z += cos( lifeWave * 0.83 + 1.3 ) * uLifeSway * lifeHang;`,
        )
    }
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform vec3 uLifeGlow;
uniform float uLifeTint;
uniform float uLifeStrength;
uniform float uLifeGlass;
uniform float uLifeRim;
${hull ? GLOW_CORE : ''}
${alive ? 'uniform float uLifePulse;\nuniform float uLifeTime;\nvarying float vLifePhase;' : ''}
${sing ? 'uniform float uLifeSing;\nuniform float uLifeSingGain;' : ''}
float lifeGlow = 0.0;
vec3 lifeBase = vec3( 1.0 );`,
      )
      .replace(
        '#include <color_fragment>',
        `#if defined( USE_COLOR_ALPHA )
  lifeGlow = 1.0 - step( 0.25, vColor.a );
  lifeBase = vColor.rgb;
  diffuseColor.rgb *= vColor.rgb * mix( 1.0, 0.06, lifeGlow );
  diffuseColor.a *= mix( 1.0, uLifeGlass, step( 0.25, vColor.a ) * ( 1.0 - step( 0.75, vColor.a ) ) );
#elif defined( USE_COLOR )
  diffuseColor.rgb *= vColor.rgb;
  lifeBase = vColor.rgb;
#endif`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
#if defined( USE_COLOR_ALPHA )
  float lifeBreath = 1.0;
  ${alive ? 'lifeBreath += uLifePulse * sin( uLifeTime * 2.1 + vLifePhase );' : ''}
  float lifeBoost = 0.0;
  ${
    sing
      ? `float lifeLocal = uLifeSing * 1.6 - floor( ( vColor.a - 0.04 ) / 0.03 + 0.5 ) / 6.0 * 0.8;
  lifeBoost = step( 0.02, vColor.a ) * step( 0.0, lifeLocal ) * step( lifeLocal, 0.6 ) * sin( lifeLocal / 0.6 * PI ) * uLifeSingGain;`
      : ''
  }
  totalEmissiveRadiance += mix( vColor.rgb, uLifeGlow, uLifeTint ) * lifeGlow * ( uLifeStrength * lifeBreath + lifeBoost );
#endif
  ${hull ? 'totalEmissiveRadiance = mix( totalEmissiveRadiance, hullGlowCore( totalEmissiveRadiance, clamp( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 0.0, 1.0 ) ), lifeGlow );' : ''}
  float lifeFresnel = pow( 1.0 - clamp( abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 0.0, 1.0 ), 2.6 );
  totalEmissiveRadiance += mix( lifeBase, uLifeGlow, 0.5 ) * lifeFresnel * uLifeRim * ( 1.0 - lifeGlow ) * diffuseColor.a;`,
      )
  }
  mat.customProgramCacheKey = () => `life-v3${alive ? '-alive' : ''}${sing ? '-sing' : ''}${hull ? `-${hullKey(hull)}` : ''}`
  return mat
}

/** 居民的船殼參數：塗裝過的金屬；表上沒有的（生物、LOD）與 low tier 回 null */
function hullOf(hull: LifeMaterialOptions['hull']): HullOptions | null {
  if (!hull || !hullEnabled()) return null
  if (typeof hull !== 'string') return hull
  return HULL_CELL[hull] ? { cell: HULL_CELL[hull], polar: HULL_ROUND.has(hull) ? 'z' : undefined, glass: true, metalness: 0.5, roughness: 0.42, envIntensity: 1 } : null
}

export const setLifeAccent = (mat: LifeMaterial, accent: string | null): void => {
  if (accent) mat.userData.life.glow.value.set(accent)
  mat.userData.life.tint.value = accent ? 1 : 0
}

/* ───────────────────────── 單獨一隻（可以播 clip） ───────────────────────── */

export interface LifeModel {
  /** 這個元件自己的一份（clone）；根節點的 position／quaternion／scale 隨你擺 */
  root: Object3D
  /** 這個節點的 clip（名稱 `<Node>.<clip>`）：new AnimationMixer(root).clipAction(clip) */
  clips: AnimationClip[]
  material: LifeMaterial
  /** 半透明件（水母傘蓋）的材質；沒有半透明件的是 null */
  glass: LifeMaterial | null
  /** 這一隻用到的全部材質（套船殼時每種縮放一份）；淡入淡出、dispose 要整組一起 */
  mats: LifeMaterial[]
}

export function cloneLifeNode(scene: Object3D, animations: AnimationClip[], node: string, opts: LifeMaterialOptions = {}): LifeModel {
  const src = scene.getObjectByName(node)
  if (!src) throw new Error(`[life] pack 裡沒有節點 ${node}`)
  const root = src.clone(true)
  const material = lifeMaterial(opts)
  // 船殼的板塊大小要除掉每個網格自己的量化縮放：縮放不同的網格各一份材質，uniform（亮度、顏色）共用同一組
  const hull = hullOf(node)
  const byScale = new Map<number, LifeMaterial>()
  const plated = (scale: number): LifeMaterial => {
    let m = byScale.get(scale)
    if (!m) {
      m = lifeMaterial({ ...opts, hull: { ...hull!, scale } }, material.userData.life)
      byScale.set(scale, m)
    }
    return m
  }
  let glass: LifeMaterial | null = null
  root.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh) return
    if ((mesh.material as MeshStandardMaterial).name === 'LifeGlass') {
      glass ??= Object.assign(lifeMaterial(opts), { transparent: true, depthWrite: false, opacity: opts.glass ?? 0.5 })
      mesh.material = glass
      mesh.renderOrder = 1
    } else mesh.material = hull ? plated(mesh.scale.x) : material
  })
  return { root, clips: animations.filter((a) => a.name.startsWith(`${node}.`)), material, glass, mats: [...(hull ? byScale.values() : [material]), ...(glass ? [glass] : [])] }
}

/** 載入＋clone 一個居民。`node` 可以是 `Whale` 或 `Whale_LOD1`。用完記得 dispose material（元件卸載時）。 */
export function useLifeModel(node: LifeNode | `${LifeNode}_LOD1`, opts: LifeMaterialOptions = {}): LifeModel {
  const base = node.replace(/_LOD1$/, '') as LifeNode
  const { scene, animations } = useLifePack(LIFE_MANIFEST.nodes[base].pack)
  const { accent, strength, glass, sing } = opts
  return useMemo(() => cloneLifeNode(scene, animations, node, { accent, strength, glass, sing }), [scene, animations, node, accent, strength, glass, sing])
}

/* ───────────────────────── instancing 用的幾何 ───────────────────────── */

/**
 * 把一個根節點底下所有網格烤成一個 BufferGeometry（位置在根節點的 local 空間、靜止姿勢），給 InstancedMesh 用。
 * 屬性：position／normal（Float32）、color（RGBA，a＝1 機身、0 發光、0.5 半透明）。配 `lifeMaterial()`。
 * glb 的頂點是量化過的整數＋節點上的還原變換，所以不能直接拿 mesh.geometry 去 instancing——一定要經過這個函式。
 */
export function lifeGeometry(scene: Object3D, node: string): BufferGeometry {
  const root = scene.getObjectByName(node)
  if (!root) throw new Error(`[life] pack 裡沒有節點 ${node}`)
  const position: number[] = []
  const normal: number[] = []
  const color: number[] = []
  const index: number[] = []
  const v = new Vector3()
  const toRoot = new Matrix4()
  const nm = new Matrix3()
  const chain = (o: Object3D): Matrix4 => (o === root ? new Matrix4() : chain(o.parent!).multiply(new Matrix4().compose(o.position, o.quaternion, o.scale)))
  root.traverse((o) => {
    const mesh = o as Mesh
    if (!mesh.isMesh) return
    toRoot.copy(chain(mesh))
    nm.getNormalMatrix(toRoot)
    const g = mesh.geometry
    const pos = g.attributes.position
    const nor = g.attributes.normal
    const col = g.attributes.color
    const isGlass = (mesh.material as MeshStandardMaterial).name === 'LifeGlass'
    const base = position.length / 3
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(toRoot)
      position.push(v.x, v.y, v.z)
      v.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize()
      normal.push(v.x, v.y, v.z)
      const a = col ? col.getW(i) : 1
      color.push(col ? col.getX(i) : 1, col ? col.getY(i) : 1, col ? col.getZ(i) : 1, a < 0.25 ? 0 : isGlass ? 0.5 : 1)
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index.push(base + g.index.getX(i))
    else for (let i = 0; i < pos.count; i++) index.push(base + i)
  })
  const out = new BufferGeometry()
  out.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  out.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  out.setAttribute('color', new BufferAttribute(new Float32Array(color), 4))
  out.setIndex(index)
  out.computeBoundingSphere()
  return out
}

/* ───────────────────────── IRIS 零件 ───────────────────────── */

/**
 * 每個槽掛在 iris.glb 的哪個樞紐底下、要把哪個原廠網格藏起來（LIFE.md §3.3）。
 * 成對的槽：mounts[0] 配 `<node>_L`、mounts[1] 配 `<node>_R`。charm 沒有原廠網格（hide 是空的）。
 */
export const PART_MOUNTS: Record<PartSlot, { mounts: readonly string[]; hide: readonly string[] }> = {
  thruster: { mounts: ['ThrusterLMount', 'ThrusterRMount'], hide: ['ThrusterL', 'ThrusterR'] },
  antenna: { mounts: ['AntennaPivot'], hide: ['Antenna'] },
  wing: { mounts: ['WingLPivot', 'WingRPivot'], hide: ['WingL', 'WingR'] },
  charm: { mounts: ['CharmMount'], hide: [] },
}

/** 零件在 iris-parts.glb 裡的節點名稱（`PARTS[].node` → 實際節點；成對的回兩個，順序同 PART_MOUNTS.mounts）。 */
export const partNodeNames = (node: string, paired: boolean): string[] => (paired ? [`${node}_L`, `${node}_R`] : [node])

/**
 * 最小的換裝參考實作（檢視頁用；MW-22 可以直接用或照著寫自己的）：
 * 把 `slot` 原廠的網格藏起來，把零件 clone 後掛到樞紐底下。回傳掛上去的節點（要換下一個時自己 removeFromParent）。
 * 零件節點自己的 position／scale 是 Meshopt 量化的還原變換，**不要重設**；要做縮放動畫請包一層 Group。
 * `node`＝null：還原原廠零件。
 */
export function mountPart(iris: Object3D, parts: Object3D, slot: PartSlot, node: string | null, paired: boolean): Object3D[] {
  const { mounts, hide } = PART_MOUNTS[slot]
  for (const name of hide) {
    const o = iris.getObjectByName(name)
    if (o) o.visible = node == null
  }
  if (node == null) return []
  return partNodeNames(node, paired).map((name, i) => {
    const src = parts.getObjectByName(name)
    const mount = iris.getObjectByName(mounts[i])
    if (!src || !mount) throw new Error(`[life] 找不到零件 ${name} 或掛點 ${mounts[i]}`)
    const part = src.clone(true)
    mount.add(part)
    return part
  })
}
