/**
 * low tier 的居民（LIFE.md §2.8）：不載 glb，把收集冊圖貼在面向相機的面片上慢速平移。
 * 可以點（算進收集冊），沒有動作、只有 ClickSpark 與台詞。圖飛近了才載。
 */
import { Sprite, SpriteMaterial, TextureLoader, type Object3D } from 'three'
import { lifeCardUrl } from '../../../assets3d/life'
import { isOnStage } from '../../../content/voyage'
import { BODY_ANCHORS } from '../../../engine/galaxy'
import type { ResidentKind, ShipKind } from '../../types'
import { figure8, orbit, rise, type Out3 } from '../behaviors'
import { FAR_DENSITY, LANES, laneShip, type LaneDef } from '../lanes'
import { residentCount } from '../plan'
import { makeActor, type Actor, type Ctx, type System } from '../world'
import { JELLY_SPOTS, WHALE } from './creatures'
import { LOCAL_SPECS } from './locals'
import { TENDER_SPOTS } from './ships'

const P: Out3 = [0, 0, 0]
const loader = new TextureLoader()

interface Card {
  actor: Actor
  sprite: Sprite
  loaded: boolean
  size: number
  place(ctx: Ctx, a: Actor): void
}

class Billboards implements System {
  actors: Actor[] = []
  objects: Object3D[] = []
  private cards: Card[] = []

  add(kind: ResidentKind, layer: 'far' | 'mid', size: number, hitR: number, place: Card['place']) {
    const actor = makeActor(kind, layer, this.cards.length * 3.3 + 1, hitR, layer === 'mid')
    actor.lift = layer === 'mid'
    const sprite = new Sprite(new SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0 }))
    sprite.visible = false
    this.cards.push({ actor, sprite, loaded: false, size, place })
    this.actors.push(actor)
    this.objects.push(sprite)
  }

  update(ctx: Ctx): void {
    for (const c of this.cards) c.place(ctx, c.actor)
  }

  commit(): void {
    for (const c of this.cards) {
      const { actor: a, sprite } = c
      const mat = sprite.material
      if (a.want > 0 && !c.loaded) {
        c.loaded = true
        loader.load(lifeCardUrl(a.kind), (t) => {
          mat.map = t
          mat.needsUpdate = true
        })
      }
      sprite.visible = a.vis > 0.01 && !!mat.map
      if (!sprite.visible) continue
      sprite.position.copy(a.pos)
      sprite.scale.setScalar(c.size)
      // 遠景亮度 ≤ 0.5
      mat.opacity = a.vis * (a.layer === 'far' ? 0.5 : 1)
    }
  }

  dispose(): void {
    for (const c of this.cards) {
      c.sprite.material.map?.dispose()
      c.sprite.material.dispose()
    }
  }
}

export function createBillboards(touch: boolean): System {
  const b = new Billboards()
  // 遠景 ≤ 4：兩艘貨船、一艘殖民船、一架偵察機
  const far: readonly [ShipKind, LaneDef, number, number][] = [
    ['hauler', LANES.A, 0, 9],
    ['hauler', LANES.B, 1, 9],
    ['ark', LANES.A, 0, 24],
    ['scout', LANES.B, 0, 5],
  ]
  for (const [kind, lane, index, size] of far) {
    b.add(kind, 'far', size, 2, (ctx, a) => {
      const fade = laneShip(P, lane, kind, a.seed, ctx.t, ctx.camera.position.z, ctx.portrait)
      a.pos.set(P[0], P[1], P[2])
      a.want = index < Math.min(FAR_DENSITY[ctx.sectorId][kind] ?? 0, 2) ? fade : 0
    })
  }
  // 在地居民：每顆天體旁邊一張，慢慢繞
  const locals: readonly { kind: ResidentKind; body: keyof typeof BODY_ANCHORS }[] = [
    ...LOCAL_SPECS.map((s) => ({ kind: s.kind as ResidentKind, body: s.body })),
    { kind: 'wisp', body: 'planet-ghost' },
    { kind: 'link-courier', body: 'planet-hypelink' },
  ]
  for (const { kind, body } of locals) {
    if (!isOnStage(body)) continue
    if (residentCount(kind, 'low', touch) < 1) continue
    const anchor = BODY_ANCHORS[body]
    const r = kind === 'rock-miner' ? 0.55 : kind === 'ring-butler' ? 2.15 : 1.6
    b.add(kind, 'mid', 1.7, 0.75, (ctx, a) => {
      // 待在天體靠相機、靠外側的那一小段弧上來回
      const ang = Math.PI / 2 - anchor.side * (0.5 + Math.sin(ctx.t * 0.08 + a.seed) * 0.35)
      orbit(P, anchor.pos[0], anchor.pos[1], anchor.pos[2], anchor.radius * r, 0.3, 0, ang)
      a.pos.set(P[0], P[1] + anchor.radius * 0.5, P[2])
      a.want = Math.abs(ctx.camera.position.z - anchor.pos[2]) < 110 ? 1 : 0
    })
  }
  // 生物：水母兩隻、星鯨一隻；補給艦一艘（訊號站）
  for (let i = 0; i < Math.min(2, residentCount('jelly', 'low', touch)); i++) {
    const spot = JELLY_SPOTS[i]
    b.add('jelly', 'mid', 1.8, 0.8, (ctx, a) => {
      const up = rise(ctx.t, 0.2, spot.r[1] * 2, a.seed * 0.1)
      a.pos.set(spot.c[0], spot.c[1] + up.y, spot.c[2])
      a.want = Math.abs(ctx.camera.position.z - spot.c[2]) < 100 ? up.fade : 0
    })
  }
  b.add('whale', 'mid', 11, 4, (ctx, a) => {
    figure8(P, WHALE.c[0], WHALE.c[1], WHALE.c[2], WHALE.a, WHALE.b, WHALE.bob, (ctx.t * Math.PI * 2) / WHALE.period)
    a.pos.set(P[0], P[1], P[2])
    a.want = Math.abs(ctx.camera.position.z - WHALE.c[2]) < 130 ? 1 : 0
  })
  const dock = TENDER_SPOTS[1]
  b.add('tender', 'mid', 2.6, 1.1, (ctx, a) => {
    a.pos.set(dock[0] + Math.sin(ctx.t * 0.1) * 1.2, dock[1], dock[2])
    a.want = Math.abs(ctx.camera.position.z - dock[2]) < 110 ? 1 : 0
  })
  return b
}
