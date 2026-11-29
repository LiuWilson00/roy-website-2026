/**
 * 背景交通（LIFE.md §2.1）：遠景航道 A／B 的貨船、偵察機、殖民船；內航道 C 的偵察機；停靠的補給艦；發射平台的拖車。
 * 全部 instancing（一種一個 draw call），都在 ships.glb。
 */
import { Quaternion, Vector3, type Object3D } from 'three'
import { lifeGeometry, lifeMaterial } from '../../../assets3d/life'
import { BODY_ANCHORS } from '../../../engine/galaxy'
import type { ShipKind } from '../../types'
import { hash, patrol, type Out3 } from '../behaviors'
import { FAR_DENSITY, FAR_SCALE, innerLaneShip, LANES, laneShip, MID_SCOUT_SECTORS, type LaneDef } from '../lanes'
import { allocate, residentCount, TOTAL_CAP, type LiveTier } from '../plan'
import { faceTo, Flock, makeActor, type Ctx, type System } from '../world'

const P: Out3 = [0, 0, 0]
const FWD = new Quaternion() // 機頭 −Z：跟訪客同向
const BACK = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI) // 逆向

/** 遠景：沿航道等速走，不可點、亮度 ≤ 0.5（不過 Bloom 門檻），不受禁區限制 */
class FarLane extends Flock {
  constructor(scene: Object3D, private kind: ShipKind, node: string, private lanes: readonly LaneDef[], count: number) {
    super(
      lifeGeometry(scene, `${node}_LOD1`),
      lifeMaterial({ strength: 0.45 }),
      Array.from({ length: count }, (_, i) => makeActor(kind, 'far', i * 7.31 + node.length, 2, false)),
      'none',
    )
  }
  update(ctx: Ctx): void {
    const show = FAR_DENSITY[ctx.sectorId][this.kind] ?? 0
    const camZ = ctx.camera.position.z
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      const lane = this.lanes[i % this.lanes.length]
      const fade = laneShip(P, lane, this.kind, a.seed, ctx.t, camZ, ctx.portrait)
      a.pos.set(P[0], P[1], P[2])
      a.quat.copy(lane.dir === -1 ? FWD : BACK)
      a.scale = FAR_SCALE[this.kind]
      a.want = i < show ? fade : 0
    }
  }
}

/** 內航道的偵察機（mid）：可點，被點到做一個桶滾 */
class InnerScouts extends Flock {
  constructor(scene: Object3D, count: number) {
    super(
      lifeGeometry(scene, 'Scout'),
      lifeMaterial({ strength: 1.3 }),
      Array.from({ length: count }, (_, i) => makeActor('scout', 'mid', 40 + i * 3.7, 1.1)),
      'z',
    )
  }
  update(ctx: Ctx): void {
    const on = MID_SCOUT_SECTORS.includes(ctx.sectorId) ? 1 : 0
    for (const a of this.actors) {
      const r = innerLaneShip(P, 'scout', a.seed, ctx.t, ctx.camera.position.z, ctx.portrait)
      a.pos.set(P[0], P[1], P[2])
      a.quat.copy(r.dir === -1 ? FWD : BACK)
      a.scale = 1.5
      a.want = on * r.fade
    }
  }
}

/** 補給艦停靠的位置（launch 平台旁、小行星帶、訊號站；都在天體那一側） */
export const TENDER_SPOTS: readonly Out3[] = [
  [BODY_ANCHORS.launchpad.pos[0] + 4.2, BODY_ANCHORS.launchpad.pos[1] + 2.6, BODY_ANCHORS.launchpad.pos[2] - 3],
  [BODY_ANCHORS['signal-station'].pos[0] - 0.5, BODY_ANCHORS['signal-station'].pos[1] + 3.4, BODY_ANCHORS['signal-station'].pos[2] - 4],
  [BODY_ANCHORS['asteroid-belt'].pos[0] + 8, BODY_ANCHORS['asteroid-belt'].pos[1] + 4, BODY_ANCHORS['asteroid-belt'].pos[2] + 6],
]

class Tenders extends Flock {
  constructor(scene: Object3D, count: number) {
    super(
      lifeGeometry(scene, 'Tender'),
      lifeMaterial({ strength: 1.2 }),
      Array.from({ length: Math.min(count, TENDER_SPOTS.length) }, (_, i) => makeActor('tender', 'mid', 60 + i, 1.2)),
    )
    for (const a of this.actors) a.lift = true
  }
  update(ctx: Ctx): void {
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      const c = TENDER_SPOTS[i]
      const ang = ctx.t * 0.12 + i * 2
      patrol(P, c[0], c[1], c[2], 1.4, 0.9, ang)
      a.pos.set(P[0], P[1], P[2])
      patrol(P, c[0], c[1], c[2], 1.4, 0.9, ang + 0.3)
      faceTo(a, P[0], P[1], P[2])
      a.want = Math.abs(ctx.camera.position.z - c[2]) < 120 ? 1 : 0
    }
  }
}

/** 發射平台上的拖車：在平台右半邊來回（左半邊是 Hero 的字） */
class PadTugs extends Flock {
  constructor(scene: Object3D, count: number) {
    super(
      lifeGeometry(scene, 'PadTug'),
      lifeMaterial({ strength: 1.6 }),
      Array.from({ length: count }, (_, i) => makeActor('pad-tug', 'mid', 80 + i, 0.5)),
    )
  }
  update(ctx: Ctx): void {
    const pad = BODY_ANCHORS.launchpad
    const near = ctx.camera.position.z > pad.pos[2] - 60 ? 1 : 0
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      const ang = ctx.t * (0.35 + hash(a.seed, 1) * 0.2) + i * 2.6
      const cx = pad.pos[0] + pad.radius * 0.5
      const cz = pad.pos[2] + (i === 0 ? 0.9 : -0.6)
      const y = pad.pos[1] + 0.34
      a.pos.set(cx + Math.cos(ang) * pad.radius * 0.3, y, cz + Math.sin(ang) * 0.5)
      faceTo(a, cx + Math.cos(ang + 0.25) * pad.radius * 0.3, y, cz + Math.sin(ang + 0.25) * 0.5)
      a.scale = 1.3
      a.want = near
    }
  }
}

/** ships.glb 載好之後建立全部的交通 */
export function createTraffic(scene: Object3D, tier: LiveTier, touch: boolean): System[] {
  const hauler = residentCount('hauler', tier, touch)
  const scout = residentCount('scout', tier, touch)
  const midScouts = Math.min(2, Math.floor(scout / 2))
  // 遠景的總上限：貨船優先，再來殖民船、偵察機
  const [nHauler, nArk, nScout] = allocate([hauler, residentCount('ark', tier, touch), scout - midScouts], TOTAL_CAP.far[tier])
  const systems: System[] = [
    new FarLane(scene, 'hauler', 'Hauler', [LANES.A, LANES.A, LANES.B], nHauler),
    new FarLane(scene, 'ark', 'Ark', [LANES.A], nArk),
    new FarLane(scene, 'scout', 'Scout', [LANES.B], nScout),
    new Tenders(scene, residentCount('tender', tier, touch)),
  ]
  if (midScouts > 0) systems.push(new InnerScouts(scene, midScouts))
  const tugs = residentCount('pad-tug', tier, touch)
  if (tugs > 0) systems.push(new PadTugs(scene, tugs))
  return systems
}
