/**
 * IRIS 的外觀套到模型上（MW-22，LIFE.md §4.3）：塗裝（改具名材質的顏色與表面）＋零件換裝（iris-parts.glb）。
 * 由 `src/engine/scene/Guide.tsx` lazy 掛上（外觀不是原廠、或開過機庫才載）。外觀從 `guide.state.look` 讀——
 * 那是機庫（src/life/hangar/Dom.tsx）把 lifeStore 的外觀解析成顏色與節點名稱後寫進去的，這裡不 import 清單。
 * 發光色、推進器亮度由 Guide.tsx 每幀處理；這裡換完零件呼叫 `onChange()` 讓它重新找發光件。
 */
import { Suspense, useEffect, useMemo, useState, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, EdgesGeometry, Group, LineBasicMaterial, LineSegments, type Mesh, type MeshStandardMaterial, type Object3D } from 'three'
import { PART_MOUNTS, partNodeNames, useLifePack } from '../../../assets3d/life'
import { plateIris } from '../../../assets3d/lib/irisHull'
import { guide, type GuideLook, type GuidePaint } from '../../../engine/guide'
import { PAINT_KEYS, finishParams, swapScale, type PaintKey } from './math'
import type { PartSlot } from '../../types'

const SLOTS: readonly PartSlot[] = ['thruster', 'antenna', 'wing', 'charm']
const EDGES = 'IrisEdges'

interface Orig {
  color: Color
  roughness: number
  transparent: boolean
  opacity: number
  emissive: Color
  emissiveIntensity: number
}

const origOf = (m: MeshStandardMaterial): Orig =>
  (m.userData.irisOrig ??= {
    color: m.color.clone(),
    roughness: m.roughness,
    transparent: m.transparent,
    opacity: m.opacity,
    emissive: m.emissive.clone(),
    emissiveIntensity: m.emissiveIntensity,
  } satisfies Orig)

function restore(m: MeshStandardMaterial) {
  const o = m.userData.irisOrig as Orig | undefined
  if (!o) return
  m.color.copy(o.color)
  m.roughness = o.roughness
  m.transparent = o.transparent
  m.opacity = o.opacity
  m.emissive.copy(o.emissive)
  m.emissiveIntensity = o.emissiveIntensity
  m.needsUpdate = true
}

function removeEdges(root: Object3D) {
  const found: LineSegments[] = []
  root.traverse((o) => {
    if (o.name === EDGES) found.push(o as LineSegments)
  })
  for (const e of found) {
    e.removeFromParent()
    e.geometry.dispose()
  }
}

/** 塗裝：顏色 0.4 秒內插過去（LIFE.md §4.2 的替代做法），表面參數直接換 */
function Paint({ model, look, version }: { model: RefObject<Group | null>; look: GuideLook; version: number }) {
  const mem = useMemo(
    () => ({
      mats: new Map<MeshStandardMaterial, PaintKey>(),
      meshes: [] as Mesh[],
      target: new Color(),
      edge: new LineBasicMaterial({ color: '#3de8ff', transparent: true, opacity: 0.85 }),
      scanAt: -10,
      dirty: true,
      paint: null as GuidePaint | null,
    }),
    [],
  )
  useEffect(() => {
    mem.dirty = true
    mem.paint = look.paint
  }, [mem, look.paint, version])
  useEffect(() => {
    mem.edge.color.set(look.glow)
  }, [mem, look.glow])
  useEffect(
    () => () => {
      for (const m of mem.mats.keys()) restore(m)
      const root = model.current
      if (root) removeEdges(root)
      mem.edge.dispose()
    },
    [mem, model],
  )

  useFrame((state, dt) => {
    const root = model.current
    if (!root) return
    const now = state.clock.elapsedTime
    // 模型可能晚到（glb 還在載）、零件會換：有變動時重找，另外每秒補找一次
    if (mem.dirty || now - mem.scanAt > 1) {
      mem.scanAt = now
      const seen = new Map<MeshStandardMaterial, PaintKey>()
      mem.meshes.length = 0
      root.traverse((o) => {
        const mesh = o as Mesh
        if (!mesh.isMesh) return
        const m = mesh.material as MeshStandardMaterial
        const key = m?.name as PaintKey
        if (!PAINT_KEYS.includes(key)) return
        seen.set(m, key)
        mem.meshes.push(mesh)
      })
      const paint = mem.paint
      for (const [m, key] of seen) {
        const orig = origOf(m)
        const fresh = !mem.mats.has(m)
        if (fresh || mem.dirty) {
          const f = finishParams(paint?.finish ?? 'solid', key)
          m.roughness = f.roughness ?? orig.roughness
          m.transparent = f.opacity != null ? true : orig.transparent
          m.opacity = f.opacity ?? orig.opacity
          if (f.emissive != null && paint) {
            m.emissive.set(paint[key === 'Hull' ? 'hull' : key === 'Nacelle' ? 'nacelle' : key === 'Wing' ? 'wing' : 'dark'])
            m.emissiveIntensity = f.emissive
          } else {
            m.emissive.copy(orig.emissive)
            m.emissiveIntensity = orig.emissiveIntensity
          }
          m.needsUpdate = true
        }
        // 剛掛上來的零件直接是現在的顏色，不要從上次的顏色慢慢變
        if (fresh) m.color.copy(paint ? mem.target.set(colorOf(paint, key)) : orig.color)
      }
      mem.mats = seen
      // 藍圖線框：機身色的網格各加一層邊線
      const wantEdges = paint?.finish === 'blueprint'
      for (const mesh of mem.meshes) {
        const has = mesh.children.find((c) => c.name === EDGES)
        if (wantEdges && !has) {
          const lines = new LineSegments(new EdgesGeometry(mesh.geometry, 28), mem.edge)
          lines.name = EDGES
          lines.raycast = () => undefined
          mesh.add(lines)
        }
      }
      if (!wantEdges && mem.dirty) removeEdges(root)
      mem.dirty = false
    }
    const k = 1 - Math.exp(-dt * 9)
    for (const [m, key] of mem.mats) {
      const paint = mem.paint
      if (paint) m.color.lerp(mem.target.set(colorOf(paint, key)), k)
      else m.color.lerp((m.userData.irisOrig as Orig).color, k)
    }
  })
  return null
}

const colorOf = (paint: GuidePaint, key: PaintKey): string =>
  key === 'Hull' ? paint.hull : key === 'Nacelle' ? paint.nacelle : key === 'Wing' ? paint.wing : paint.dark

interface Mounted {
  node: string | null
  wraps: Group[]
  bornAt: number
}

/** 零件換裝：原廠網格藏起來，零件 clone 後包一層 Group 掛到樞紐下（縮放動畫做在那層 Group 上） */
function Parts({ model, look, onChange }: { model: RefObject<Group | null>; look: GuideLook; onChange: () => void }) {
  const { scene } = useLifePack('iris-parts')
  const mem = useMemo(
    () => ({
      mounted: { thruster: null, antenna: null, wing: null, charm: null } as Record<PartSlot, Mounted | null>,
      iris: null as Object3D | null,
      dirty: true,
      first: true,
      animating: false,
    }),
    [],
  )
  const { thruster, antenna, wing, charm } = look.parts
  useEffect(() => {
    mem.dirty = true
  }, [mem, scene, thruster?.node, antenna?.node, wing?.node, charm?.node])

  useEffect(
    () => () => {
      for (const slot of SLOTS) {
        mem.mounted[slot]?.wraps.forEach((w) => w.removeFromParent())
        mem.mounted[slot] = null
        if (mem.iris) for (const name of PART_MOUNTS[slot].hide) setVisible(mem.iris, name, true)
      }
      onChange()
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [mem],
  )

  useFrame((state) => {
    const root = model.current
    if (!root) return
    const now = state.clock.elapsedTime
    // 模型換了（placeholder → glb、tier 切換）：全部重掛
    const iris = root.getObjectByName('Rig') ?? null
    if (iris !== mem.iris) {
      mem.iris = iris
      for (const slot of SLOTS) mem.mounted[slot] = null
      mem.dirty = true
    }
    if (mem.dirty && iris) {
      mem.dirty = false
      let changed = false
      for (const slot of SLOTS) {
        const want = guide.state.look.parts[slot]
        const cur = mem.mounted[slot]
        if ((cur?.node ?? null) === (want?.node ?? null) && cur) continue
        cur?.wraps.forEach((w) => w.removeFromParent())
        const { mounts, hide } = PART_MOUNTS[slot]
        for (const name of hide) setVisible(iris, name, !want)
        const wraps: Group[] = []
        if (want) {
          partNodeNames(want.node, want.paired).forEach((name, i) => {
            const src = scene.getObjectByName(name)
            const mount = iris.getObjectByName(mounts[i])
            if (!src || !mount) {
              console.warn('[life] 找不到零件或掛點', name, mounts[i])
              return
            }
            const wrap = new Group()
            wrap.name = `IrisPart_${slot}_${i}`
            const part = src.clone(true)
            plateIris(part)
            wrap.add(part)
            mount.add(wrap)
            wraps.push(wrap)
          })
        }
        // 第一次（進站時套存檔）不播動畫
        mem.mounted[slot] = { node: want?.node ?? null, wraps, bornAt: mem.first ? -10 : now }
        if (!mem.first && cur) guide.state.hangar.pulseAt = performance.now() / 1000
        changed = true
      }
      mem.first = false
      if (changed) {
        mem.animating = true
        onChange()
      }
    }
    if (mem.animating) {
      let busy = false
      for (const slot of SLOTS) {
        const m = mem.mounted[slot]
        if (!m) continue
        const t = (now - m.bornAt) / 0.4
        if (t < 1) busy = true
        const s = swapScale(t)
        for (const w of m.wraps) w.scale.setScalar(s)
      }
      mem.animating = busy
    }
  })
  return null
}

function setVisible(root: Object3D, name: string, visible: boolean) {
  const o = root.getObjectByName(name)
  if (o) o.visible = visible
}

export default function IrisLook({ model, onChange }: { model: RefObject<Group | null>; onChange: () => void }) {
  const [look, setLook] = useState(guide.state.look)
  const [version, setVersion] = useState(0)
  // 用過非原廠零件之後就留著（換回原廠也要有人把原廠網格顯示回來）
  const [withParts, setWithParts] = useState(false)
  useEffect(() => {
    const read = () => setLook(guide.state.look)
    read()
    return guide.subscribe(read)
  }, [])
  const needs = SLOTS.some((slot) => look.parts[slot])
  useEffect(() => {
    if (needs) setWithParts(true)
  }, [needs])
  return (
    <>
      <Paint model={model} look={look} version={version} />
      {withParts && (
        <Suspense fallback={null}>
          <Parts
            model={model}
            look={look}
            onChange={() => {
              setVersion((v) => v + 1)
              onChange()
            }}
          />
        </Suspense>
      )}
    </>
  )
}
