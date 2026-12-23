/**
 * MW-25 大型相遇的演員（時機與路徑在 ../stage.ts）：
 *   ShipPieces（ships.glb）  launch 三機掠過／origin 殖民船升起／trail 船隊超車／works 五機編隊／signal 進港船隊
 *   JellyBloom（creatures.glb） belt 水母群包圍 IRIS
 * 星鯨橫越（constellation）用的是原本那一隻星鯨，在 ./creatures.ts。
 *
 * 每一場開始時記下相機的位置（world 錨點），路徑是相機 local 的 → 演員待在世界裡，訪客繼續捲動就自然飛離。
 * 沒在演的時候 InstancedMesh 是隱藏的（不佔 draw call）。
 */
import { Matrix4, Quaternion, Vector3, type Object3D } from 'three'
import { lifeGeometry, lifeMaterial, type LifeMaterial } from '../../../assets3d/life'
import type { Out3 } from '../behaviors'
import { steerClear } from '../clear'
import { PIECE_CAST, pieceFade, piecePath, PIECES, stage, stageReady, type PieceId } from '../stage'
import { Flock, makeActor, type Actor, type Ctx, type System } from '../world'
import { Halos } from './fx'
import { engineGlow } from './ships'

const P: Out3 = [0, 0, 0]
const A = new Vector3()
const B = new Vector3()
const LOOK = new Matrix4()
const UP = new Vector3(0, 1, 0)
const ROLL = new Quaternion()
const Z = new Vector3(0, 0, 1)

/** 深度 d 的半個畫面（世界單位） */
function half(ctx: Ctx, d: number, out: { w: number; h: number }) {
  out.h = Math.tan((ctx.camera.fov * Math.PI) / 360) * d
  out.w = out.h * (ctx.width / ctx.height)
  return out
}
const HALF = { w: 0, h: 0 }

/** 每一場的船身半徑（讓路時多留的距離） */
const PIECE_CLEAR: Partial<Record<PieceId, number>> = { origin: 16, trail: 3.2, signal: 3.2 }

/** 共用：把 piecePath 的相機 local 位置放進世界（用這一場開始時的相機） */
export class Anchor {
  private m = new Matrix4()
  private key = -1
  side: 1 | -1 = 1
  /** 這一場剛開始（或換了一場）就重新記相機 */
  sync(ctx: Ctx): void {
    if (stage.t0 === this.key) return
    this.key = stage.t0
    this.m.copy(ctx.camera.matrixWorld)
    this.side = ctx.portrait ? 1 : ctx.side
  }
  place(out: Vector3, ctx: Ctx, id: PieceId, i: number, u: number): Vector3 {
    const depth = PIECE_CAST[id].depth
    const { w, h } = half(ctx, depth, HALF)
    piecePath(P, id, i, u, this.side, w, ctx.portrait ? h * 0.6 : h)
    // 直式：畫面很窄，整場往上半部收
    out.set(P[0], P[1] + (ctx.portrait ? h * 0.35 : 0), -depth + P[2]).applyMatrix4(this.m)
    // MW-31：船繞過天體，不從星球裡面穿過去
    if (PIECES[id].pack !== 'ships') return out
    P[0] = out.x
    P[1] = out.y
    P[2] = out.z
    steerClear(P, PIECE_CLEAR[id] ?? 2)
    return out.set(P[0], P[1], P[2])
  }
}

/** 一個演員沿路徑走：位置＋機頭朝前進方向＋轉彎時稍微側傾 */
function fly(a: Actor, anchor: Anchor, ctx: Ctx, id: PieceId, i: number, u: number, bank = 0): void {
  anchor.place(A, ctx, id, i, u)
  anchor.place(B, ctx, id, i, u + 0.01)
  a.pos.copy(A)
  if (B.distanceToSquared(A) > 1e-8) {
    a.quat.setFromRotationMatrix(LOOK.lookAt(A, B, UP))
    if (bank) a.quat.multiply(ROLL.setFromAxisAngle(Z, bank))
  }
}

class ShipPieces implements System {
  actors: Actor[]
  objects: Object3D[]
  private haulers: Flock
  private scouts: Flock
  private ark: Flock
  private halos: Halos
  private anchor = new Anchor()

  constructor(scene: Object3D) {
    this.haulers = new Flock(lifeGeometry(scene, 'Hauler'), lifeMaterial({ strength: 1.4, rim: 0.12, hull: 'Hauler' }), Array.from({ length: 5 }, (_, i) => makeActor('hauler', 'mid', 1100 + i * 3.1, 2.2)), 'z')
    this.scouts = new Flock(lifeGeometry(scene, 'Scout'), lifeMaterial({ strength: 1.6, rim: 0.12, hull: 'Scout' }), Array.from({ length: 5 }, (_, i) => makeActor('scout', 'mid', 1200 + i * 3.1, 1.1)), 'z')
    // 殖民船很遠（far 層：不受禁區限制，可以從面板的玻璃後面經過），亮度壓在 Bloom 門檻下
    this.ark = new Flock(lifeGeometry(scene, 'Ark'), lifeMaterial({ strength: 0.6, rim: 0.16, hull: 'Ark' }), [makeActor('ark', 'far', 1300, 8, false)], 'none')
    this.halos = new Halos([
      engineGlow('hauler', this.haulers.actors, false),
      engineGlow('scout', this.scouts.actors, false),
      { ...engineGlow('ark', this.ark.actors, true), gain: 0.55 },
    ])
    this.actors = [...this.haulers.actors, ...this.scouts.actors, ...this.ark.actors]
    this.objects = [...this.haulers.objects, ...this.scouts.objects, ...this.ark.objects, ...this.halos.objects]
    stageReady.add('ships')
  }

  update(ctx: Ctx): void {
    for (const a of this.actors) a.want = 0
    const id = stage.piece
    if (!id || PIECES[id].pack !== 'ships') return
    this.anchor.sync(ctx)
    const e = ctx.t - stage.t0
    const dur = PIECES[id].dur
    const u = e / dur
    const fade = pieceFade(e, dur)
    const H = this.haulers.actors
    const S = this.scouts.actors
    if (id === 'origin') {
      const a = this.ark.actors[0]
      fly(a, this.anchor, ctx, id, 0, u)
      a.scale = 2.4
      // MW-31：直式畫面太窄，這艘船只看得到一截、還蓋住母星，不演
      a.want = ctx.portrait ? 0 : fade
    } else if (id === 'trail' || id === 'signal') {
      for (let i = 0; i < 5; i++) {
        fly(H[i], this.anchor, ctx, id, i, u)
        H[i].scale = 1.9
        H[i].want = fade
      }
      const escorts = id === 'trail' ? 2 : 1
      for (let i = 0; i < escorts; i++) {
        fly(S[i], this.anchor, ctx, id, 5 + i, u, Math.sin(e * 0.9 + i * 2) * 0.25)
        S[i].scale = 2
        S[i].want = fade
      }
    } else {
      // launch 三機、works 五機
      const n = PIECE_CAST[id].count
      for (let i = 0; i < n; i++) {
        fly(S[i], this.anchor, ctx, id, i, u, -this.anchor.side * Math.sin(u * Math.PI) * 0.5)
        S[i].scale = id === 'works' ? 1.9 : 2.2
        S[i].want = fade
      }
    }
  }

  commit(ctx: Ctx): void {
    this.haulers.commit(ctx)
    this.scouts.commit(ctx)
    this.ark.commit(ctx)
    this.halos.commit(ctx)
    const id = stage.piece
    if (id && PIECES[id].pack === 'ships') stage.visible = this.actors.reduce((n, a) => n + (a.vis > 0.3 && a.onScreen ? 1 : 0), 0)
  }

  dispose(): void {
    stageReady.delete('ships')
    this.haulers.dispose()
    this.scouts.dispose()
    this.ark.dispose()
    this.halos.dispose()
  }
}

/** belt：水母群從下方升起、包圍 IRIS */
class JellyBloom implements System {
  actors: Actor[]
  objects: Object3D[]
  private flock: Flock
  private halos: Halos
  private anchor = new Anchor()

  constructor(scene: Object3D) {
    const n = PIECE_CAST.belt.count
    this.flock = new Flock(
      lifeGeometry(scene, 'Jelly'),
      lifeMaterial({ accent: '#9B7BFF', strength: 2, glass: 0.6, rim: 0.8, sway: 0.05, pulse: 0.35 }),
      Array.from({ length: n }, (_, i) => makeActor('jelly', 'mid', 1400 + i * 4.7, 0.55)),
      'none',
    )
    this.flock.mesh.renderOrder = 1
    this.actors = this.flock.actors
    this.halos = new Halos([{ actors: this.actors, at: [[0, 0.12, 0]], size: 1.6, color: 'accent', gain: 0.18 }])
    this.objects = [...this.flock.objects, ...this.halos.objects]
  }

  update(ctx: Ctx): void {
    for (const a of this.actors) a.want = 0
    if (stage.piece !== 'belt') return
    this.anchor.sync(ctx)
    const e = ctx.t - stage.t0
    const dur = PIECES.belt.dur
    const fade = pieceFade(e, dur)
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      this.anchor.place(a.pos, ctx, 'belt', i, e / dur)
      const pulse = Math.sin(ctx.t * 2.2 + a.seed)
      a.stretch.set(1 + pulse * 0.16, 1 - pulse * 0.13, 1 + pulse * 0.16)
      a.scale = 0.75 + ((i * 3) % 4) * 0.16
      a.want = fade
    }
  }

  commit(ctx: Ctx): void {
    ;(this.flock.mesh.material as LifeMaterial).userData.life.glow.value.copy(ctx.accent)
    this.flock.commit(ctx)
    this.halos.commit(ctx)
    if (stage.piece === 'belt') stage.visible = this.actors.reduce((n, a) => n + (a.vis > 0.3 && a.onScreen ? 1 : 0), 0)
  }

  dispose(): void {
    this.flock.dispose()
    this.halos.dispose()
  }
}

export const createShipPieces = (scene: Object3D): System => new ShipPieces(scene)
export const createJellyBloom = (scene: Object3D): System => new JellyBloom(scene)
