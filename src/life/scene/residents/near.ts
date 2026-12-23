/**
 * 近景層（LIFE.md §2.3 皮普、§2.4 近景事件）：住在相機 local 空間、IRIS 周圍。一次最多一個事件。
 */
import { Quaternion, Vector3, type AnimationAction, type AnimationClip, type Object3D } from 'three'
import { guide, voyage } from '../../../engine'
import { guideClearance } from '../../../engine/scene/clearance'
import { life } from '../../bus'
import { getResident } from '../../catalog'
import { lifeStore } from '../../store'
import type { EncounterKind, SectorId } from '../../types'
import { easeOut, smooth, type Out3 } from '../behaviors'
import { steerClear } from '../clear'
import { canStartEncounter, ENCOUNTER_RULES, ENCOUNTERS, type LiveTier } from '../plan'
import { stage } from '../stage'
import { faceToSmooth, makeActor, type Actor, type Ctx, type System } from '../world'
import { Solo } from './creatures'
import { Halos } from './fx'
import { engineGlow } from './ships'

const L = new Vector3()
const ROLL = new Quaternion()
const Z = new Vector3(0, 0, 1)

/** 相機 local → 世界 */
const toWorld = (out: Vector3, ctx: Ctx, x: number, y: number, z: number): Vector3 => out.set(x, y, z).applyMatrix4(ctx.camera.matrixWorld)

/** 往前方飛遠的船繞過天體（MW-31） */
function dodge(p: Vector3): void {
  C[0] = p.x
  C[1] = p.y
  C[2] = p.z
  steerClear(C, 0.8)
  p.set(C[0], C[1], C[2])
}
const C: Out3 = [0, 0, 0]

/** 陪在旁邊的船、皮普不插進前面的天體：跟 IRIS 同一套（往鏡頭拉近、同比例縮小）。k＝套用多少 */
function keepClear(a: Actor, ctx: Ctx, reach: number, k = 1): void {
  const f = 1 - (1 - guideClearance(ctx.camera.position, a.pos, reach)) * k
  if (f >= 1) return
  a.pos.sub(ctx.camera.position).multiplyScalar(f).add(ctx.camera.position)
  a.scale *= f
}

/** 深度 d 的半個畫面有多大（世界單位） */
function half(ctx: Ctx, d: number): { w: number; h: number } {
  HALF.h = Math.tan((ctx.camera.fov * Math.PI) / 360) * d
  HALF.w = HALF.h * (ctx.width / ctx.height)
  return HALF
}
const HALF = { w: 0, h: 0 }

/** IRIS 在相機 local 的位置（跟 engine/scene/Guide.tsx 同一套算法；深度 5） */
function irisLocal(out: Vector3, ctx: Ctx): Vector3 {
  const { w, h } = half(ctx, 5)
  return ctx.portrait ? out.set(w * 0.62, h * 0.66, -5) : out.set(ctx.side * w * 0.6, -h * (ctx.hasStation && ctx.sectorId === 'signal' ? 0.74 : 0.48), -5)
}

/* ───────────────────────── 近景事件 ───────────────────────── */

/** flash 的時間軸（秒） */
const FLASH = { enter: 1.4, blink: 2.9, window: 3.9, leave: 5.9, answerStay: 3.6, out: 1.2 }

class Encounter implements System {
  actors: Actor[]
  objects: Object3D[]
  private ships: Solo[]
  private flashAct: (AnimationAction | null)[]
  private rollAct: (AnimationAction | null)[]
  private kind: EncounterKind | null = null
  private t0 = 0
  private answeredAt = -1
  private leaveAt = 0
  private lastEnd = -1e6
  private firstDone = false
  private done = new Set<SectorId>()
  private lastSector: SectorId | null = null
  private prevHas = true
  private prevStationSector: SectorId | null = null
  private idleRolled = false
  private focus: readonly [number, number, number] | null = null
  private rolled = false
  private halos: Halos

  constructor(scene: Object3D, animations: AnimationClip[], private tier: LiveTier) {
    this.ships = [0, 1].map(() => new Solo(scene, animations, 'Scout', undefined, 1.6))
    this.actors = this.ships.map((_, i) => makeActor('scout', 'near', 900 + i, 0.7))
    this.halos = new Halos([engineGlow('scout', this.actors, false)])
    this.objects = [...this.ships.map((s) => s.model.root), ...this.halos.objects]
    for (const s of this.ships) s.action('Scout.cruise')?.play()
    this.flashAct = this.ships.map((s) => s.action('Scout.flash', true))
    this.rollAct = this.ships.map((s) => s.action('Scout.roll', true))
  }

  private start(kind: EncounterKind, ctx: Ctx) {
    this.kind = kind
    stage.near = true
    this.t0 = ctx.t
    this.answeredAt = -1
    this.leaveAt = kind === 'flash' ? FLASH.leave : kind === 'overtake' ? 2.6 : 9
    this.rolled = false
    this.done.add(ctx.sectorId)
    life.emit({ type: 'encounter:start', encounter: kind, kind: 'scout' })
  }

  private end(ctx: Ctx) {
    if (!this.kind) return
    life.emit({ type: 'encounter:end', encounter: this.kind, kind: 'scout', answered: this.answeredAt >= 0 })
    this.kind = null
    stage.near = false
    this.lastEnd = ctx.t
    for (const a of this.actors) {
      a.want = 0
      a.vis = 0
      a.priority = false
    }
    this.clearFocus()
  }

  private clearFocus() {
    if (this.focus && guide.state.focus === this.focus) guide.focus(null)
    this.focus = null
  }

  update(ctx: Ctx): void {
    const v = voyage.state
    const blocked = v.locked || v.jumping || v.warp > 0.05 || ctx.fade < 0.5
    if (ctx.sectorId !== this.lastSector) {
      this.lastSector = ctx.sectorId
      this.done.delete(ctx.sectorId)
    }
    if (ctx.hasStation) this.prevStationSector = ctx.sectorId
    else this.idleRolled = false

    if (!this.kind) {
      const allowed = ENCOUNTERS[this.tier]
      const ok =
        allowed.length > 0 &&
        canStartEncounter({ hasStation: ctx.hasStation, sinceArrive: ctx.sinceArrive, blocked, sinceLast: ctx.t - this.lastEnd, doneThisSector: this.done.has(ctx.sectorId) })
      const leaving = this.prevHas && !ctx.hasStation
      if (!this.firstDone) {
        // 第一次保證：離開 origin 往 trail 的那一段，一定有一艘船來打招呼
        const onTheWay = !ctx.hasStation && v.velocity >= 0 && ((this.prevStationSector === 'origin' && ctx.sectorId === 'origin') || ctx.sectorId === 'trail')
        // 這一次是保證的（LIFE §2.4）：不等大型相遇——母星那場的殖民船在很遠的背景，不搶這個近景
        if (onTheWay && !blocked && allowed.length > 0) {
          this.firstDone = true
          this.start('flash', ctx)
        }
      } else if (ok && !stage.piece && leaving && Math.random() < ENCOUNTER_RULES.chance) {
        this.start(allowed[Math.floor(Math.random() * allowed.length)], ctx)
      } else if (ok && !stage.piece && ctx.hasStation && !this.idleRolled) {
        this.idleRolled = true
        if (Math.random() < ENCOUNTER_RULES.chance) this.start(allowed[Math.floor(Math.random() * Math.min(2, allowed.length))], ctx)
      }
    }
    const arrived = !this.prevHas && ctx.hasStation
    this.prevHas = ctx.hasStation
    if (!this.kind) return
    if (blocked) return this.end(ctx)

    let e = ctx.t - this.t0
    // 到站時提前收尾：還在進場就直接跳到閃燈；超車與編隊直接散開
    if (arrived) {
      if (this.kind === 'flash') {
        if (e < FLASH.blink) {
          this.t0 = ctx.t - FLASH.blink
          e = FLASH.blink
        }
      } else this.leaveAt = Math.min(this.leaveAt, e)
    }
    const side = ctx.portrait ? -1 : ctx.side
    const { w, h } = half(ctx, 6)
    const a0 = this.actors[0]

    if (this.kind === 'flash') {
      // 進到 IRIS 旁邊（同一側、面板的另一側；直式走上半部）→ 並飛 → 閃兩下 → 等回應 → 加速離開
      const x = ctx.portrait ? -w * 0.25 : side * w * 0.36
      const y = ctx.portrait ? h * 0.66 : -h * 0.02
      const out = Math.max(0, e - this.leaveAt)
      const z = 3 - 9 * easeOut(e / FLASH.enter) - out * out * 38
      toWorld(a0.pos, ctx, x + side * out * 2, y + Math.sin(e * 1.3) * 0.08 + out * 0.8, z)
      if (out > 0) dodge(a0.pos)
      a0.quat.copy(ctx.camera.quaternion).multiply(ROLL.setFromAxisAngle(Z, -side * 0.18 * (1 - smooth(e / FLASH.enter)) + side * out * 0.5))
      a0.scale = 0.85
      keepClear(a0, ctx, 0.9, Math.max(0, 1 - out * 2))
      a0.want = out > FLASH.out ? 0 : 1
      a0.priority = e >= FLASH.blink && e <= FLASH.leave && this.answeredAt < 0
      a0.a = this.blink(e)
      if (e >= FLASH.blink && !this.rolled) {
        this.rolled = true
        this.flashAct[0]?.reset().play()
        // IRIS 轉頭看它
        this.focus = [a0.pos.x, a0.pos.y, a0.pos.z]
        guide.focus(this.focus)
      }
      if (out > 0) this.clearFocus()
      if (out > FLASH.out) this.end(ctx)
    } else if (this.kind === 'overtake') {
      // 從後方快速掠過 IRIS、做一個桶滾、消失在前方
      const u = e / 2.6
      toWorld(a0.pos, ctx, side * w * (0.55 - u * 0.2), -h * 0.25 + u * h * 0.3, 4 - u * u * 80 - u * 12)
      dodge(a0.pos)
      a0.quat.copy(ctx.camera.quaternion)
      a0.scale = 0.85
      a0.want = u < 1 ? 1 : 0
      a0.a = 1
      if (e > 0.5 && !this.rolled) {
        this.rolled = true
        this.rollAct[0]?.reset().play()
      }
      if (u >= 1 || e > this.leaveAt + 0.4) this.end(ctx)
    } else {
      // 編隊：兩艘一左一右貼到 IRIS 斜後方陪飛，到站前散開
      irisLocal(L, ctx)
      const out = Math.max(0, e - this.leaveAt)
      const inn = easeOut(e / 1.4)
      for (let i = 0; i < 2; i++) {
        const a = this.actors[i]
        const s = i === 0 ? -1 : 1
        toWorld(a.pos, ctx, L.x + s * (0.95 + out * out * 6), L.y + 0.3 + Math.sin(e * 1.1 + i) * 0.06 + out * out * 2, L.z + 1 + (1 - inn) * 7 - out * 6)
        a.quat.copy(ctx.camera.quaternion).multiply(ROLL.setFromAxisAngle(Z, -s * (0.12 + out * 0.8)))
        a.scale = 0.6
        keepClear(a, ctx, 0.65, Math.max(0, 1 - out * 2))
        a.want = out > 1 ? 0 : 1
        a.a = 1
      }
      if (out > 1) this.end(ctx)
    }
  }

  /** 燈的亮度倍數：閃兩下；被回應之後「兩短一長」 */
  private blink(e: number): number {
    const pulse = (t: number, len: number) => (t > 0 && t < len ? Math.sin((t / len) * Math.PI) : 0)
    let k = 1 + 4 * (pulse(e - FLASH.blink, 0.3) + pulse(e - FLASH.blink - 0.5, 0.3))
    if (this.answeredAt >= 0) {
      const r = e - this.answeredAt
      k += 4 * (pulse(r - 0.1, 0.22) + pulse(r - 0.45, 0.22) + pulse(r - 0.85, 0.8))
    }
    return k
  }

  commit(ctx: Ctx): void {
    for (let i = 0; i < 2; i++) this.ships[i].apply(this.actors[i], ctx, this.actors[i].a || 1)
    this.halos.commit(ctx)
  }

  /** 2 秒內點它／按 G：它再閃「兩短一長」、多陪飛一下（彩蛋 wave-back 聽 encounter:end 的 answered） */
  onPoke(_a: Actor, ctx: Ctx): void {
    const e = ctx.t - this.t0
    if (this.kind !== 'flash' || this.answeredAt >= 0 || e < FLASH.blink || e > FLASH.leave) return
    this.answeredAt = e
    this.leaveAt = e + FLASH.answerStay
  }

  dispose(): void {
    stage.near = false
    this.clearFocus()
    this.halos.dispose()
    for (const s of this.ships) s.dispose()
  }
}

export const createEncounter = (scene: Object3D, animations: AnimationClip[], tier: LiveTier): System => new Encounter(scene, animations, tier)

/* ───────────────────────── 皮普 ───────────────────────── */

const PIP_SECTORS = getResident('pip').sectors
/** 游標多快經過會嚇跑牠（px／秒） */
const PIP_SCARE_SPEED = 1200

class Pip implements System {
  actors: Actor[]
  objects: Object3D[]
  private solo: Solo
  private dash: AnimationAction | null
  private present = false
  private met = false
  private lastSector: SectorId | null = null
  private scaredAt = -1e6
  private stations = 0
  private local = new Vector3(0, 0, -3.8)
  private off: () => void

  constructor(scene: Object3D, animations: AnimationClip[]) {
    this.solo = new Solo(scene, animations, 'Pip', undefined, 1.8)
    this.objects = [this.solo.model.root]
    this.actors = [makeActor('pip', 'near', 77, 0.4)]
    this.solo.action('Pip.hover')?.play()
    this.dash = this.solo.action('Pip.dash', true)
    // 跟著 IRIS 到了一站
    this.off = voyage.onStation((s) => {
      if (!s.station || !this.present || this.actors[0].vis < 0.5) return
      if (s.jumping) {
        this.stations = 0
        return
      }
      this.stations++
      life.emit({ type: 'pip:follow', stations: this.stations })
    })
  }

  private scare(ctx: Ctx) {
    if (ctx.t - this.scaredAt < 1) return
    this.scaredAt = ctx.t
    this.stations = 0
    this.dash?.reset().play()
  }

  update(ctx: Ctx): void {
    const a = this.actors[0]
    const v = voyage.state
    const allowed = PIP_SECTORS.includes(ctx.sectorId) && lifeStore.get().appearance.parts.charm !== 'pip'
    if (v.jumping) this.stations = 0 // 要一站一站飛才算
    if (ctx.sectorId !== this.lastSector) {
      this.lastSector = ctx.sectorId
      // 每進一個可出現的區域 60% 機率在；第一次要等 trail 的第 3 個航標之後
      this.present = allowed && this.met && Math.random() < 0.6
      if (!this.present) this.stations = 0
    }
    if (!this.met && allowed && ctx.sectorId === 'trail') {
      const i = v.layout.sectors.findIndex((s) => s.id === 'trail')
      if (v.sectorProgress[i] > 3 / 8) {
        this.met = true
        this.present = true
      }
    }
    if (!allowed) this.present = false

    // 被嚇到：Pip.dash 逃出畫面，這一區不再出現
    const fleeing = ctx.t - this.scaredAt
    if (fleeing < 0.9) {
      toWorld(a.pos, ctx, this.local.x + fleeing * fleeing * 14 * -ctx.side, this.local.y + fleeing * 5, this.local.z - fleeing * 9)
      a.want = fleeing < 0.7 ? 1 : 0
      if (fleeing > 0.7) this.present = false
      return
    }
    a.want = this.present ? 1 : 0
    if (!this.present && a.vis < 0.01) return

    // tag-along：落後 IRIS 1.2 單位、上下偷看；IRIS 在掃描（轉頭）時躲到另一側
    irisLocal(L, ctx)
    const hide = guide.state.mode === 'scan' ? 1 : -1
    // IRIS 睡著時（lullaby，MW-24）靠過來窩在旁邊
    const nap = guide.state.mode === 'sleep' ? 0.45 : 1
    L.x += hide * (ctx.portrait ? -1 : ctx.side) * 0.55 * nap
    L.y += (0.42 + Math.sin(ctx.t * 0.9) * 0.16) * nap
    L.z += 1.2 * nap
    this.local.lerp(L, Math.min(1, ctx.dt * 2))
    toWorld(a.pos, ctx, this.local.x, this.local.y, this.local.z)
    faceToSmooth(a, ctx.camera.position.x, ctx.camera.position.y, ctx.camera.position.z, ctx.dt * 4)
    // 比 IRIS 小一半
    a.scale = 0.32
    keepClear(a, ctx, 0.4)
    // 游標太快經過牠 → 嚇跑
    if (ctx.pointer.active && ctx.pointer.speed > PIP_SCARE_SPEED && a.vis > 0.6 && Math.hypot(ctx.pointer.x - a.sx, ctx.pointer.y - a.sy) < Math.max(40, a.sr * 1.5)) this.scare(ctx)
  }

  commit(ctx: Ctx): void {
    this.solo.apply(this.actors[0], ctx)
  }

  /** 點＝嚇到牠 */
  onPoke(_a: Actor, ctx: Ctx): void {
    this.scare(ctx)
  }

  dispose(): void {
    this.off()
    this.solo.dispose()
  }
}

export const createPip = (scene: Object3D, animations: AnimationClip[]): System => new Pip(scene, animations)
