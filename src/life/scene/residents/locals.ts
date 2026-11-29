/**
 * 在地居民（LIFE.md §2.2）：八顆作品星球各一種＋小行星帶的採礦機、訊號站的泊位引導員。
 * 有模型的 instancing（locals.glb）；幽靈光點與節點信使是程式畫的發光點。顏色吃該星球的強調色。
 */
import { Color, Vector3, type Object3D } from 'three'
import { lifeGeometry, lifeMaterial } from '../../../assets3d/life'
import { BODY_ANCHORS, bodyAccent } from '../../../engine/galaxy'
import type { BodyId, LocalKind } from '../../types'
import { flicker, hash, hop, mix, orbit, pingPong, type Out3 } from '../behaviors'
import { residentCount, type LiveTier } from '../plan'
import { faceToSmooth, Flock, glowPoints, makeActor, POKE_DUR, setPointScale, type Actor, type Ctx, type GlowPoints, type System } from '../world'

const P: Out3 = [0, 0, 0]
const N: Out3 = [0, 0, 0]

/** 模型本身只有 0.5 單位，在 3–4 單位的星球旁邊太小：放大（雛形的假設，可調） */
export const LOCAL_SCALE = 1.7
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
    mode: { type: 'moor', sway: 0.03, spots: [[0.42, 0.08, 0.5], [0.62, -0.12, 0.2], [0.3, 0.2, 0.05], [0.75, 0.1, 0.45]] },
  },
  { kind: 'dock-hand', node: 'DockHand', body: 'signal-station', mode: { type: 'moor', sway: 0.06, spots: [[-0.3, 1.15, 0.6], [-0.9, -0.6, 0.9]] } },
]

class Locals extends Flock {
  private center: readonly [number, number, number]
  private radius: number
  constructor(scene: Object3D, private spec: LocalSpec, count: number, fallbackAccent: string) {
    const body = BODY_ANCHORS[spec.body]
    super(
      lifeGeometry(scene, spec.node),
      lifeMaterial({ accent: bodyAccent(spec.body, fallbackAccent), strength: 1.8 }),
      Array.from({ length: count }, (_, i) => makeActor(spec.kind, 'mid', spec.node.length * 3.3 + i * 5.1, 0.45)),
    )
    this.center = body.pos
    this.radius = body.radius
    // 停泊的（浮標、採礦機、引導員）是定點：直式時搬進畫面上方
    if (spec.mode.type === 'moor') for (const a of this.actors) a.lift = true
  }
  update(ctx: Ctx): void {
    const [cx, cy, cz] = this.center
    const R = this.radius
    const near = ctx.camera.position.distanceTo(V.set(cx, cy, cz)) < RANGE + R ? 1 : 0
    const m = this.spec.mode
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
      } else if (m.type === 'arc') {
        const side = BODY_ANCHORS[this.spec.body].side
        const phase = ctx.t * m.speed + i * Math.PI + a.seed
        const ang = Math.PI / 2 + side * 0.45 + m.swing * Math.sin(phase)
        orbit(P, cx, cy, cz, m.r * R, m.tiltX, m.tiltZ, ang)
        orbit(N, cx, cy, cz, m.r * R, m.tiltX, m.tiltZ, ang + 0.1 * Math.sign(Math.cos(phase) || 1))
        a.pos.set(P[0], P[1] + 0.35, P[2])
        if (poked) faceToSmooth(a, ctx.camera.position.x, a.pos.y, ctx.camera.position.z, ctx.dt * 8)
        else faceToSmooth(a, N[0], N[1] + 0.35, N[2], ctx.dt * 4)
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
        const u = (R * 1.25 + pp.u * (len - R * 1.25 - to.radius * 1.15)) / len
        const lift = Math.sin(pp.u * Math.PI) * (1.2 + i * 0.8)
        a.pos.set(cx + dx * u, cy + dy * u + lift, cz + dz * u)
        const ahead = pp.dir * 0.5
        faceToSmooth(a, a.pos.x + dx * ahead, a.pos.y + dy * ahead, a.pos.z + dz * ahead, ctx.dt * 5)
      } else {
        const s = m.spots[i % m.spots.length]
        const bob = Math.sin(ctx.t * 0.6 + a.seed) * m.sway
        a.pos.set(cx + s[0] * R, cy + s[1] * R + bob, cz + s[2] * R)
        // 停泊的：鏡頭慢慢跟著相機轉（浮標），被點到轉過來對你
        faceToSmooth(a, ctx.camera.position.x, a.pos.y, ctx.camera.position.z, ctx.dt * (poked ? 8 : 1.2))
        if (this.spec.kind === 'dock-hand') a.stretch.set(1, 1 + Math.sin(ctx.t * 5 + a.seed) * 0.06, 1)
        if (this.spec.kind === 'rock-miner') a.pos.x += Math.sin(ctx.t * 38 + a.seed) * 0.012
      }
    }
  }
}
const V = new Vector3()

/* ───────────────────────── 程式畫的：幽靈光點、節點信使 ───────────────────────── */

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
  constructor(private kind: 'wisp' | 'link-courier', body: BodyId, count: number, accent: string) {
    this.gp = glowPoints(count)
    this.objects = [this.gp.points]
    this.color = new Color(accent)
    this.center = BODY_ANCHORS[body].pos
    this.radius = BODY_ANCHORS[body].radius
    this.actors = Array.from({ length: count }, (_, i) => makeActor(kind, 'mid', (kind === 'wisp' ? 200 : 300) + i * 2.9, 0.5))
  }
  update(ctx: Ctx): void {
    const [cx, cy, cz] = this.center
    const R = this.radius
    const near = Math.abs(ctx.camera.position.z - cz) < RANGE ? 1 : 0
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
      } else {
        // 被點到：連跳三個節點（rush）
        const rush = ctx.t - a.pokeT < 1.2 ? 4 : 1
        const h = hop(a.seed, ctx.t, ICO.length, rush)
        const f = ICO[h.from]
        const t = ICO[h.to]
        const k = R * 1.04
        a.pos.set(cx + mix(f[0], t[0], h.u) * k, cy + mix(f[1], t[1], h.u) * k, cz + mix(f[2], t[2], h.u) * k)
        a.c = 0.75 + h.u * (1 - h.u) * 3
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
      size[i] = (this.kind === 'wisp' ? 0.7 : 0.5) * (1 + pop * 2.2)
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
  ]
}

/** locals.glb 載好之後建立有模型的在地居民 */
export function createLocals(scene: Object3D, tier: LiveTier, touch: boolean, fallbackAccent: string): System[] {
  return LOCAL_SPECS.map((spec) => new Locals(scene, spec, residentCount(spec.kind, tier, touch), fallbackAccent))
}
