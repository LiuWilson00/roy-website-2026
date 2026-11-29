/**
 * 外星生物（LIFE.md §2.3）：光水母（instancing）、螢游群（發光點）、星鯨（單獨一隻＋clip）。
 * 皮普在 ./near.ts（牠住在相機 local 空間）。
 */
import { AnimationMixer, Color, LoopOnce, Vector3, type AnimationAction, type AnimationClip, type Mesh, type Object3D } from 'three'
import { cloneLifeNode, lifeGeometry, lifeMaterial, type LifeMaterial, type LifeModel } from '../../../assets3d/life'
import { BEACONS, BODY_ANCHORS } from '../../../engine/galaxy'
import { figure8, hash, mix, pokeBump, rise, type Out3 } from '../behaviors'
import { residentCount, SWARM_POINTS, type LiveTier } from '../plan'
import { faceToSmooth, Flock, glowPoints, makeActor, POKE_DUR, setPointScale, type Actor, type Ctx, type GlowPoints, type System } from '../world'

const P: Out3 = [0, 0, 0]
const N: Out3 = [0, 0, 0]
const V = new Vector3()

/** 一個世界單位在那個深度是幾 px */
export const pxPerUnit = (ctx: Ctx, depth: number): number => ctx.height / (2 * Math.tan((ctx.camera.fov * Math.PI) / 360) * Math.max(0.1, depth))

/* ───────────────────────── 光水母 ───────────────────────── */

const home = BODY_ANCHORS.homeworld.pos
const neb = BODY_ANCHORS.nebula.pos
const belt = BODY_ANCHORS['asteroid-belt'].pos

/** 水母出沒的地方：[中心, 範圍]（都在天體那一側）。順序＝分配的優先順序 */
export const JELLY_SPOTS: readonly { c: Out3; r: Out3 }[] = [
  { c: [home[0] - 4, home[1], home[2] + 9], r: [3, 4, 2] }, // 母星晨昏線附近
  { c: [neb[0] + 7.5, neb[1], neb[2] + 9], r: [3.5, 4.5, 4] }, // 星雲
  { c: [belt[0] + 7, belt[1] + 2, belt[2] + 8], r: [3, 3, 4] }, // 小行星帶
]

class Jellies extends Flock {
  constructor(scene: Object3D, count: number) {
    super(
      lifeGeometry(scene, 'Jelly'),
      lifeMaterial({ accent: '#9B7BFF', strength: 1.8, glass: 0.6 }),
      Array.from({ length: count }, (_, i) => makeActor('jelly', 'mid', 500 + i * 4.3, 0.55)),
      'none',
    )
    for (const a of this.actors) a.lift = true
    this.mesh.renderOrder = 1
  }
  update(ctx: Ctx): void {
    const camZ = ctx.camera.position.z
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      const spot = JELLY_SPOTS[i % JELLY_SPOTS.length]
      const near = Math.abs(camZ - spot.c[2]) < 110
      if (!near) {
        a.want = 0
        continue
      }
      // 往上漂，到頂淡出、從底下回來
      const up = rise(ctx.t, 0.22 + hash(a.seed, 1) * 0.12, spot.r[1] * 2, hash(a.seed, 2))
      const x = spot.c[0] + (hash(a.seed, 3) - 0.5) * 2 * spot.r[0] + Math.sin(ctx.t * 0.3 + a.seed) * 0.3
      const z = spot.c[2] + (hash(a.seed, 4) - 0.5) * 2 * spot.r[2]
      // flee：游標 1.5 單位內 → 縮起來、往反方向彈開 2 單位（a.a／a.b＝相機右／上方向的位移，a.c＝嚇到的時間）
      const reach = 1.5 * pxPerUnit(ctx, a.depth)
      const dx = a.sx - ctx.pointer.x
      const dy = a.sy - ctx.pointer.y
      const d = Math.hypot(dx, dy)
      if (ctx.pointer.active && a.vis > 0.5 && d < reach && ctx.t - a.c > 1.2) {
        a.c = ctx.t
        // 記下逃的方向（存在 stretch 用不到的地方不好，直接算目標位移）
        const k = 2 / Math.max(1, d)
        a.a += dx * k
        a.b += -dy * k
      }
      const calm = Math.exp(-ctx.dt * 0.5)
      a.a *= calm
      a.b *= calm
      a.pos.set(x, spot.c[1] + up.y, z).addScaledVector(ctx.camRight, a.a).addScaledVector(ctx.camUp, a.b)
      // 一張一縮（週期 2.4–3.6 秒）；嚇到的 0.5 秒縮成 60%
      const pulse = Math.sin((ctx.t * Math.PI * 2) / (2.4 + hash(a.seed, 5) * 1.2) + a.seed)
      const startle = ctx.t - a.c < 0.5 ? 0.6 : 1
      a.stretch.set((1 + pulse * 0.16) * startle, (1 - pulse * 0.13) * startle, (1 + pulse * 0.16) * startle)
      a.scale = 1.5
      a.want = up.fade
    }
  }
  commit(ctx: Ctx): void {
    // 發光色跟著區域的強調色
    ;(this.mesh.material as LifeMaterial).userData.life.glow.value.copy(ctx.accent)
    super.commit(ctx)
  }
}

/* ───────────────────────── 螢游群 ───────────────────────── */

/** 螢游群出沒的地方（世界座標）。同時存在的群數看 tier，每一群待在離相機最近的幾個地方 */
const SWARM_SPOTS: readonly Out3[] = [
  [BEACONS[2][0] - 2.5, BEACONS[2][1] + 1.6, BEACONS[2][2] - 2],
  [BEACONS[Math.min(5, BEACONS.length - 1)][0] - 2.5, BEACONS[Math.min(5, BEACONS.length - 1)][1] + 1.2, BEACONS[Math.min(5, BEACONS.length - 1)][2] - 2],
  [belt[0] + 5.5, belt[1] + 3.5, belt[2] + 12],
  [BODY_ANCHORS['signal-station'].pos[0] - 1.5, BODY_ANCHORS['signal-station'].pos[1] - 2.2, BODY_ANCHORS['signal-station'].pos[2] - 3],
]
const SWARM_SPREAD = 1.7
const CYAN = new Color('#3DE8FF')

class Plankton implements System {
  actors: Actor[]
  objects: Object3D[]
  private gp: GlowPoints
  private per: number
  /** 每一群現在在哪個 spot */
  private spot: number[]
  private off: Vector3[]
  private tint = new Color()
  constructor(swarms: number, per: number) {
    this.per = per
    this.gp = glowPoints(swarms * per)
    this.objects = [this.gp.points]
    this.actors = Array.from({ length: swarms }, (_, i) => makeActor('plankton', 'mid', 700 + i * 9.1, SWARM_SPREAD))
    for (const a of this.actors) a.lift = true
    this.spot = this.actors.map((_, i) => i)
    this.off = this.actors.map(() => new Vector3())
  }
  update(ctx: Ctx): void {
    const camZ = ctx.camera.position.z
    for (let j = 0; j < this.actors.length; j++) {
      const a = this.actors[j]
      // 看不見的時候才搬家：搬到離相機最近、別群沒佔的 spot
      if (a.vis < 0.02) {
        let best = this.spot[j]
        let bestD = Math.abs(SWARM_SPOTS[best][2] - 20 - camZ)
        for (let s = 0; s < SWARM_SPOTS.length; s++) {
          if (this.spot.includes(s)) continue
          const d = Math.abs(SWARM_SPOTS[s][2] - 20 - camZ)
          if (d < bestD) {
            best = s
            bestD = d
          }
        }
        this.spot[j] = best
      }
      const c = SWARM_SPOTS[this.spot[j]]
      const off = this.off[j]
      // attract：朝游標聚過去（投影到這一群的深度），最多離家 4.5 單位；游標走了慢慢回家
      const reach = 5 * pxPerUnit(ctx, a.depth)
      const dx = ctx.pointer.x - a.sx
      const dy = ctx.pointer.y - a.sy
      if (ctx.pointer.active && a.vis > 0.3 && Math.hypot(dx, dy) < reach) {
        const wpp = 1 / pxPerUnit(ctx, a.depth)
        V.copy(off).addScaledVector(ctx.camRight, dx * wpp).addScaledVector(ctx.camUp, -dy * wpp).clampLength(0, 4.5)
        off.lerp(V, Math.min(1, ctx.dt * 1.4))
      } else off.multiplyScalar(Math.exp(-ctx.dt * 0.6))
      a.pos.set(c[0], c[1], c[2]).add(off)
      a.want = Math.abs(camZ - c[2]) < 90 ? 1 : 0
    }
  }
  commit(ctx: Ctx): void {
    const { position, color, size } = this.gp
    setPointScale(this.gp, ctx)
    let any = false
    for (let j = 0; j < this.actors.length; j++) {
      const a = this.actors[j]
      if (a.vis > 0.01) any = true
      // 被點到：整群炸開成一個球殼再慢慢聚回來
      const u = (ctx.t - a.pokeT) / (POKE_DUR * 2)
      const burst = u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0
      for (let k = 0; k < this.per; k++) {
        const i = j * this.per + k
        const s = a.seed + k * 0.731
        const r = SWARM_SPREAD * mix(Math.cbrt(hash(s, 1)), 1.6, burst)
        const f = 0.25 + hash(s, 2) * 0.35
        const p1 = hash(s, 3) * 6.283
        const p2 = hash(s, 4) * 6.283
        const th = ctx.t * f + p1
        const ph = ctx.t * f * 0.7 + p2
        position[i * 3] = a.pos.x + Math.sin(th) * Math.cos(ph) * r
        position[i * 3 + 1] = a.pos.y + Math.sin(ph * 1.3) * r * 0.7
        position[i * 3 + 2] = a.pos.z + Math.cos(th) * Math.cos(ph) * r
        const bright = (0.35 + 0.55 * (0.5 + 0.5 * Math.sin(ctx.t * (1 + hash(s, 5) * 2) + p1)) + burst * 0.4) * a.vis
        this.tint.copy(CYAN).lerp(ctx.accent, hash(s, 6))
        color[i * 3] = this.tint.r * bright
        color[i * 3 + 1] = this.tint.g * bright
        color[i * 3 + 2] = this.tint.b * bright
        size[i] = 0.09 + hash(s, 7) * 0.12
      }
    }
    this.gp.points.visible = any
    if (any) this.gp.flush()
  }
  dispose(): void {
    this.gp.dispose()
  }
}

/** 螢游群不需要模型：任何時候都可以建 */
export function createPlankton(tier: LiveTier, touch: boolean): System {
  return new Plankton(Math.min(residentCount('plankton', tier, touch), SWARM_SPOTS.length), SWARM_POINTS[tier])
}

/* ───────────────────────── 單獨一隻的模型（可以播 clip） ───────────────────────── */

/** 星鯨、皮普、近景的船共用：位置／朝向／淡入淡出（用材質的 opacity）／被點到彈一下 */
export class Solo {
  model: LifeModel
  mixer: AnimationMixer
  mats: LifeMaterial[]
  strength: number
  constructor(scene: Object3D, animations: AnimationClip[], node: string, accent: string | undefined, strength: number) {
    this.model = cloneLifeNode(scene, animations, node, { accent, strength })
    this.mixer = new AnimationMixer(this.model.root)
    this.mats = this.model.glass ? [this.model.material, this.model.glass] : [this.model.material]
    this.strength = strength
    this.model.root.visible = false
  }
  action(name: string, once = false): AnimationAction | null {
    const clip = this.model.clips.find((c) => c.name === name)
    if (!clip) return null
    const act = this.mixer.clipAction(clip)
    if (once) {
      act.setLoop(LoopOnce, 1)
      act.clampWhenFinished = false
    }
    return act
  }
  /** glow＝發光強度的倍數 */
  apply(a: Actor, ctx: Ctx, glow = 1): void {
    const root = this.model.root
    const u = (ctx.t - a.pokeT) / POKE_DUR
    const bump = u > 0 && u < 1 ? pokeBump(u) : 0
    root.visible = a.vis > 0.01
    if (!root.visible) return
    this.mixer.update(ctx.dt)
    root.position.copy(a.pos)
    root.quaternion.copy(a.quat)
    root.scale.copy(a.stretch).multiplyScalar(a.scale * (1 + bump * 0.3))
    for (const m of this.mats) {
      const glass = m === this.model.glass
      m.transparent = glass || a.vis < 0.99
      m.depthWrite = !m.transparent
      m.opacity = a.vis * (glass ? 0.5 : 1)
      m.userData.life.strength.value = this.strength * glow * a.vis * (1 + bump * 1.5)
    }
  }
  dispose(): void {
    this.mixer.stopAllAction()
    for (const m of this.mats) m.dispose()
  }
}

/* ───────────────────────── 星鯨 ───────────────────────── */

export const WHALE = { c: [neb[0] + 13, neb[1] + 4, neb[2] - 24] as Out3, a: 8, b: 5, bob: 1.6, period: 70 }
const WHALE_ACCENT = '#9B7BFF'
const SING_DUR = 4

class Whale implements System {
  actors: Actor[]
  objects: Object3D[]
  private solo: Solo
  private spots: LifeMaterial[] = []
  private sing: AnimationAction | null
  private slow = 1
  constructor(scene: Object3D, animations: AnimationClip[], lod: boolean) {
    this.solo = new Solo(scene, animations, lod ? 'Whale_LOD1' : 'Whale', WHALE_ACCENT, 1.5)
    this.objects = [this.solo.model.root]
    this.actors = [makeActor('whale', 'mid', 1, 4)]
    this.actors[0].b = -1e6
    this.actors[0].lift = true
    // 腹部斑點（頭 → 尾）各自一份材質：唱歌時依序亮
    const found: { i: number; mesh: Mesh }[] = []
    this.solo.model.root.traverse((o) => {
      const m = /^Whale_Spots(\d)/.exec(o.name)
      if (m && (o as Mesh).isMesh) found.push({ i: Number(m[1]), mesh: o as Mesh })
    })
    for (const f of found.sort((x, y) => x.i - y.i)) {
      const mat = lifeMaterial({ accent: WHALE_ACCENT, strength: 1.5 })
      f.mesh.material = mat
      this.spots.push(mat)
    }
    this.solo.mats.push(...this.spots)
    this.solo.action('Whale.swim')?.play()
    this.sing = this.solo.action('Whale.sing', true)
  }
  update(ctx: Ctx): void {
    const a = this.actors[0]
    const w = WHALE
    a.want = Math.abs(ctx.camera.position.z - w.c[2]) < 130 ? 1 : 0
    if (!a.want && a.vis < 0.01) return
    // curious：游標在牠 2 單位內 → 放慢
    const close = ctx.pointer.active && Math.hypot(ctx.pointer.x - a.sx, ctx.pointer.y - a.sy) < Math.max(a.sr, 2 * pxPerUnit(ctx, a.depth))
    this.slow += ((close ? 0.25 : 1) - this.slow) * Math.min(1, ctx.dt * 2)
    a.a += ((ctx.dt * Math.PI * 2) / w.period) * this.slow
    figure8(P, w.c[0], w.c[1], w.c[2], w.a, w.b, w.bob, a.a)
    figure8(N, w.c[0], w.c[1], w.c[2], w.a, w.b, w.bob, a.a + 0.06)
    a.pos.set(P[0], P[1], P[2])
    faceToSmooth(a, N[0], N[1], N[2], ctx.dt * 1.5)
  }
  commit(ctx: Ctx): void {
    const a = this.actors[0]
    this.solo.apply(a, ctx)
    // 唱歌：斑點由頭到尾依序亮
    const u = (ctx.t - a.b) / SING_DUR
    if (u > 0 && u < 1) {
      for (let i = 0; i < this.spots.length; i++) {
        const local = u * 1.6 - (i / this.spots.length) * 0.8
        const glow = local > 0 && local < 0.6 ? Math.sin((local / 0.6) * Math.PI) : 0
        this.spots[i].userData.life.strength.value = (1.5 + glow * 5) * a.vis
      }
    }
  }
  /** 停 3 秒：唱歌（LIFE.md §2.3）。唱完才能再唱 */
  onHold(a: Actor, _ms: number, ctx: Ctx): void {
    if (ctx.t - a.b < SING_DUR + 2) return
    a.b = ctx.t
    this.sing?.reset().play()
  }
  dispose(): void {
    this.solo.dispose()
  }
}

/** creatures.glb 載好之後建立水母與星鯨 */
export function createCreatures(scene: Object3D, animations: AnimationClip[], tier: LiveTier, touch: boolean): System[] {
  return [new Jellies(scene, residentCount('jelly', tier, touch)), new Whale(scene, animations, false)]
}
