/**
 * 背景交通（LIFE.md §2.1）：遠景航道 A／B 的貨船、偵察機、殖民船；內航道 C 的偵察機；停靠的補給艦；發射平台的拖車。
 * 全部 instancing（一種一個 draw call），都在 ships.glb。
 */
import { Quaternion, Vector3, type Object3D } from 'three'
import { lifeGeometry, lifeMaterial } from '../../../assets3d/life'
import { BODY_ANCHORS } from '../../../engine/galaxy'
import type { ShipKind } from '../../types'
import { hash, patrol, type Out3 } from '../behaviors'
import { CONVOY, convoyShip, FAR_DENSITY, FAR_SCALE, innerLaneShip, LANES, laneShip, MID_HAULER_SECTORS, MID_SCOUT_SECTORS, type LaneDef } from '../lanes'
import { allocate, residentCount, TOTAL_CAP, type LiveTier } from '../plan'
import { faceTo, Flock, makeActor, type Ctx, type System } from '../world'
import { Halos, type HaloSource } from './fx'

const P: Out3 = [0, 0, 0]
const FWD = new Quaternion() // 機頭 −Z：跟訪客同向
const BACK = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI) // 逆向

/** 噴口在模型 local 的位置（機頭 −Z → 噴口在 +Z）；光暈與尾焰用 */
export const ENGINES: Record<ShipKind, readonly (readonly [number, number, number])[]> = {
  hauler: [[0, 0, 1.7]],
  scout: [[-0.07, 0, 0.56], [0.07, 0, 0.56]],
  tender: [[0, 0, 1.02]],
  ark: [[0, 0, 7.15]],
}
const ENGINE_COLOR: Record<ShipKind, string> = { hauler: '#3DE8FF', scout: '#3DE8FF', tender: '#3DE8FF', ark: '#7AA8FF' }
const ENGINE_SIZE: Record<ShipKind, number> = { hauler: 0.95, scout: 0.42, tender: 0.8, ark: 3.6 }

/** 一群船的推進器光暈＋尾焰。遠景的亮度壓低（LIFE §2.1：遠景不過 Bloom 門檻） */
export const engineGlow = (kind: ShipKind, actors: HaloSource['actors'], far: boolean): HaloSource => ({
  actors,
  at: ENGINES[kind],
  size: ENGINE_SIZE[kind],
  color: ENGINE_COLOR[kind],
  gain: far ? 0.4 : 0.7,
  trail: kind === 'ark' ? 2 : 3,
  gap: kind === 'ark' ? 1.4 : kind === 'scout' ? 0.22 : 0.42,
})

/**
 * 遠景：沿航道等速走，不可點、亮度 ≤ 0.5（不過 Bloom 門檻），不受禁區限制。
 * MW-25：貨船排成船隊（每隊 CONVOY.size 艘、梯形縱隊），偵察機是船隊兩側的護航機；殖民船照舊單獨走。
 */
class FarLane extends Flock {
  constructor(scene: Object3D, private kind: ShipKind, node: string, private lanes: readonly LaneDef[], count: number, detail = false) {
    super(
      lifeGeometry(scene, detail ? node : `${node}_LOD1`),
      lifeMaterial({ strength: 0.45, rim: 0.22, hull: detail ? node : undefined }),
      Array.from({ length: count }, (_, i) => makeActor(kind, 'far', i * 7.31 + node.length, 2, false)),
      'none',
    )
  }
  update(ctx: Ctx): void {
    const show = FAR_DENSITY[ctx.sectorId][this.kind] ?? 0
    const camZ = ctx.camera.position.z
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      let fade: number
      let dir: 1 | -1
      if (this.kind === 'hauler') {
        const convoy = Math.floor(i / CONVOY.size)
        const lane = this.lanes[convoy % this.lanes.length]
        fade = convoyShip(P, lane, 'hauler', convoy, i % CONVOY.size, ctx.t, camZ, ctx.portrait)
        dir = lane.dir
      } else if (this.kind === 'scout') {
        // 護航：跟著第 ⌊i/2⌋ 隊，一左一右、比領頭船高一點，慢慢上下飄
        const convoy = Math.floor(i / 2)
        const lane = this.lanes[convoy % this.lanes.length]
        fade = convoyShip(P, lane, 'hauler', convoy, 0.6 + (i % 2) * 1.4, ctx.t, camZ, ctx.portrait)
        const k = ctx.portrait ? 0.3 : 1
        P[0] += (i % 2 ? 1 : -1) * CONVOY.escort[0] * k
        P[1] += CONVOY.escort[1] * k + Math.sin(ctx.t * 0.5 + a.seed) * 0.8
        dir = lane.dir
      } else {
        const lane = this.lanes[i % this.lanes.length]
        fade = laneShip(P, lane, this.kind, a.seed, ctx.t, camZ, ctx.portrait)
        dir = lane.dir
      }
      a.pos.set(P[0], P[1], P[2])
      a.quat.copy(dir === -1 ? FWD : BACK)
      a.scale = FAR_SCALE[this.kind]
      // MW-31：直式的母星那一站很擠，殖民船不進來
      a.want = i < show && !(ctx.portrait && this.kind === 'ark' && ctx.sectorId === 'origin') ? fade : 0
    }
  }
}

/** 內航道的偵察機（mid）：可點，被點到做一個桶滾 */
class InnerScouts extends Flock {
  constructor(scene: Object3D, count: number) {
    super(
      lifeGeometry(scene, 'Scout'),
      lifeMaterial({ strength: 1.4, rim: 0.12, hull: 'Scout' }),
      Array.from({ length: count }, (_, i) => makeActor('scout', 'mid', 40 + i * 3.7, 1.1)),
      'z',
    )
  }
  update(ctx: Ctx): void {
    const on = MID_SCOUT_SECTORS.includes(ctx.sectorId) ? 1 : 0
    for (const a of this.actors) {
      const r = innerLaneShip(P, 'scout', a.seed, ctx.t, ctx.camera.position.z, ctx.portrait)
      a.pos.set(P[0], P[1] + Math.sin(ctx.t * 0.7 + a.seed) * 0.5, P[2])
      a.quat.copy(r.dir === -1 ? FWD : BACK)
      a.scale = 1.8
      a.want = on * r.fade
    }
  }
}

/** MW-25 內航道的貨船（mid）：離航線 14–22 單位，是看得清楚貨櫃與燈的那幾艘；可點（轉身晃一下） */
class InnerHaulers extends Flock {
  constructor(scene: Object3D, count: number) {
    super(
      lifeGeometry(scene, 'Hauler'),
      lifeMaterial({ strength: 1.3, rim: 0.12, hull: 'Hauler' }),
      Array.from({ length: count }, (_, i) => makeActor('hauler', 'mid', 140 + i * 5.3, 2.2)),
      'z',
    )
  }
  update(ctx: Ctx): void {
    const on = MID_HAULER_SECTORS.includes(ctx.sectorId) ? 1 : 0
    for (const a of this.actors) {
      const r = innerLaneShip(P, 'hauler', a.seed, ctx.t, ctx.camera.position.z, ctx.portrait)
      a.pos.set(P[0] * 1.15, P[1] + 2, P[2])
      a.quat.copy(r.dir === -1 ? FWD : BACK)
      a.scale = 1.7
      a.want = on * r.fade
    }
  }
}

/** 補給艦停靠的位置（launch 平台旁、小行星帶、訊號站；都在天體那一側） */
export const TENDER_SPOTS: readonly Out3[] = [
  // MW-31：開場的主角是母星與平台，補給艦退到遠處右上（原本貼在母星旁邊、跟它一樣大）
  [BODY_ANCHORS.launchpad.pos[0] + 14, BODY_ANCHORS.launchpad.pos[1] + 8.6, BODY_ANCHORS.launchpad.pos[2] - 18],
  [BODY_ANCHORS['signal-station'].pos[0] - 0.5, BODY_ANCHORS['signal-station'].pos[1] + 3.4, BODY_ANCHORS['signal-station'].pos[2] - 4],
  [BODY_ANCHORS['asteroid-belt'].pos[0] + 8, BODY_ANCHORS['asteroid-belt'].pos[1] + 4, BODY_ANCHORS['asteroid-belt'].pos[2] + 6],
]

class Tenders extends Flock {
  constructor(scene: Object3D, count: number) {
    super(
      lifeGeometry(scene, 'Tender'),
      lifeMaterial({ strength: 1.3, rim: 0.12, hull: 'Tender' }),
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
      a.scale = 1.4
      // 直式的開場畫面全是字，不放
      a.want = Math.abs(ctx.camera.position.z - c[2]) < 120 && !(i === 0 && ctx.portrait) ? 1 : 0
    }
  }
}

/** 發射平台上的拖車：在平台右半邊來回（左半邊是 Hero 的字） */
class PadTugs extends Flock {
  constructor(scene: Object3D, count: number) {
    super(
      lifeGeometry(scene, 'PadTug'),
      lifeMaterial({ strength: 1.6, rim: 0.12, hull: 'PadTug' }),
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
  const midHaulers = hauler >= 6 ? 2 : hauler >= 3 ? 1 : 0
  // 遠景的總上限：貨船優先，再來殖民船、偵察機
  const [nHauler, nArk, nScout] = allocate([hauler - midHaulers, residentCount('ark', tier, touch), scout - midScouts], TOTAL_CAP.far[tier])
  const haulers = new FarLane(scene, 'hauler', 'Hauler', [LANES.A, LANES.B, LANES.A], nHauler)
  // 殖民船只有一艘、又是全場最大的船：high 用完整的模型（看得到環上的窗與散熱板）
  const arks = new FarLane(scene, 'ark', 'Ark', [LANES.A], nArk, tier === 'high')
  const scouts = new FarLane(scene, 'scout', 'Scout', [LANES.A, LANES.B, LANES.A], nScout)
  const tenders = new Tenders(scene, residentCount('tender', tier, touch))
  const systems: System[] = [haulers, arks, scouts, tenders]
  const glow: HaloSource[] = [engineGlow('hauler', haulers.actors, true), engineGlow('ark', arks.actors, true), engineGlow('scout', scouts.actors, true), engineGlow('tender', tenders.actors, false)]
  if (midScouts > 0) {
    const inner = new InnerScouts(scene, midScouts)
    systems.push(inner)
    glow.push(engineGlow('scout', inner.actors, false))
  }
  if (midHaulers > 0) {
    const inner = new InnerHaulers(scene, midHaulers)
    systems.push(inner)
    glow.push(engineGlow('hauler', inner.actors, false))
  }
  const tugs = residentCount('pad-tug', tier, touch)
  if (tugs > 0) {
    const pad = new PadTugs(scene, tugs)
    systems.push(pad)
    // 拖車的警示燈
    glow.push({ actors: pad.actors, at: [[0.08, 0.29, 0.08]], size: 0.5, color: '#FFB547', gain: 0.7 })
  }
  systems.push(new Halos(glow))
  return systems
}
