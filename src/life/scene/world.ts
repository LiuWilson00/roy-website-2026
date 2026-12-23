/**
 * 居民 3D 的共用骨架：Actor（一隻居民的每幀狀態）、Ctx（這一幀的環境）、System（一種居民的更新與繪製）。
 * 所有 System 在 ./index.tsx 的**同一個** useFrame 裡跑：update（算位置）→ 投影＋禁區＋淡入淡出 → commit（寫矩陣）。
 * 每幀不配置新物件：向量都是預先配置的。
 */
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  Points,
  Quaternion,
  ShaderMaterial,
  Vector3,
  type Material,
  type Object3D,
  type PerspectiveCamera,
} from 'three'
import type { Anchor } from '../residents/bridge'
import type { ResidentKind, ResidentLayer, SectorId } from '../types'
import { easeOut, pokeBump } from './behaviors'
import type { LiveTier } from './plan'

export interface Actor extends Anchor {
  layer: ResidentLayer
  pokeable: boolean
  seed: number
  pos: Vector3
  quat: Quaternion
  scale: number
  /** 非等比的形變（水母一張一縮） */
  stretch: Vector3
  /** 這一幀想要的可見度（還沒乘禁區與全域淡出） */
  want: number
  /** 世界空間的命中半徑（scale 之前） */
  hitR: number
  /** 到相機的距離 */
  depth: number
  /** 上次被點到的時間（ctx.t）；沒被點過是很久以前 */
  pokeT: number
  /** 近景事件的船在等回應：G 鍵優先選它 */
  priority: boolean
  /** 定點的居民（不是繞著星球轉的）：直式時搬進畫面上方的帶子（下方是抽屜） */
  lift: boolean
  /** 固定在場景裡的（平台上的車、泊位的船）：經過面板附近不縮小——面板的玻璃本來就蓋在上面 */
  fixed: boolean
  /** 各系統自己用的數字 */
  a: number
  b: number
  c: number
}

export function makeActor(kind: ResidentKind, layer: ResidentLayer, seed: number, hitR: number, pokeable = true): Actor {
  return {
    kind,
    layer,
    pokeable,
    seed,
    pos: new Vector3(),
    quat: new Quaternion(),
    scale: 1,
    stretch: new Vector3(1, 1, 1),
    want: 0,
    vis: 0,
    hitR,
    depth: 1e6,
    sx: 0,
    sy: 0,
    sr: 0,
    onScreen: false,
    pokeT: -1e6,
    priority: false,
    lift: false,
    fixed: false,
    a: 0,
    b: 0,
    c: 0,
  }
}

export interface Ctx {
  /** 累積的時間（秒；分頁不可見時不前進） */
  t: number
  dt: number
  camera: PerspectiveCamera
  width: number
  height: number
  /** canvas 的 device pixel ratio（gl_PointSize 是實體像素） */
  dpr: number
  portrait: boolean
  /** 天體在哪一側（面板在另一側） */
  side: 1 | -1
  hasStation: boolean
  sectorId: SectorId
  /** 到站多久了（秒）；換場中是很大的數 */
  sinceArrive: number
  /** 全域淡出：曲速、跳站、覆蓋層開著時 → 0 */
  fade: number
  tier: LiveTier
  touch: boolean
  /** 滑鼠／手指（px）。active：位置有效（滑鼠動過，或手指按著）且不在面板／按鈕上 */
  pointer: { x: number; y: number; active: boolean; speed: number }
  camRight: Vector3
  camUp: Vector3
  camFwd: Vector3
  /** 目前區域／星球的強調色（平滑過） */
  accent: Color
}

export interface System {
  actors: Actor[]
  /** 要掛進場景的東西 */
  objects: Object3D[]
  update(ctx: Ctx): void
  commit(ctx: Ctx): void
  onPoke?(actor: Actor, ctx: Ctx): void
  /** 游標停留／長按滿 3 秒之後，每次發 resident:hold 時 */
  onHold?(actor: Actor, ms: number, ctx: Ctx): void
  dispose(): void
}

/** 被點到的動作長度（秒）＝ dur.base */
export const POKE_DUR = 0.8

const M = new Matrix4()
const S = new Vector3()
const Q = new Quaternion()
const AX = new Vector3()
const LOOK = new Matrix4()
const UP = new Vector3(0, 1, 0)
const T = new Vector3()

/** 讓 −Z（機頭）朝向目標點 */
export function faceTo(actor: Actor, x: number, y: number, z: number): void {
  T.set(x, y, z)
  if (T.distanceToSquared(actor.pos) < 1e-10) return
  actor.quat.setFromRotationMatrix(LOOK.lookAt(actor.pos, T, UP))
}

/** 朝向用 slerp 慢慢轉過去（k＝這一幀轉多少） */
export function faceToSmooth(actor: Actor, x: number, y: number, z: number, k: number): void {
  T.set(x, y, z)
  if (T.distanceToSquared(actor.pos) < 1e-10) return
  Q.setFromRotationMatrix(LOOK.lookAt(actor.pos, T, UP))
  actor.quat.slerp(Q, Math.min(1, k))
}

/**
 * 一種居民一個 InstancedMesh（一個 draw call）。淡入淡出用縮放（instancing 沒有逐隻的 alpha）；
 * 被點到：彈一下＋繞 spin 軸轉一圈（y＝轉身鞠躬、z＝桶滾）。
 */
export class Flock implements System {
  actors: Actor[]
  objects: Object3D[]
  mesh: InstancedMesh
  spin: 'y' | 'z' | 'none'
  private mat: Material
  private geo: BufferGeometry

  constructor(geo: BufferGeometry, mat: Material, actors: Actor[], spin: 'y' | 'z' | 'none' = 'y') {
    this.geo = geo
    this.mat = mat
    this.actors = actors
    this.spin = spin
    this.mesh = new InstancedMesh(geo, mat, Math.max(1, actors.length))
    this.mesh.count = actors.length
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.visible = false
    this.objects = [this.mesh]
  }

  // 子類別覆寫
  update(_ctx: Ctx): void {}

  commit(ctx: Ctx): void {
    let any = false
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      const u = (ctx.t - a.pokeT) / POKE_DUR
      let k = a.scale * a.vis
      Q.copy(a.quat)
      if (u > 0 && u < 1) {
        k *= 1 + 0.45 * pokeBump(u)
        if (this.spin !== 'none') {
          AX.set(0, this.spin === 'y' ? 1 : 0, this.spin === 'z' ? 1 : 0)
          Q.multiply(LOOK_Q.setFromAxisAngle(AX, easeOut(u) * Math.PI * 2))
        }
      }
      if (k > 0.002) any = true
      S.copy(a.stretch).multiplyScalar(Math.max(k, 1e-5))
      this.mesh.setMatrixAt(i, M.compose(a.pos, Q, S))
    }
    this.mesh.visible = any
    if (any) this.mesh.instanceMatrix.needsUpdate = true
  }

  dispose(): void {
    this.geo.dispose()
    this.mat.dispose()
    this.mesh.dispose()
  }
}
const LOOK_Q = new Quaternion()

/* ───────────────────────── 發光點（螢游群、幽靈光點、節點信使） ───────────────────────── */

export interface GlowPoints {
  points: Points
  position: Float32Array
  /** rgb 已經乘上亮度（additive） */
  color: Float32Array
  /** 世界單位的直徑 */
  size: Float32Array
  flush(): void
  dispose(): void
}

/** 圓形、邊緣柔的發光點（不用貼圖）。位置／顏色／大小由 CPU 每幀寫 */
export function glowPoints(count: number): GlowPoints {
  const position = new Float32Array(count * 3)
  const color = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const geo = new BufferGeometry()
  const pos = new BufferAttribute(position, 3).setUsage(DynamicDrawUsage)
  const col = new BufferAttribute(color, 3).setUsage(DynamicDrawUsage)
  const siz = new BufferAttribute(size, 1).setUsage(DynamicDrawUsage)
  geo.setAttribute('position', pos)
  geo.setAttribute('color', col)
  geo.setAttribute('aSize', siz)
  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uScale: { value: 400 } },
    vertexShader: `
      attribute float aSize;
      attribute vec3 color;
      uniform float uScale;
      varying vec3 vColor;
      void main() {
        vColor = color;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = clamp(aSize * uScale / max(0.001, -mv.z), 0.0, 96.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      varying vec3 vColor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.0, d);
        gl_FragColor = vec4(vColor * a * a, 1.0);
      }`,
  })
  const points = new Points(geo, mat)
  points.frustumCulled = false
  return {
    points,
    position,
    color,
    size,
    flush() {
      pos.needsUpdate = true
      col.needsUpdate = true
      siz.needsUpdate = true
    },
    dispose() {
      geo.dispose()
      mat.dispose()
    },
  }
}

/** gl_PointSize 的換算：世界直徑 → px（每幀依畫面高度與 fov 設一次） */
export function setPointScale(p: GlowPoints, ctx: Ctx): void {
  ;(p.points.material as ShaderMaterial).uniforms.uScale.value = (ctx.height * ctx.dpr) / (2 * Math.tan((ctx.camera.fov * Math.PI) / 360))
}
