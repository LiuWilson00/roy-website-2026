/**
 * MW-25 居民的光效（都是 additive、不用貼圖、一種一個 draw call）：
 *   Halos  推進器的光暈與尾焰、生物身上的柔光——跟著別的 System 的 actor 走，自己沒有 actor
 *   Wake   粒子尾跡（星鯨的星塵、被點到時噴的水氣）
 *   Beams  發光的線段（量測線、資料流、單據帶、擦亮的亮帶、投影的畫框）
 */
import { AdditiveBlending, BoxGeometry, Color, DynamicDrawUsage, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3, type Object3D } from 'three'
import { glowPoints, setPointScale, type Actor, type Ctx, type GlowPoints, type System } from '../world'

const V = new Vector3()
const D = new Vector3()

/* ───────────────────────── 光暈 ───────────────────────── */

export interface HaloSource {
  actors: readonly Actor[]
  /** 模型 local 的位置（機頭 −Z，所以噴口在 +Z） */
  at: readonly (readonly [number, number, number])[]
  /** 世界單位的直徑（再乘 actor.scale） */
  size: number
  /** 顏色；'accent'＝目前區域的強調色 */
  color: string | 'accent'
  /** 亮度 0…1（遠景請 ≤ 0.5） */
  gain: number
  /** 尾焰：每個噴口往後再拖幾顆越來越小的點 */
  trail?: number
  /** 推力 0…1（靠泊時怠速）；不給就是全開 */
  power?: (a: Actor) => number
  /** 尾焰每顆的間距（模型 local 的 +Z，單位） */
  gap?: number
}

export class Halos implements System {
  actors: Actor[] = []
  objects: Object3D[]
  private gp: GlowPoints
  private colors: (Color | null)[]
  private count: number

  constructor(private sources: readonly HaloSource[]) {
    this.count = sources.reduce((n, s) => n + s.actors.length * s.at.length * (1 + (s.trail ?? 0)), 0)
    this.gp = glowPoints(Math.max(1, this.count))
    this.objects = [this.gp.points]
    this.colors = sources.map((s) => (s.color === 'accent' ? null : new Color(s.color)))
  }

  update(): void {}

  commit(ctx: Ctx): void {
    const { position, color, size } = this.gp
    setPointScale(this.gp, ctx)
    let i = 0
    let any = false
    for (let s = 0; s < this.sources.length; s++) {
      const src = this.sources[s]
      const c = this.colors[s] ?? ctx.accent
      const trail = src.trail ?? 0
      const gap = src.gap ?? 0.25
      for (const a of src.actors) {
        const power = src.power?.(a) ?? 1
        const on = a.vis > 0.02 && power > 0.02
        if (on) any = true
        for (const at of src.at) {
          for (let k = 0; k <= trail; k++, i++) {
            if (!on) {
              size[i] = 0
              continue
            }
            // 尾焰會抖：每顆的亮度與位置隨時間閃
            const flick = k === 0 ? 1 : 0.75 + 0.25 * Math.sin(ctx.t * 17 + a.seed * 3 + k * 1.7)
            V.set(at[0] * a.stretch.x, at[1] * a.stretch.y, (at[2] + k * gap * flick * power) * a.stretch.z)
              // 淡入淡出是用縮放做的：光暈的位置要跟著縮，不然會飄離船身
              .multiplyScalar(a.scale * a.vis)
              .applyQuaternion(a.quat)
              .add(a.pos)
            position[i * 3] = V.x
            position[i * 3 + 1] = V.y
            position[i * 3 + 2] = V.z
            const fall = 1 - k / (trail + 1)
            const g = src.gain * power * a.vis * fall * fall * flick
            color[i * 3] = c.r * g
            color[i * 3 + 1] = c.g * g
            color[i * 3 + 2] = c.b * g
            size[i] = src.size * a.scale * (0.45 + 0.55 * fall) * (0.5 + 0.5 * a.vis)
          }
        }
      }
    }
    this.gp.points.visible = any
    if (any) this.gp.flush()
  }

  dispose(): void {
    this.gp.dispose()
  }
}

/* ───────────────────────── 粒子尾跡 ───────────────────────── */

export class Wake {
  readonly points: Object3D
  private gp: GlowPoints
  private pos: Float32Array
  private vel: Float32Array
  private age: Float32Array
  private lifeSpan: Float32Array
  private big: Float32Array
  private head = 0

  constructor(private max: number) {
    this.gp = glowPoints(max)
    this.points = this.gp.points
    this.pos = new Float32Array(max * 3)
    this.vel = new Float32Array(max * 3)
    this.age = new Float32Array(max).fill(1e6)
    this.lifeSpan = new Float32Array(max).fill(1)
    this.big = new Float32Array(max)
  }

  emit(p: Vector3, vx: number, vy: number, vz: number, lifeSpan: number, size: number): void {
    const i = this.head
    this.head = (this.head + 1) % this.max
    this.pos[i * 3] = p.x
    this.pos[i * 3 + 1] = p.y
    this.pos[i * 3 + 2] = p.z
    this.vel[i * 3] = vx
    this.vel[i * 3 + 1] = vy
    this.vel[i * 3 + 2] = vz
    this.age[i] = 0
    this.lifeSpan[i] = lifeSpan
    this.big[i] = size
  }

  /** gain＝整體亮度（乘上主人的可見度） */
  commit(ctx: Ctx, tint: Color, gain: number): void {
    const { position, color, size } = this.gp
    setPointScale(this.gp, ctx)
    let any = false
    for (let i = 0; i < this.max; i++) {
      this.age[i] += ctx.dt
      const u = this.age[i] / this.lifeSpan[i]
      if (u >= 1 || gain <= 0.01) {
        size[i] = 0
        continue
      }
      any = true
      for (let k = 0; k < 3; k++) {
        this.pos[i * 3 + k] += this.vel[i * 3 + k] * ctx.dt
        this.vel[i * 3 + k] *= 1 - Math.min(1, ctx.dt * 0.9)
        position[i * 3 + k] = this.pos[i * 3 + k]
      }
      const g = gain * Math.sin(Math.min(1, u * 6) * Math.PI * 0.5) * (1 - u) * (0.7 + 0.3 * Math.sin(ctx.t * 9 + i))
      color[i * 3] = tint.r * g
      color[i * 3 + 1] = tint.g * g
      color[i * 3 + 2] = tint.b * g
      size[i] = this.big[i] * (0.6 + 0.8 * u)
    }
    this.gp.points.visible = any
    if (any) this.gp.flush()
  }

  dispose(): void {
    this.gp.dispose()
  }
}

/* ───────────────────────── 發光的線段 ───────────────────────── */

const M = new Matrix4()
const Q = new Quaternion()
const S = new Vector3()
const Y = new Vector3(0, 1, 0)
const C = new Color()

/** 每幀：reset() → add()… → flush()。一個 InstancedMesh（單位方塊沿 Y 拉長） */
export class Beams {
  readonly mesh: InstancedMesh
  private n = 0

  constructor(private max: number) {
    const mat = new MeshBasicMaterial({ transparent: true, depthWrite: false, blending: AdditiveBlending, toneMapped: false })
    this.mesh = new InstancedMesh(new BoxGeometry(1, 1, 1), mat, max)
    this.mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    this.mesh.frustumCulled = false
    this.mesh.count = 0
    this.mesh.setColorAt(0, C.set(0, 0, 0))
    this.mesh.instanceColor!.setUsage(DynamicDrawUsage)
  }

  reset(): void {
    this.n = 0
  }

  /** a → b 的一段；width＝粗細（世界單位）、flat＝另一個方向的厚度倍數（做成扁的小方片用）；gain＝亮度 */
  add(ax: number, ay: number, az: number, bx: number, by: number, bz: number, width: number, tint: Color, gain: number, flat = 1): void {
    if (this.n >= this.max || gain <= 0.004) return
    D.set(bx - ax, by - ay, bz - az)
    const len = D.length()
    if (len < 1e-5) return
    Q.setFromUnitVectors(Y, D.multiplyScalar(1 / len))
    V.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2)
    this.mesh.setMatrixAt(this.n, M.compose(V, Q, S.set(width, len, width * flat)))
    this.mesh.setColorAt(this.n, C.copy(tint).multiplyScalar(gain))
    this.n++
  }

  flush(): void {
    this.mesh.count = this.n
    this.mesh.visible = this.n > 0
    if (this.n > 0) {
      this.mesh.instanceMatrix.needsUpdate = true
      this.mesh.instanceColor!.needsUpdate = true
    }
  }

  dispose(): void {
    this.mesh.geometry.dispose()
    ;(this.mesh.material as MeshBasicMaterial).dispose()
    this.mesh.dispose()
  }
}
