/**
 * 彩蛋的 3D 回饋（MW-23，LIFE.md §5.1）：被 src/life/scene/index.tsx 用 glob 掛上（static 不會載到）。
 * 平常全部 visible=false（不佔 draw call）；只有回饋那 1.5–2 秒、或深夜極光開著時才畫。
 * - konami：曲速星線以彩虹色閃 1.5 秒（不動相機、不動 FOV）——自己一組跟著相機的線段
 * - night-sky：星雲與訊號站上空兩條極光帶（青→紫，additive）＋四顆輪流劃過畫面上緣的流星（MW-24）
 * - planet-knock：被敲的星球外圈的八角框，第 3、5 下輕彈、第 7 下大彈；星球本體跟著抖一下（MW-24）
 * - hidden-lane：把遠方恆星的螢幕位置寫給 DOM（點它也能開深空信箱，MW-24）
 * - full-voyage：訊號站連發三道脈衝環
 * - 修航標的太空人（./walker.ts，MW-31）：經歷航段遇到一次，不用觸發、不算收集
 * 狀態從 src/life/eggs/fx.ts 讀（DOM 寫），全部在一個 useFrame，不配置新物件。
 */
import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  LineBasicMaterial,
  LineSegments,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  RingGeometry,
  Vector3,
  type Object3D,
  type PerspectiveCamera,
} from 'three'
import { SOFT_RING_GEOMETRY, softRingMaterial } from '../../../assets3d/lib/softRing'
import { BODY_ANCHORS, FAR_STAR, voyage } from '../../../engine'
import { eggFx, nowSec } from '../../eggs/fx'
import type { LiveTier } from '../plan'
import { createWalker } from './walker'

const RAINBOW_S = 1.5
const KNOCK_S = 1.6
const VOYAGE_S = 2
const METEORS = 4
/** 每顆流星幾秒一輪、劃過去花幾秒 */
const METEOR_EVERY = 7
const METEOR_S = 0.9
const SHAKE_S = 0.45

/** 流星：一個 LineSegments 四條線（頭亮尾暗），跟著相機，只在畫面上緣 */
function makeMeteors() {
  const pos = new Float32Array(METEORS * 6)
  const col = new Float32Array(METEORS * 6)
  for (let i = 0; i < METEORS; i++) col.set([1, 1, 1, 0, 0, 0], i * 6)
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('color', new BufferAttribute(col, 3))
  const lines = new LineSegments(geo, new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 1, blending: AdditiveBlending, depthWrite: false }))
  lines.frustumCulled = false
  lines.visible = false
  return lines
}

/** 彩虹星線：相機前方一圈往後拉的線段 */
function makeRainbow(count: number) {
  const pos = new Float32Array(count * 6)
  const col = new Float32Array(count * 6)
  const c = new Color()
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.sin(i * 12.9898) * 0.4
    const r = 2.2 + ((i * 7) % 11) * 0.35
    const z = -4 - ((i * 13) % 17) * 1.4
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r * 0.62
    pos.set([x, y, z, x * 1.08, y * 1.08, z + 3.2], i * 6)
    c.setHSL(i / count, 0.95, 0.62)
    col.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(pos, 3))
  geo.setAttribute('color', new BufferAttribute(col, 3))
  const mat = new LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })
  const lines = new LineSegments(geo, mat)
  lines.frustumCulled = false
  lines.renderOrder = 10
  lines.visible = false
  return lines
}

/** 極光帶：分段的平面，頂點色青→紫，每幀上下波動 */
function makeAurora(at: readonly [number, number, number], width: number, phase: number) {
  const geo = new PlaneGeometry(width, 12, 40, 6)
  const col = new Float32Array(geo.attributes.position.count * 3)
  const top = new Color('#9b7bff')
  const bottom = new Color('#3de8ff')
  const c = new Color()
  const base = new Float32Array(geo.attributes.position.array)
  for (let i = 0; i < geo.attributes.position.count; i++) {
    // y −6…6 → 0…1；亮度在偏下的位置最高、上下邊緣是黑（additive 下＝透明），像垂下來的光幕
    const v = (base[i * 3 + 1] + 6) / 12
    const glow = Math.pow(Math.sin(Math.PI * Math.min(1, v * 1.15)), 1.6) * (1 - v * 0.55)
    c.copy(bottom).lerp(top, v).multiplyScalar(glow)
    col.set([c.r, c.g, c.b], i * 3)
  }
  geo.setAttribute('color', new BufferAttribute(col, 3))
  const mat = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide })
  const mesh = new Mesh(geo, mat)
  mesh.position.set(at[0], at[1] + 11, at[2] - 45)
  mesh.rotation.x = 0.15
  mesh.visible = false
  mesh.userData = { base, phase }
  return mesh
}

function makeRing(segments: number, color: string) {
  const mesh = new Mesh(
    new RingGeometry(0.975, 1, segments, 1),
    new MeshBasicMaterial({ color, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false, side: DoubleSide }),
  )
  mesh.visible = false
  return mesh
}

const ease = (t: number) => 1 - Math.pow(1 - t, 3)
/** ease.spring 的近似：衝過頭再回來 */
const spring = (t: number) => 1 + Math.sin(t * Math.PI * 2.5) * Math.exp(-t * 5) * 0.35

export default function EggScene({ tier }: { tier: LiveTier }) {
  const camera = useThree((s) => s.camera)
  const fx = useMemo(() => {
    const rainbow = makeRainbow(tier === 'low' ? 48 : 120)
    const auroras = [makeAurora(BODY_ANCHORS.nebula.pos, 220, 0), makeAurora(BODY_ANCHORS['signal-station'].pos, 200, 1.7)]
    const knock = makeRing(8, '#3de8ff')
    // 全程航行的脈衝：柔邊環（MW-31；原本是實心環，擴到鏡頭邊時變成幾條粗綠弧）
    const pulses = [0, 1, 2].map(() => {
      const m = new Mesh(SOFT_RING_GEOMETRY.clone(), softRingMaterial('#5cffb0', { trail: 0.12, width: 0.003 }))
      m.visible = false
      return m
    })
    const meteors = makeMeteors()
    const group = new Group()
    group.add(...auroras, knock, ...pulses)
    return { rainbow, auroras, knock, pulses, meteors, group, tmp: new Vector3(), shaken: null as { obj: Object3D; x: number; y: number } | null, shakenBody: '' }
  }, [tier])
  const scene = useThree((s) => s.scene)
  useEffect(
    () => () => {
      for (const o of [fx.rainbow, ...fx.auroras, fx.knock, ...fx.pulses, fx.meteors]) {
        o.geometry.dispose()
        o.material.dispose()
      }
      if (fx.shaken) fx.shaken.obj.position.setX(fx.shaken.x).setY(fx.shaken.y)
      eggFx.star.on = false
    },
    [fx],
  )

  const walker = useMemo(() => createWalker(), [])
  useEffect(() => () => walker.dispose(), [walker])

  useFrame((state) => {
    const v = voyage.state
    walker.update(camera as PerspectiveCamera, state.clock.elapsedTime, v.jumping || v.locked || v.warp > 0.15)
    const t = nowSec()
    const time = state.clock.elapsedTime

    // 彩虹星線：跟著相機
    const rt = (t - eggFx.rainbowAt) / RAINBOW_S
    const rainbowOn = rt >= 0 && rt < 1
    fx.rainbow.visible = rainbowOn
    if (rainbowOn) {
      fx.rainbow.position.copy(camera.position)
      fx.rainbow.quaternion.copy(camera.quaternion)
      fx.rainbow.rotation.z += 0.02
      ;(fx.rainbow.material as LineBasicMaterial).opacity = Math.sin(rt * Math.PI) * 0.9
    }

    // 極光
    for (const a of fx.auroras) {
      a.visible = eggFx.aurora
      if (!a.visible) continue
      const { base, phase } = a.userData as { base: Float32Array; phase: number }
      const p = a.geometry.attributes.position as BufferAttribute
      for (let i = 0; i < p.count; i++) {
        const x = base[i * 3]
        p.setY(i, base[i * 3 + 1] + Math.sin(x * 0.08 + time * 0.6 + phase) * 3)
        p.setZ(i, Math.cos(x * 0.05 + time * 0.4 + phase) * 4)
      }
      p.needsUpdate = true
      ;(a.material as MeshBasicMaterial).opacity = 0.5 + Math.sin(time * 0.7 + phase) * 0.12
    }

    // 流星：每顆 METEOR_EVERY 秒一輪，錯開；從畫面上緣斜斜劃過（相機 local、深度 40）
    fx.meteors.visible = eggFx.aurora
    if (eggFx.aurora) {
      const cam = camera as unknown as { fov: number; aspect: number }
      const hh = Math.tan((cam.fov * Math.PI) / 360) * 40
      const hw = hh * cam.aspect
      const p = fx.meteors.geometry.attributes.position as BufferAttribute
      for (let i = 0; i < METEORS; i++) {
        const cycle = time / METEOR_EVERY + i / METEORS
        const u = ((cycle % 1) * METEOR_EVERY) / METEOR_S
        const lap = Math.floor(cycle) * 7.13 + i * 3.7
        // 起點在上緣附近（每一輪換位置），往左下走
        const x0 = hw * (-0.5 + 1.3 * (Math.abs(Math.sin(lap * 12.9898) * 43758.5453) % 1))
        const y0 = hh * (0.95 - 0.25 * (i / METEORS))
        const on = u < 1
        const hx = x0 - hw * 0.5 * u
        const hy = y0 - hh * 0.3 * u
        const tail = on ? (0.3 + 0.7 * Math.sin(u * Math.PI)) * 0.2 : 0
        p.setXYZ(i * 2, hx, hy, -40)
        p.setXYZ(i * 2 + 1, hx + hw * tail, hy + hh * tail * 0.6, -40)
      }
      p.needsUpdate = true
      fx.meteors.position.copy(camera.position)
      fx.meteors.quaternion.copy(camera.quaternion)
    }

    // 遠方恆星的螢幕位置（只有在訊號站才寫；DOM 那邊每 200ms 讀一次）
    const star = eggFx.star
    if (voyage.state.sectorId === 'signal') {
      fx.tmp.set(FAR_STAR[0], FAR_STAR[1], FAR_STAR[2]).project(camera)
      star.x = (fx.tmp.x * 0.5 + 0.5) * state.size.width
      star.y = (-fx.tmp.y * 0.5 + 0.5) * state.size.height
      star.on = fx.tmp.z < 1 && Math.abs(fx.tmp.x) < 0.95 && Math.abs(fx.tmp.y) < 0.9
    } else star.on = false

    // 敲星球：本體抖一下（第 3、5 下輕、第 7 下大）。引擎的天體是一個放在錨點、scale＝半徑的 group：照位置找到它，抖完放回原位
    const st = (t - eggFx.knockAt) / SHAKE_S
    const shaking = !!eggFx.knockBody && st >= 0 && st < 1
    if (fx.shaken && (!shaking || fx.shakenBody !== eggFx.knockBody)) {
      fx.shaken.obj.position.setX(fx.shaken.x).setY(fx.shaken.y)
      fx.shaken = null
    }
    if (shaking && eggFx.knockBody) {
      const anchor = BODY_ANCHORS[eggFx.knockBody]
      if (!fx.shaken) {
        const [x, y, z] = anchor.pos
        scene.traverse((o) => {
          if (!fx.shaken && (o as Group).isGroup && o.position.x === x && o.position.y === y && o.position.z === z && o.scale.x === anchor.radius) fx.shaken = { obj: o, x, y }
        })
        fx.shakenBody = eggFx.knockBody
        if (fx.shaken) eggFx.shakes++
      }
      if (fx.shaken) {
        const amp = anchor.radius * (eggFx.knockCount >= 7 ? 0.05 : 0.02) * (1 - st)
        fx.shaken.obj.position.setX(fx.shaken.x + Math.sin(st * 38) * amp).setY(fx.shaken.y + Math.cos(st * 31) * amp * 0.6)
      }
    }

    // 敲星球的八角框
    const kt = (t - eggFx.knockAt) / KNOCK_S
    const body = eggFx.knockBody ? BODY_ANCHORS[eggFx.knockBody] : null
    const knockOn = !!body && kt >= 0 && kt < 1
    fx.knock.visible = knockOn
    if (knockOn && body) {
      const big = eggFx.knockCount >= 7
      const r = body.radius * (big ? 1.3 : 1.18) * (big ? spring(kt) : 1 + Math.sin(kt * Math.PI) * 0.06)
      fx.knock.position.set(...body.pos)
      fx.knock.scale.setScalar(r)
      fx.knock.lookAt(camera.position)
      fx.knock.rotateZ(Math.PI / 8)
      ;(fx.knock.material as MeshBasicMaterial).opacity = (1 - ease(kt)) * (big ? 0.7 : 0.4)
    }

    // 訊號站三道脈衝
    const station = BODY_ANCHORS['signal-station']
    fx.pulses.forEach((ring, i) => {
      const pt = (t - eggFx.voyageAt - i * 0.35) / (VOYAGE_S - 0.7)
      const on = pt >= 0 && pt < 1
      ring.visible = on
      if (!on) return
      ring.position.set(...station.pos)
      ring.scale.setScalar(station.radius * (1 + ease(pt) * 4))
      ring.lookAt(camera.position)
      ring.material.uniforms.uOpacity.value = (1 - pt) ** 1.5 * 0.7
    })
  })

  return (
    <>
      <primitive object={walker.root} />
      <primitive object={fx.group} />
      <primitive object={fx.rainbow} />
      <primitive object={fx.meteors} />
    </>
  )
}
