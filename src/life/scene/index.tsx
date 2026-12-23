/**
 * 宇宙居民的 3D 層（MW-21，LIFE.md §2、§6）。從 src/engine/scene/index.tsx 以 lazy() 掛上；static tier 根本不會載到這裡。
 *
 * - 所有居民的位置在**這一個** useFrame 裡更新：各 System.update → 投影到螢幕＋禁區（keepOut）＋淡入淡出 → System.commit。
 * - 模型 pack 分批載：ships 一開始、creatures 離開 launch 之後、locals 進到星雲之後（或直接跳到後面）。low tier 不載 glb。
 * - MW-22／MW-23 的 3D：放 `./iris/index.tsx`、`./eggs/index.tsx`（預設匯出、props { tier }），這裡用 glob 掛；檔不存在就不掛。
 */
import { Component, lazy, Suspense, useEffect, useMemo, useState, type ComponentType, type ReactNode } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Vector3, type PerspectiveCamera } from 'three'
import { lifeTime, useLifePack } from '../../assets3d/life'
import { getSector, SECTORS } from '../../content'
import { BODY_ANCHORS, bodyAccent, guide, isTouch, voyage } from '../../engine'
import { bridge } from '../residents/bridge'
import { createInteraction } from './interaction'
import { aboveDrawer, bandBottom, keepOut, lensFade, liftToBand, PORTRAIT_BAND } from './keepOut'
import { ENCOUNTERS, type LiveTier } from './plan'
import { createBillboards } from './residents/billboards'
import { createCreatures, createPlankton } from './residents/creatures'
import { createLocals, createPointLocals } from './residents/locals'
import { createEncounter, createPip } from './residents/near'
import { createShipPieces } from './residents/setpieces'
import { createTraffic } from './residents/ships'
import { directStage, PIECES, stage, type PieceId } from './stage'
import { Precompile } from '../../engine/scene/Precompile'
import type { Ctx, System } from './world'

type Registry = Set<System>

// MW-22（機庫、IRIS 換裝）與 MW-23（彩蛋）的 3D：檔不存在時 glob 是空的
const extraModules = import.meta.glob<{ default: ComponentType<{ tier: LiveTier }> }>('./{iris,eggs}/index.tsx')
const extras = Object.entries(extraModules).map(([path, load]) => ({ path, Extra: lazy(load) }))

/** 一個 pack 壞掉（載入失敗）不可以讓整個場景掛掉 */
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch(err: unknown) {
    console.warn('[life] 居民載入失敗，略過這一批', err)
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

/** 建立一批 System、掛進場景與註冊表；卸載時清掉 */
function Systems({ registry, make, tier }: { registry: Registry; make: () => System[]; tier: LiveTier }) {
  const [list, setList] = useState<System[]>([])
  useEffect(() => {
    const made = make()
    made.forEach((s) => registry.add(s))
    setList(made)
    return () => {
      made.forEach((s) => {
        registry.delete(s)
        s.dispose()
      })
    }
  }, [registry, make])
  if (list.length === 0) return null
  return (
    <Precompile tier={tier}>
      {list.flatMap((s) => s.objects).map((o) => (
        <primitive key={o.uuid} object={o} />
      ))}
    </Precompile>
  )
}

interface PackProps {
  registry: Registry
  tier: LiveTier
  touch: boolean
}

function ShipsPack({ registry, tier, touch }: PackProps) {
  const { scene, animations } = useLifePack('ships')
  const make = useMemo(
    () => () => [...createTraffic(scene, tier, touch), ...(ENCOUNTERS[tier].length ? [createEncounter(scene, animations, tier)] : []), createShipPieces(scene)],
    [scene, animations, tier, touch],
  )
  return <Systems tier={tier} registry={registry} make={make} />
}

function CreaturesPack({ registry, tier, touch }: PackProps) {
  const { scene, animations } = useLifePack('creatures')
  const make = useMemo(() => () => [...createCreatures(scene, animations, tier, touch), createPip(scene, animations)], [scene, animations, tier, touch])
  return <Systems tier={tier} registry={registry} make={make} />
}

function LocalsPack({ registry, tier, touch }: PackProps) {
  const { scene } = useLifePack('locals')
  const make = useMemo(() => () => createLocals(scene, tier, touch, getSector('works').accent), [scene, tier, touch])
  return <Systems tier={tier} registry={registry} make={make} />
}

/** 不需要模型的：螢游群、幽靈光點、節點信使；low tier 再加圖卡版的居民 */
function Procedural({ registry, tier, touch }: PackProps) {
  const make = useMemo(
    () => () => [createPlankton(tier, touch), ...createPointLocals(tier, touch, getSector('works').accent), ...(tier === 'low' ? [createBillboards(touch)] : [])],
    [tier, touch],
  )
  return <Systems tier={tier} registry={registry} make={make} />
}

/** 走到第幾區才載哪個 pack（只增不減） */
function useReached(): number {
  const [reached, setReached] = useState(voyage.state.sectorIndex)
  useEffect(() => voyage.onSector((s) => setReached((r) => Math.max(r, s.sectorIndex))), [])
  return reached
}

const CONSTELLATION = SECTORS.findIndex((s) => s.id === 'constellation')

export default function LifeScene({ tier }: { tier: LiveTier }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const registry = useMemo<Registry>(() => new Set(), [])
  const touch = useMemo(() => isTouch(), [])
  const reached = useReached()
  const mem = useMemo(
    () => ({
      t: 0,
      /** ?debug=1：這個 useFrame 每幀花多久（ms，指數平均；LIFE §6.4 的 CPU 預算，MW-24 量） */
      debug: false,
      cpu: 0,
      /** ?debug=1 的 __lifeOff(true)：整個居民層先藏起來（量「居民多出幾個 draw call」用） */
      off: false,
      arrivedAt: -1e6,
      hadStation: false,
      v: new Vector3(),
      band: [0, 0] as [number, number],
      bottom: PORTRAIT_BAND.bottom as number,
      target: new Color(),
      ctx: {
        t: 0,
        dt: 0,
        camera,
        width: 1,
        height: 1,
        dpr: 1,
        portrait: false,
        side: 1,
        hasStation: false,
        sectorId: voyage.state.sectorId,
        sinceArrive: 1e6,
        fade: 1,
        tier,
        touch,
        pointer: { x: 0, y: 0, active: false, speed: 0 },
        camRight: new Vector3(1, 0, 0),
        camUp: new Vector3(0, 1, 0),
        camFwd: new Vector3(0, 0, -1),
        accent: new Color(getSector(voyage.state.sectorId).accent),
      } as Ctx,
    }),
    [camera, tier, touch],
  )

  const [interaction, setInteraction] = useState<ReturnType<typeof createInteraction> | null>(null)
  useEffect(() => {
    const made = createInteraction(registry)
    setInteraction(made)
    return () => made.dispose()
  }, [registry])

  // 驗收腳本用（?debug=1）：每隻居民現在在螢幕的哪裡
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('debug') !== '1') return
    const actors = () =>
      [...registry].flatMap((s) => s.actors.map((a) => ({ kind: a.kind, layer: a.layer, pokeable: a.pokeable, x: a.sx, y: a.sy, r: a.sr, vis: a.vis, onScreen: a.onScreen })))
    // 大型相遇（MW-25）：__lifeSetpiece('trail') 直接演那一場；__lifeSetpieceState() 看現在演到哪
    const setpiece = (id: PieceId) => (id in PIECES ? ((stage.request = id), true) : false)
    const setpieceState = () => ({ piece: stage.piece, visible: stage.visible, played: Object.keys(stage.played) })
    mem.debug = true
    Object.assign(window, { __lifeActors: actors, __lifeSetpiece: setpiece, __lifeSetpieceState: setpieceState, __lifeCpu: () => mem.cpu, __lifeOff: (on: boolean) => (mem.off = on) })
  }, [registry, mem])

  useFrame((state, delta) => {
    if (!interaction) return
    if (mem.off) {
      for (const sys of registry) for (const o of sys.objects) o.visible = false
      return
    }
    const t0 = mem.debug ? performance.now() : 0
    const v = voyage.state
    const ctx = mem.ctx
    // 用累積的 delta（分頁不可見時不前進，回來不會看到船瞬移）
    const dt = Math.min(delta, 0.1)
    mem.t += dt
    ctx.t = mem.t
    ctx.dt = dt
    ctx.camera = camera
    ctx.width = state.size.width
    ctx.height = state.size.height
    ctx.dpr = state.viewport.dpr
    ctx.portrait = ctx.width / ctx.height < 0.8
    ctx.tier = tier
    const st = v.station
    ctx.hasStation = !!st
    ctx.side = st?.bodyId ? BODY_ANCHORS[st.bodyId].side : 1
    ctx.sectorId = v.sectorId
    if (ctx.hasStation && !mem.hadStation) mem.arrivedAt = mem.t
    mem.hadStation = ctx.hasStation
    ctx.sinceArrive = ctx.hasStation ? mem.t - mem.arrivedAt : 1e6
    // 曲速、跳站、case study／機庫開著：全部淡出
    ctx.fade = v.warp > 0.15 || v.jumping || v.locked ? 0 : 1
    ctx.pointer = interaction.pointer
    camera.updateMatrixWorld()
    ctx.camRight.setFromMatrixColumn(camera.matrixWorld, 0)
    ctx.camUp.setFromMatrixColumn(camera.matrixWorld, 1)
    ctx.camFwd.setFromMatrixColumn(camera.matrixWorld, 2).negate()
    const def = getSector(v.sectorId)
    mem.target.set(st?.bodyId && st.sectorId === 'works' ? bodyAccent(st.bodyId, def.accent) : def.accent)
    ctx.accent.lerp(mem.target, 1 - Math.exp(-dt * 2.2))
    lifeTime.value = mem.t
    // 大型相遇的導演（MW-25）：決定現在演哪一場；演員在各 System 裡自己看 stage.piece
    directStage({ sectorId: ctx.sectorId, hasStation: ctx.hasStation, sinceArrive: ctx.sinceArrive, blocked: ctx.fade < 0.5, t: mem.t })

    for (const sys of registry) sys.update(ctx)

    // 直式的帶子下緣：跟著面板上緣走（平滑過，到站／離站時不會跳）
    mem.bottom += (bandBottom(ctx.hasStation, bridge.state.panelTop) - mem.bottom) * (1 - Math.exp(-dt * 3))

    // 投影到螢幕＋禁區＋淡入淡出
    const perUnit = ctx.height / (2 * Math.tan((camera.fov * Math.PI) / 360))
    for (const sys of registry) {
      for (const a of sys.actors) {
        mem.v.copy(a.pos).project(camera)
        // 直式：定點的居民搬進畫面上方（下方是抽屜、畫面又窄），深度不變
        if (ctx.portrait && a.lift && mem.v.z > -1 && mem.v.z < 1) {
          liftToBand(mem.v.x, mem.v.y, mem.bottom, mem.band)
          mem.v.x = mem.band[0]
          mem.v.y = mem.band[1]
          a.pos.copy(mem.v).unproject(camera)
          mem.v.copy(a.pos).project(camera)
        }
        a.depth = a.pos.distanceTo(camera.position)
        let clear = a.layer === 'far' || a.fixed ? 1 : keepOut(mem.v.x, mem.v.y, ctx.side, ctx.portrait, ctx.hasStation, v.locked)
        // 保險：有些站的卡片比規格的 58% 高，照 DOM 量到的面板上緣
        if (ctx.portrait && ctx.hasStation && a.layer !== 'far' && !a.fixed) clear = Math.min(clear, aboveDrawer(mem.v.y, bridge.state.panelTop))
        // 到站後中景不可以貼著鏡頭（換場時照樣可以從旁邊掠過）
        if (ctx.hasStation && a.layer === 'mid' && !a.fixed) clear = Math.min(clear, lensFade(a.depth, a.hitR * a.scale))
        // 小行星帶被選中的那顆石頭周圍（半徑＋自己的大小）淡出
        const av = bridge.state.avoid
        if (av.r && a.layer !== 'far') {
          const sx = (mem.v.x * 0.5 + 0.5) * ctx.width
          const sy = (-mem.v.y * 0.5 + 0.5) * ctx.height
          clear = Math.min(clear, Math.min(1, Math.max(0, (Math.hypot(sx - av.x, sy - av.y) - av.r - a.sr * 0.6) / 24)))
        }
        const target = a.want * clear * ctx.fade
        // 淡出 0.3 秒、淡入 0.8 秒
        a.vis += (target - a.vis) * (1 - Math.exp(-dt * (target < a.vis ? 10 : 3.6)))
        if (a.vis < 0.004) a.vis = 0
        a.sx = (mem.v.x * 0.5 + 0.5) * ctx.width
        a.sy = (-mem.v.y * 0.5 + 0.5) * ctx.height
        a.sr = (a.hitR * a.scale * perUnit) / Math.max(0.1, a.depth)
        a.onScreen = a.vis > 0.05 && mem.v.z < 1 && mem.v.z > -1 && a.sx > -a.sr && a.sx < ctx.width + a.sr && a.sy > -a.sr && a.sy < ctx.height + a.sr
      }
    }

    interaction.update(ctx)
    for (const sys of registry) sys.commit(ctx)
    bridge.tick(!!guide.state.line)
    if (mem.debug) mem.cpu += (performance.now() - t0 - mem.cpu) * 0.05
  })

  const pack = { registry, tier, touch }
  return (
    <>
      <Procedural {...pack} />
      {tier !== 'low' && (
        <>
          <Boundary>
            <Suspense fallback={null}>
              <ShipsPack {...pack} />
            </Suspense>
          </Boundary>
          {reached >= 1 && (
            <Boundary>
              <Suspense fallback={null}>
                <CreaturesPack {...pack} />
              </Suspense>
            </Boundary>
          )}
          {reached >= CONSTELLATION && (
            <Boundary>
              <Suspense fallback={null}>
                <LocalsPack {...pack} />
              </Suspense>
            </Boundary>
          )}
        </>
      )}
      {extras.map(({ path, Extra }) => (
        <Boundary key={path}>
          <Suspense fallback={null}>
            <Extra tier={tier} />
          </Suspense>
        </Boundary>
      ))}
    </>
  )
}
