/**
 * 02 trail 的 3D 佈景（lazy chunk）：
 * - 一條穿過所有航標的發光航跡線；已經飛過的那段比較亮
 * - 目前的航標外面一圈往外擴的脈衝環
 * - 第一顆（長期合作）多兩圈環，跟其他顆的單環區分
 * - 手機直式（MW-13）：每顆航標外面一圈面向相機的定位環（飛過的亮、還沒到的暗），
 *   並把每顆航標投影到螢幕，直接寫 Dom 那邊 .trail__label 的 transform／opacity（年份標籤跟著航標走）
 * - 手機直式（MW-18）：航跡線在底部抽屜的範圍內淡出（靠近相機那段很粗，會斜穿過抽屜裡的字；
 *   沒有 backdrop blur 的環境是一條清楚的亮線），見 drawerFade.ts
 * 航標本體由引擎掛（assets3d/bodies/beacon，每段經歷一顆）。
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  CatmullRomCurve3,
  DoubleSide,
  TubeGeometry,
  Vector2,
  Vector3,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type PerspectiveCamera,
  type WebGLProgramParametersWithUniforms,
} from 'three'
import { experience, getSector } from '../../content'
import { BEACONS, BODY_ANCHORS, useTier } from '../../engine'
import { drawerFadeLine } from './drawerFade'
import { activeBeacon } from './store'

const def = getSector('trail')
const RADIAL = 6
const SEGMENTS = 240
const beaconRadius = BODY_ANCHORS.beacon.radius
const longTermIndex = experience.findIndex((e) => e.period === 'long-term')
// 抽屜上方多少 CSS px 開始淡：線到抽屜上緣時已經完全看不見
const FADE_PX = 48

/** 兩條航跡線共用：x＝抽屜上緣的 gl_FragCoord.y（0＝不淡出），y＝淡出距離（framebuffer px） */
const drawerFade = { value: new Vector2(0, 0) }
function fadeInDrawer(shader: WebGLProgramParametersWithUniforms) {
  shader.uniforms.uDrawerFade = drawerFade
  shader.fragmentShader = shader.fragmentShader
    .replace('void main() {', 'uniform vec2 uDrawerFade;\nvoid main() {')
    .replace(
      '#include <dithering_fragment>',
      '#include <dithering_fragment>\n  if (uDrawerFade.x > 0.0) gl_FragColor.a *= smoothstep(uDrawerFade.x, uDrawerFade.x + uDrawerFade.y, gl_FragCoord.y);',
    )
}

export default function TrailScene() {
  const tier = useTier()
  const camera = useThree((s) => s.camera)
  const size = useThree((s) => s.size)
  const lit = useRef<Mesh | null>(null)
  const pulse = useRef<Mesh | null>(null)
  const rings = useRef<Group | null>(null)
  const markers = useRef<Group | null>(null)
  const mem = useMemo(
    () => ({ frac: 0, at: -1, t: 0, v: new Vector3(), labels: null as HTMLElement | null, drawer: null as HTMLElement | null }),
    [],
  )

  const { geometry, litGeometry } = useMemo(() => {
    const pts = BEACONS.map((b) => new Vector3(b[0], b[1], b[2]))
    // 頭尾各延伸一段：從母星那邊接過來、往星雲那邊延伸出去
    const first = pts[0]
    const last = pts[pts.length - 1]
    const lead = new Vector3(first.x + 3, first.y - 0.6, first.z + 16)
    const tail = new Vector3(last.x * 0.4, last.y + 0.8, last.z - 18)
    const curve = new CatmullRomCurve3([lead, ...pts, tail], false, 'catmullrom', 0.5)
    return {
      geometry: new TubeGeometry(curve, SEGMENTS, 0.01, RADIAL, false),
      litGeometry: new TubeGeometry(curve, SEGMENTS, 0.022, RADIAL, false),
    }
  }, [])

  useEffect(
    () => () => {
      geometry.dispose()
      litGeometry.dispose()
    },
    [geometry, litGeometry],
  )

  useFrame((state, dt) => {
    const active = activeBeacon.value
    const n = BEACONS.length
    // 已飛過的比例（頭尾延伸段各佔一點）
    const target = active < 0 ? 0 : (active + 1) / (n + 1)
    mem.frac += (target - mem.frac) * (1 - Math.exp(-dt * 2.5))
    const total = SEGMENTS * RADIAL * 6
    litGeometry.setDrawRange(0, Math.floor((mem.frac * total) / (RADIAL * 6)) * RADIAL * 6)

    const p = pulse.current
    if (p) {
      p.visible = active >= 0
      if (active >= 0) {
        if (mem.at !== active) {
          mem.at = active
          mem.t = 0
        }
        const b = BEACONS[Math.min(active, n - 1)]
        p.position.set(b[0], b[1], b[2])
        p.quaternion.copy(camera.quaternion)
        mem.t = (mem.t + dt / 1.8) % 1
        const k = beaconRadius * (1.3 + mem.t * 1.7)
        p.scale.set(k, k, k)
        ;(p.material as MeshBasicMaterial).opacity = (1 - mem.t) * 0.8
      }
    }
    // 手機直式：定位環＋年份標籤（條件跟 trail.css 的直式 media query、引擎的直式相機一致）
    const portrait = size.width < 900 && size.width / size.height < 0.8
    const group = markers.current
    if (group) {
      group.visible = portrait
      if (portrait) {
        group.children.forEach((child, i) => {
          child.quaternion.copy(camera.quaternion)
          const m = (child as Mesh).material as MeshBasicMaterial
          const want = active < 0 ? 0.18 : i === active ? 0 : i < active ? 0.5 : 0.28
          m.opacity += (want - m.opacity) * (1 - Math.exp(-dt * 6))
        })
      }
    }
    // 航跡線在抽屜範圍內淡出（MW-18）
    let fadeY = 0
    if (portrait) {
      if (!mem.drawer?.isConnected) mem.drawer = document.querySelector<HTMLElement>('.trail__panel')
      fadeY = drawerFadeLine(mem.drawer?.getBoundingClientRect() ?? null, size.height, state.viewport.dpr)
    }
    drawerFade.value.set(fadeY, FADE_PX * state.viewport.dpr)
    if (portrait) {
      if (!mem.labels?.isConnected) mem.labels = document.querySelector<HTMLElement>('.trail__labels')
      const box = mem.labels
      if (box) {
        const top = box.getBoundingClientRect().top
        const tan = Math.tan((((camera as PerspectiveCamera).fov ?? 50) * Math.PI) / 360)
        for (let i = 0; i < box.children.length && i < n; i++) {
          const el = box.children[i] as HTMLElement
          const b = BEACONS[i]
          const depth = mem.v.set(b[0], b[1], b[2]).applyMatrix4(camera.matrixWorldInverse).z * -1
          mem.v.set(b[0], b[1], b[2]).project(camera)
          const x = (mem.v.x * 0.5 + 0.5) * size.width
          const y = (0.5 - mem.v.y * 0.5) * size.height - top
          // 航標在螢幕上的半徑（px）：標籤貼在它右邊
          const r = depth > 0 ? ((beaconRadius * 1.3) / (depth * tan)) * (size.height / 2) : 0
          // 只標目前這顆與前面兩三顆：再遠的擠在地平線、會疊在一起；頂列底下的也不標
          const shown = depth > 2 && depth < 36 && Math.abs(mem.v.x) < 1.05 && y > 64
          el.style.opacity = shown ? String(Math.min(1, Math.max(0.4, 1.6 - depth / 22))) : '0'
          if (shown) {
            // 航標在右半邊：標籤改放左邊，才不會被螢幕邊切掉
            const flip = x > size.width * 0.58
            if (flip !== (el.dataset.flip === '1')) el.dataset.flip = flip ? '1' : '0'
            el.style.transform = flip
              ? `translate3d(${(x - r).toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-100%, -50%)`
              : `translate3d(${(x + r).toFixed(1)}px, ${y.toFixed(1)}px, 0) translateY(-50%)`
          }
        }
      }
    }
    if (rings.current) {
      rings.current.rotation.y += dt * 0.3
      rings.current.rotation.x = Math.sin(performance.now() / 4000) * 0.4 + 0.6
    }
  })

  if (tier === 'static') return null
  const long = longTermIndex >= 0 ? BEACONS[Math.min(longTermIndex, BEACONS.length - 1)] : null
  return (
    <>
      <mesh geometry={geometry}>
        <meshBasicMaterial color={def.accent} transparent opacity={0.28} blending={AdditiveBlending} depthWrite={false} onBeforeCompile={fadeInDrawer} />
      </mesh>
      <mesh ref={lit} geometry={litGeometry}>
        <meshBasicMaterial color={def.accent} transparent opacity={0.75} blending={AdditiveBlending} depthWrite={false} onBeforeCompile={fadeInDrawer} />
      </mesh>
      <mesh ref={pulse} visible={false}>
        <ringGeometry args={[0.94, 1, 64]} />
        <meshBasicMaterial color={def.accent} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
      </mesh>
      <group ref={markers} visible={false}>
        {BEACONS.map((b, i) => (
          <mesh key={i} position={b} scale={beaconRadius * 1.45}>
            <ringGeometry args={[0.95, 1, 48]} />
            <meshBasicMaterial color={def.accent} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
          </mesh>
        ))}
      </group>
      {long && (
        <group ref={rings} position={long} scale={beaconRadius}>
          {[1.55, 1.95].map((r, i) => (
            <mesh key={r} rotation-x={Math.PI / 2} rotation-z={i * 0.5}>
              <torusGeometry args={[r, 0.025, 6, 72]} />
              <meshBasicMaterial color={def.accent} transparent opacity={0.7 - i * 0.25} blending={AdditiveBlending} depthWrite={false} />
            </mesh>
          ))}
        </group>
      )}
    </>
  )
}
