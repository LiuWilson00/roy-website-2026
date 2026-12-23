/**
 * 在地居民（LIFE.md §2.2）：九顆作品星球各一種＋小行星帶的採礦機、訊號站的泊位引導員。
 * 有模型的 instancing（locals.glb）；幽靈光點與節點信使是程式畫的發光點。顏色吃該星球的強調色。
 */
import { Color, Quaternion, Vector3, type Object3D } from 'three'
import { lifeGeometry, lifeMaterial } from '../../../assets3d/life'
import { BODY_ANCHORS, bodyAccent } from '../../../engine/galaxy'
import type { BodyId, LocalKind } from '../../types'
import { duty, flicker, hash, hop, mix, orbit, pingPong, type Out3 } from '../behaviors'
import { berthAt, HAND } from '../berth'
import { residentCount, type LiveTier } from '../plan'
import { faceToSmooth, Flock, glowPoints, makeActor, POKE_DUR, setPointScale, type Actor, type Ctx, type GlowPoints, type System } from '../world'
import { Beams, Halos, Wake, type HaloSource } from './fx'

const P: Out3 = [0, 0, 0]
const N: Out3 = [0, 0, 0]

/** 模型本身只有 0.5 單位，在 3–4 單位的星球旁邊太小：放大（雛形的假設，可調） */
export const LOCAL_SCALE = 1.9
/** 離相機多遠以外不畫 */
const RANGE = 120

type Mode =
  | { type: 'orbit'; r: readonly [number, number]; tiltX: number; tiltZ: number; speed: number }
  /** 只在靠相機、靠畫面內側的那一段弧上來回（整圈繞的話大半時間在星球背面或畫面外） */
  | { type: 'arc'; r: number; tiltX: number; tiltZ: number; speed: number; swing: number }
  | { type: 'shuttle'; to: BodyId; period: number }
  | { type: 'moor'; spots: readonly Out3[]; sway: number }

interface LocalSpec {
  kind: LocalKind
  node: string
  body: BodyId
  mode: Mode
}

/** 行為的參數（半徑的單位＝天體半徑的倍數） */
export const LOCAL_SPECS: readonly LocalSpec[] = [
  { kind: 'survey-drone', node: 'SurveyDrone', body: 'planet-cadasu-pro', mode: { type: 'orbit', r: [1.45, 1.75], tiltX: 0.5, tiltZ: 0.2, speed: 0.2 } },
  { kind: 'sync-shuttle', node: 'SyncShuttle', body: 'planet-cadasu-saas', mode: { type: 'shuttle', to: 'planet-cadasu-pro', period: 10 } },
  { kind: 'lantern-ferry', node: 'LanternFerry', body: 'planet-ceg-community', mode: { type: 'orbit', r: [1.3, 1.5], tiltX: 0.3, tiltZ: -0.15, speed: 0.14 } },
  // 環帶行星的環：rotation [0.36, 0, −0.22]、外緣半徑 2.15（src/assets3d/bodies/planet-shangliu.tsx）
  { kind: 'ring-butler', node: 'RingButler', body: 'planet-shangliu', mode: { type: 'arc', r: 2.15, tiltX: 0.36, tiltZ: -0.22, speed: 0.22, swing: 0.7 } },
  // 軌道面幾乎正對相機：繞著星球的輪廓轉，不會躲到背面
  { kind: 'ledger-freighter', node: 'LedgerFreighter', body: 'planet-laushu', mode: { type: 'orbit', r: [1.5, 1.5], tiltX: 1.2, tiltZ: 0.1, speed: 0.09 } },
  {
    kind: 'exhibit-buoy',
    node: 'ExhibitBuoy',
    body: 'planet-virsody',
    // 展間行星在畫面左側：浮標排在星球的上下與畫面內側（+x）、偏相機這一面
    mode: { type: 'moor', sway: 0.12, spots: [[0.6, 1.35, 0.6], [-0.3, -1.4, 0.7], [1.25, 0.5, 0.9], [1.2, -0.7, 0.8], [-0.9, 1.3, 0.5]] },
  },
  {
    kind: 'rock-miner',
    node: 'RockMiner',
    body: 'asteroid-belt',
    mode: { type: 'moor', sway: 0.03, spots: [[0.42, 0.08, 0.5], [0.75, 0.1, 0.45]] },
  },
  // 位置與動作看泊位（../berth.ts）：待在泊位下方，用燈棒引導補給艦進出
  { kind: 'dock-hand', node: 'DockHand', body: 'signal-station', mode: { type: 'moor', sway: 0.06, spots: [[0, 0, 0]] } },
]

/**
 * MW-25 在地居民的招牌細節共用的光效層：發光線段（量測線、資料流、單據帶、亮帶、畫框）＋採礦機的火花。
 * 一定要排在各 Locals **前面**建立：update 先清空，各 Locals 在自己的 update 裡加線段，commit 一次送出。
 */
class LocalFx implements System {
  actors: Actor[] = []
  objects: Object3D[]
  beams = new Beams(160)
  sparks = new Wake(72)
  constructor() {
    this.objects = [this.beams.mesh, this.sparks.points]
  }
  update(): void {
    this.beams.reset()
  }
  commit(ctx: Ctx): void {
    this.beams.flush()
    this.sparks.commit(ctx, SPARK, ctx.fade)
  }
  dispose(): void {
    this.beams.dispose()
    this.sparks.dispose()
  }
}
const SPARK = new Color('#FFB547')
const PAPER = new Color('#FFE9DC')
const A3 = new Vector3()
const B3 = new Vector3()
const C3 = new Vector3()

class Locals extends Flock {
  private center: readonly [number, number, number]
  private radius: number
  private tint: Color
  /** 引導員看的方向（揮燈棒的側傾另外乘上去） */
  private aim = new Quaternion()
  constructor(scene: Object3D, private spec: LocalSpec, count: number, fallbackAccent: string, private fx: LocalFx) {
    const body = BODY_ANCHORS[spec.body]
    const accent = bodyAccent(spec.body, fallbackAccent)
    super(
      lifeGeometry(scene, spec.node),
      lifeMaterial({ accent, strength: 1.9, rim: 0.2, hull: spec.node }),
      Array.from({ length: count }, (_, i) => makeActor(spec.kind, 'mid', spec.node.length * 3.3 + i * 5.1, 0.45)),
    )
    this.tint = new Color(accent)
    this.center = body.pos
    this.radius = body.radius
    // 停泊的（浮標、採礦機、引導員）是定點：直式時搬進畫面上方
    if (spec.mode.type === 'moor' && spec.kind !== 'dock-hand') for (const a of this.actors) a.lift = true
  }
  update(ctx: Ctx): void {
    const [cx, cy, cz] = this.center
    const R = this.radius
    const near = ctx.camera.position.distanceTo(V.set(cx, cy, cz)) < RANGE + R ? 1 : 0
    const m = this.spec.mode
    const beams = this.fx.beams
    const kind = this.spec.kind
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      a.scale = LOCAL_SCALE
      a.want = near
      if (!near) continue
      const poked = ctx.t - a.pokeT < POKE_DUR
      if (m.type === 'orbit') {
        const r = mix(m.r[0], m.r[1], hash(a.seed, 1)) * R
        const tx = m.tiltX + (hash(a.seed, 2) - 0.5) * (m.r[0] === m.r[1] ? 0 : 0.5)
        const ang = ctx.t * m.speed * (0.8 + hash(a.seed, 3) * 0.4) + (i / this.actors.length) * Math.PI * 2 + hash(a.seed, 4)
        orbit(P, cx, cy, cz, r, tx, m.tiltZ, ang)
        orbit(N, cx, cy, cz, r, tx, m.tiltZ, ang + 0.08)
        a.pos.set(P[0], P[1], P[2])
        // 被點到：停下來轉向你
        if (poked) faceToSmooth(a, ctx.camera.position.x, ctx.camera.position.y, ctx.camera.position.z, ctx.dt * 8)
        else faceToSmooth(a, N[0], N[1], N[2], ctx.dt * 4)
        if (kind === 'survey-drone') {
          // 測繪：不時射一條量測線到地表（線上三道刻度）
          const d = duty(ctx.t, a.seed, 5.5, 1.8)
          if (d >= 0 && a.vis > 0.05) {
            const len = Math.hypot(P[0] - cx, P[1] - cy, P[2] - cz)
            const k = (R / len - 1) * Math.min(1, d * 3.5)
            const gain = Math.sin(d * Math.PI) * a.vis
            A3.set(P[0] + (P[0] - cx) * k, P[1] + (P[1] - cy) * k, P[2] + (P[2] - cz) * k)
            beams.add(P[0], P[1], P[2], A3.x, A3.y, A3.z, 0.035, SPARK, gain)
            for (let n = 1; n <= 3; n++) {
              B3.set(P[0], P[1], P[2]).lerp(A3, n / 3)
              C3.copy(ctx.camRight).multiplyScalar(n === 3 ? 0.3 : 0.14)
              beams.add(B3.x - C3.x, B3.y - C3.y, B3.z - C3.z, B3.x + C3.x, B3.y + C3.y, B3.z + C3.z, 0.03, SPARK, gain)
            }
          }
        } else if (kind === 'ledger-freighter') {
          // 單據帶：一串小方片沿著軌道跟在後面；被點到整串抖一下
          const shake = poked ? Math.sin(ctx.t * 40) * 0.12 : 0
          for (let n = 0; n < 11; n++) {
            const back = ang - (0.1 + n * 0.055) * (1.5 / m.r[0])
            orbit(N, cx, cy, cz, r, tx, m.tiltZ, back)
            A3.set(N[0], N[1] + Math.sin(ctx.t * 2.4 - n * 0.7) * 0.07 + shake * Math.sin(n * 1.9), N[2])
            orbit(N, cx, cy, cz, r, tx, m.tiltZ, back - 0.02)
            B3.set(N[0], N[1] + Math.sin(ctx.t * 2.4 - (n + 0.4) * 0.7) * 0.07 + shake * Math.sin(n * 1.9), N[2])
            beams.add(A3.x, A3.y, A3.z, B3.x, B3.y, B3.z, 0.13, n % 3 === 0 ? this.tint : PAPER, a.vis * (0.42 - n * 0.025), 0.12)
          }
        }
      } else if (m.type === 'arc') {
        const side = BODY_ANCHORS[this.spec.body].side
        const phase = ctx.t * m.speed + i * Math.PI + a.seed
        const ang = Math.PI / 2 + side * 0.45 + m.swing * Math.sin(phase)
        const dir = Math.sign(Math.cos(phase) || 1)
        orbit(P, cx, cy, cz, m.r * R, m.tiltX, m.tiltZ, ang)
        orbit(N, cx, cy, cz, m.r * R, m.tiltX, m.tiltZ, ang + 0.1 * dir)
        a.pos.set(P[0], P[1] + 0.35, P[2])
        if (poked) faceToSmooth(a, ctx.camera.position.x, a.pos.y, ctx.camera.position.z, ctx.dt * 8)
        else faceToSmooth(a, N[0], N[1] + 0.35, N[2], ctx.dt * 4)
        // 擦亮的亮帶：身後留一小段貼著行星環的光（越遠越淡）
        for (let n = 0; n < 8; n++) {
          orbit(N, cx, cy, cz, m.r * R, m.tiltX, m.tiltZ, ang - dir * n * 0.035)
          A3.set(N[0], N[1], N[2])
          orbit(N, cx, cy, cz, m.r * R, m.tiltX, m.tiltZ, ang - dir * (n + 1) * 0.035)
          beams.add(A3.x, A3.y, A3.z, N[0], N[1], N[2], 0.22, this.tint, a.vis * 0.55 * (1 - n / 8) ** 1.5, 0.1)
        }
      } else if (m.type === 'shuttle') {
        const to = BODY_ANCHORS[m.to]
        // 被點到：加速衝一趟（a.a 是額外的相位）
        if (poked) a.a += ctx.dt * 0.35
        const pp = pingPong(ctx.t + a.a * m.period, m.period, i / this.actors.length)
        // 兩顆星球表面外一點之間
        const dx = to.pos[0] - cx
        const dy = to.pos[1] - cy
        const dz = to.pos[2] - cz
        const len = Math.hypot(dx, dy, dz)
        const span = len - R * 1.25 - to.radius * 1.15
        const u = (R * 1.25 + pp.u * span) / len
        const arc = 1.2 + i * 0.8
        const lift = Math.sin(pp.u * Math.PI) * arc
        a.pos.set(cx + dx * u, cy + dy * u + lift, cz + dz * u)
        const ahead = pp.dir * 0.5
        faceToSmooth(a, a.pos.x + dx * ahead, a.pos.y + dy * ahead, a.pos.z + dz * ahead, ctx.dt * 5)
        // 虛線資料流：沿著同一條弧線流動的短線段
        const flow = (ctx.t * 0.35) % 1
        for (let n = 0; n < 14; n++) {
          const s0 = (n + flow) / 14
          const s1 = s0 + 0.028
          const u0 = (R * 1.25 + s0 * span) / len
          const u1 = (R * 1.25 + s1 * span) / len
          const edge = Math.sin(Math.min(1, s0) * Math.PI)
          beams.add(
            cx + dx * u0, cy + dy * u0 + Math.sin(s0 * Math.PI) * arc, cz + dz * u0,
            cx + dx * u1, cy + dy * u1 + Math.sin(Math.min(1, s1) * Math.PI) * arc, cz + dz * u1,
            0.05, this.tint, a.vis * 0.45 * (0.25 + 0.75 * edge),
          )
        }
      } else if (kind === 'dock-hand') {
        const b = berthAt(N, ctx.t)
        a.scale = HAND_SCALE
        a.pos.set(HAND[0], HAND[1] + Math.sin(ctx.t * 0.8) * 0.05, HAND[2])
        // 平常半側身看著泊位外面，被點到整個轉過來對你
        a.quat.copy(this.aim)
        const k = poked ? 0 : 3.2
        faceToSmooth(a, ctx.camera.position.x - k, a.pos.y, ctx.camera.position.z, ctx.dt * (poked ? 8 : 2))
        this.aim.copy(a.quat)
        // 進港、離港時左右揮燈棒；靠好之後只是慢慢飄
        const wave = b.phase === 'docked' || b.fade < 0.5 ? 0 : 1
        a.a += (wave - a.a) * Math.min(1, ctx.dt * 2)
        a.quat.multiply(TILT.setFromAxisAngle(FORWARD, Math.sin(ctx.t * 3.2) * 0.3 * a.a))
      } else {
        const s = m.spots[i % m.spots.length]
        const bob = Math.sin(ctx.t * 0.6 + a.seed) * m.sway
        a.pos.set(cx + s[0] * R, cy + s[1] * R + bob, cz + s[2] * R)
        // 停泊的：鏡頭慢慢跟著相機轉（浮標），被點到轉過來對你
        faceToSmooth(a, ctx.camera.position.x, a.pos.y, ctx.camera.position.z, ctx.dt * (poked ? 8 : 1.2))
        if (kind === 'rock-miner') {
          a.pos.x += Math.sin(ctx.t * 38 + a.seed) * 0.012
          // 鑽頭底下偶爾噴一小撮火花
          if (a.vis > 0.3 && duty(ctx.t, a.seed, 3.4, 0.6) >= 0 && Math.random() < ctx.dt * 40) {
            A3.set(a.pos.x, a.pos.y - 0.38 * a.scale, a.pos.z)
            this.fx.sparks.emit(A3, (Math.random() - 0.5) * 1.6, 0.4 + Math.random() * 1.2, (Math.random() - 0.5) * 1.6, 0.5 + Math.random() * 0.5, 0.07 + Math.random() * 0.08)
          }
        }
        if (kind === 'exhibit-buoy') {
          // 投出一小塊發光的畫框：被點到的 2.6 秒內，或平常輪流投一下
          const since = ctx.t - a.pokeT
          const d = since < 2.6 ? since / 2.6 : duty(ctx.t, a.seed, 11, 2.6)
          if (d >= 0 && a.vis > 0.05) {
            const grow = Math.min(1, d * 5)
            const gain = Math.min(1, (1 - d) * 4) * a.vis * 0.75
            const w = 0.75 * grow
            const h = 0.5 * grow
            // 畫框在浮標與相機之間、稍微往上
            A3.copy(ctx.camera.position).sub(a.pos).normalize().multiplyScalar(1.1).add(a.pos).addScaledVector(ctx.camUp, 0.75)
            const r = ctx.camRight
            const up = ctx.camUp
            for (let e = 0; e < 4; e++) {
              const sx0 = e === 0 || e === 3 ? -1 : 1
              const sy0 = e < 2 ? 1 : -1
              const sx1 = e === 0 || e === 1 ? 1 : -1
              const sy1 = e === 0 || e === 3 ? 1 : -1
              beams.add(
                A3.x + r.x * w * sx0 + up.x * h * sy0, A3.y + r.y * w * sx0 + up.y * h * sy0, A3.z + r.z * w * sx0 + up.z * h * sy0,
                A3.x + r.x * w * sx1 + up.x * h * sy1, A3.y + r.y * w * sx1 + up.y * h * sy1, A3.z + r.z * w * sx1 + up.z * h * sy1,
                0.04, this.tint, gain,
              )
              // 從鏡頭打到畫框四個角的投影光
              beams.add(a.pos.x, a.pos.y + 0.25, a.pos.z, A3.x + r.x * w * sx0 + up.x * h * sy0, A3.y + r.y * w * sx0 + up.y * h * sy0, A3.z + r.z * w * sx0 + up.z * h * sy0, 0.015, this.tint, gain * 0.3)
            }
          }
        }
      }
    }
  }
}
const V = new Vector3()
const TILT = new Quaternion()
const FORWARD = new Vector3(0, 0, 1)
/** 引導員跟補給艦同一個比例 */
const HAND_SCALE = 0.95

/** 在地居民身上的燈（模型 local；機頭 −Z、+Y 上）：燈籠、發光棒、採礦機頭燈 */
const LOCAL_LAMPS: Partial<Record<LocalKind, { at: HaloSource['at']; size: number; color: string | 'accent'; gain: number }>> = {
  'lantern-ferry': { at: [[0, 0.18, 0.36]], size: 0.9, color: '#FFB547', gain: 0.6 },
  'dock-hand': { at: [[-0.14, 0.42, 0], [0.14, 0.42, 0]], size: 0.3, color: '#5CFFB0', gain: 0.55 },
  'rock-miner': { at: [[0, 0.145, 0]], size: 0.5, color: '#FFB547', gain: 0.5 },
  'sync-shuttle': { at: [[0, 0, 0.36]], size: 0.5, color: 'accent', gain: 0.6 },
  'ledger-freighter': { at: [[-0.31, -0.1, 0.6], [0.31, -0.1, 0.6]], size: 0.45, color: '#FF8A7A', gain: 0.6 },
}

/* ───────────────────────── 程式畫的：幽靈光點、節點信使 ───────────────────────── */

const PV = new Vector3()
/** 二十面體的 12 個頂點（單位球上） */
const ICO: readonly Out3[] = (() => {
  const t = (1 + Math.sqrt(5)) / 2
  const raw: Out3[] = [
    [-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0],
    [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t],
    [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1],
  ]
  const len = Math.hypot(1, t)
  return raw.map((v): Out3 => [v[0] / len, v[1] / len, v[2] / len])
})()

class PointLocals implements System {
  actors: Actor[]
  objects: Object3D[]
  private gp: GlowPoints
  private color: Color
  private center: readonly [number, number, number]
  private radius: number
  constructor(private kind: 'wisp' | 'link-courier' | 'seat-lantern', body: BodyId, count: number, accent: string) {
    this.gp = glowPoints(count)
    this.objects = [this.gp.points]
    this.color = new Color(accent)
    this.center = BODY_ANCHORS[body].pos
    this.radius = BODY_ANCHORS[body].radius
    this.actors = Array.from({ length: count }, (_, i) => makeActor(kind, 'mid', (kind === 'wisp' ? 200 : kind === 'seat-lantern' ? 400 : 300) + i * 2.9, 0.5))
  }
  /** 節點信使：離游標最近的三個節點（lure < 0＝游標不在附近） */
  private lure = -1
  private lureNodes = [0, 1, 2]
  private findLure(ctx: Ctx): void {
    this.lure = -1
    if (this.kind !== 'link-courier' || !ctx.pointer.active) return
    const [cx, cy, cz] = this.center
    const k = this.radius * 1.04
    const best = [1e9, 1e9, 1e9]
    for (let n = 0; n < ICO.length; n++) {
      PV.set(cx + ICO[n][0] * k, cy + ICO[n][1] * k, cz + ICO[n][2] * k).project(ctx.camera)
      if (PV.z > 1) return
      const d = Math.hypot((PV.x * 0.5 + 0.5) * ctx.width - ctx.pointer.x, (-PV.y * 0.5 + 0.5) * ctx.height - ctx.pointer.y)
      for (let r = 0; r < 3; r++) {
        if (d < best[r]) {
          for (let q = 2; q > r; q--) {
            best[q] = best[q - 1]
            this.lureNodes[q] = this.lureNodes[q - 1]
          }
          best[r] = d
          this.lureNodes[r] = n
          break
        }
      }
    }
    // 最近的節點在游標 160px 內才算「游標在附近」
    if (best[0] < 160) this.lure = this.lureNodes[0]
  }
  update(ctx: Ctx): void {
    const [cx, cy, cz] = this.center
    const R = this.radius
    const near = Math.abs(ctx.camera.position.z - cz) < RANGE ? 1 : 0
    if (near) this.findLure(ctx)
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      a.want = near
      if (!near) continue
      if (this.kind === 'wisp') {
        // 霧殼外慢慢飄；游標靠近就淡出（a.a＝躲起來的程度），離開 1 秒後回來
        const ang = ctx.t * 0.05 * (hash(a.seed, 1) > 0.5 ? 1 : -1) + hash(a.seed, 2) * Math.PI * 2
        orbit(P, cx, cy, cz, R * (1.2 + hash(a.seed, 3) * 0.3), (hash(a.seed, 4) - 0.5) * 2.2, (hash(a.seed, 5) - 0.5) * 1.2, ang)
        a.pos.set(P[0], P[1] + Math.sin(ctx.t * 0.4 + a.seed) * 0.25, P[2])
        const close = ctx.pointer.active && Math.hypot(ctx.pointer.x - a.sx, ctx.pointer.y - a.sy) < 70 && ctx.t - a.pokeT > POKE_DUR
        if (close) a.b = ctx.t
        a.a += ((ctx.t - a.b < 1 ? 1 : 0) - a.a) * Math.min(1, ctx.dt * 5)
        a.c = flicker(a.seed, ctx.t) * (1 - a.a)
      } else if (this.kind === 'seat-lantern') {
        // MW-30 座艙燈：繞著舷窗行星的一圈（跟 HudRing 同傾角），一盞一盞輪流亮；被點到的那盞會亮一下（commit 的 pop）
        const n = this.actors.length
        const ang = ctx.t * -0.05 + (i / n) * Math.PI * 2
        const r = R * 1.62
        const x = Math.cos(ang) * r
        const z = Math.sin(ang) * r
        a.pos.set(cx + x, cy + z * Math.sin(0.38), cz + z * Math.cos(0.38))
        const slot = Math.floor(ctx.t / 2.6 + hash(a.seed, 6) * 7)
        const on = hash(a.seed, slot) > 0.35 ? 1 : 0.12
        a.a += (on - a.a) * Math.min(1, ctx.dt * 2.5)
        a.c = a.a
      } else {
        // 被點到：連跳三個節點（rush）
        const rush = ctx.t - a.pokeT < 1.2 ? 4 : 1
        const h = hop(a.seed, ctx.t, ICO.length, rush)
        const f = ICO[h.from]
        const t = ICO[h.to]
        const k = R * 1.04
        a.pos.set(cx + mix(f[0], t[0], h.u) * k, cy + mix(f[1], t[1], h.u) * k, cz + mix(f[2], t[2], h.u) * k)
        a.c = 0.75 + h.u * (1 - h.u) * 3
        // MW-25 被游標吸引：游標在星球附近時，往離游標最近的那幾個節點聚過去（a.a＝被吸引的程度）
        const pull = this.lure >= 0 && rush === 1 ? 1 : 0
        a.a += (pull - a.a) * Math.min(1, ctx.dt * 3)
        if (a.a > 0.01) {
          const n = ICO[this.lureNodes[i % 3]]
          a.pos.x = mix(a.pos.x, cx + n[0] * k, a.a * 0.9)
          a.pos.y = mix(a.pos.y, cy + n[1] * k, a.a * 0.9)
          a.pos.z = mix(a.pos.z, cz + n[2] * k, a.a * 0.9)
          a.c = Math.min(1, a.c + a.a * 0.3)
        }
      }
    }
  }
  commit(ctx: Ctx): void {
    const { position, color, size } = this.gp
    let any = false
    setPointScale(this.gp, ctx)
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i]
      const u = (ctx.t - a.pokeT) / POKE_DUR
      const pop = u > 0 && u < 1 ? Math.sin(u * Math.PI) : 0
      // 被點到的那顆炸開一下（放大變亮）再聚回來
      const bright = Math.min(1, a.c + pop) * a.vis
      if (bright > 0.01) any = true
      position[i * 3] = a.pos.x
      position[i * 3 + 1] = a.pos.y
      position[i * 3 + 2] = a.pos.z
      color[i * 3] = this.color.r * bright
      color[i * 3 + 1] = this.color.g * bright
      color[i * 3 + 2] = this.color.b * bright
      size[i] = (this.kind === 'wisp' ? 0.7 : this.kind === 'seat-lantern' ? 0.42 : 0.5) * (1 + pop * 2.2)
    }
    this.gp.points.visible = any
    if (any) this.gp.flush()
  }
  dispose(): void {
    this.gp.dispose()
  }
}

/** 不需要模型的在地居民（任何時候都可以建） */
export function createPointLocals(tier: LiveTier, touch: boolean, fallbackAccent: string): System[] {
  return [
    new PointLocals('wisp', 'planet-ghost', residentCount('wisp', tier, touch), bodyAccent('planet-ghost', fallbackAccent)),
    new PointLocals('link-courier', 'planet-hypelink', residentCount('link-courier', tier, touch), bodyAccent('planet-hypelink', fallbackAccent)),
    new PointLocals('seat-lantern', 'planet-window-seat', residentCount('seat-lantern', tier, touch), bodyAccent('planet-window-seat', fallbackAccent)),
  ]
}

/** locals.glb 載好之後建立有模型的在地居民 */
export function createLocals(scene: Object3D, tier: LiveTier, touch: boolean, fallbackAccent: string): System[] {
  const fx = new LocalFx()
  const locals = LOCAL_SPECS.map((spec) => new Locals(scene, spec, residentCount(spec.kind, tier, touch), fallbackAccent, fx))
  const lamps: HaloSource[] = []
  for (let i = 0; i < locals.length; i++) {
    const lamp = LOCAL_LAMPS[LOCAL_SPECS[i].kind]
    if (lamp) lamps.push({ actors: locals[i].actors, ...lamp })
  }
  // fx 要排第一個（update 先清空線段）
  return [fx, ...locals, new Halos(lamps)]
}
