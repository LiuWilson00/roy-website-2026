/**
 * 00 launch 的 3D 佈景（lazy chunk）：
 * - 開機：散亂的粒子聚成一圈虹膜環（舊站的招牌），環縮小、鎖進 IRIS 的鏡頭後淡出
 * - 滑動：發射平台上一圈點火的光環往外擴
 * 粒子畫在相機座標裡（群組每幀貼著相機），環心＝引擎擺 IRIS 的位置（engine/scene/Guide.tsx 同一組算式）。
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  ShaderMaterial,
  type Group,
  type Mesh,
  type PerspectiveCamera,
  type Points,
} from 'three'
import { getSector } from '../../content'
import { SOFT_RING_GEOMETRY, softRingMaterial } from '../../assets3d/lib/softRing'
import { portraitGuideY } from '../../engine/scene/shared'
import { BODY_ANCHORS, motion, useTier, voyage } from '../../engine'

const def = getSector('launch')
const COUNT = { high: 1400, mid: 800, low: 320, static: 0 } as const
/** IRIS 離相機的距離與鏡頭半徑（對應 Guide.tsx 的位置與縮放） */
const GUIDE_DEPTH = 5
const RING_START = 0.9
const RING_END = 0.1

const VERT = /* glsl */ `
attribute vec3 aStart;
attribute float aAngle;
attribute float aSeed;
uniform float uGather;
uniform float uShrink;
uniform float uTime;
uniform float uSize;
uniform float uAlpha;
uniform vec3 uCenter;
varying float vAlpha;
varying float vSeed;
void main(){
  float g=clamp((uGather-aSeed*0.35)/0.65,0.0,1.0);
  g=1.0-pow(1.0-g,4.0);
  float r=mix(${RING_START.toFixed(2)},${RING_END.toFixed(2)},uShrink)*(1.0+(aSeed-0.5)*0.22*(1.0-uShrink));
  float a=aAngle+uTime*0.35+g*1.2+uShrink*2.4;
  vec3 ring=uCenter+vec3(cos(a)*r,sin(a)*r,0.0);
  vec3 p=mix(aStart,ring,g);
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=uSize*(0.5+aSeed)/max(0.5,-mv.z);
  vAlpha=uAlpha*(0.3+0.7*g);
  vSeed=aSeed;
}
`
const FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uColor2;
varying float vAlpha;
varying float vSeed;
void main(){
  float d=length(gl_PointCoord-0.5);
  float a=smoothstep(0.5,0.05,d)*vAlpha;
  gl_FragColor=vec4(mix(uColor,uColor2,step(0.9,vSeed)),a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))
const smooth = (t: number) => t * t * (3 - 2 * t)

function IrisParticles() {
  const tier = useTier()
  const count = COUNT[tier]
  const group = useRef<Group | null>(null)
  const points = useRef<Points | null>(null)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const size = useThree((s) => s.size)
  const dpr = useThree((s) => s.viewport.dpr)
  const clock = useRef(0)

  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    const start = new Float32Array(count * 3)
    const angle = new Float32Array(count)
    const seed = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      start[i * 3] = (Math.random() - 0.5) * 20
      start[i * 3 + 1] = (Math.random() - 0.5) * 11
      start[i * 3 + 2] = -3 - Math.random() * 10
      angle[i] = Math.random() * Math.PI * 2
      seed[i] = Math.random()
    }
    // position 只是佔位（實際位置在 vertex shader 算）
    g.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3))
    g.setAttribute('aStart', new BufferAttribute(start, 3))
    g.setAttribute('aAngle', new BufferAttribute(angle, 1))
    g.setAttribute('aSeed', new BufferAttribute(seed, 1))
    return g
  }, [count])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uGather: { value: 0 },
          uShrink: { value: 0 },
          uTime: { value: 0 },
          uSize: { value: 40 },
          uAlpha: { value: 0 },
          uCenter: { value: [0, 0, -GUIDE_DEPTH] },
          uColor: { value: new Color(def.accent) },
          // 品紅是調味（§6.1）：少數幾顆
          uColor2: { value: new Color(getComputedStyle(document.documentElement).getPropertyValue('--c-magenta').trim() || def.accent) },
        },
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: AdditiveBlending,
      }),
    [],
  )

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )

  useFrame((_, dt) => {
    const g = group.current
    const p = points.current
    if (!g || !p) return
    clock.current += Math.min(dt, 0.1)
    const t = clock.current
    const { dur } = motion
    // 聚成環（slow）→ 縮進鏡頭（base）→ 淡出（fast）；一離開首屏就收掉
    const gather = clamp01((t - 0.15) / dur.slow)
    const shrinkAt = 0.15 + dur.slow + 0.25
    const shrink = smooth(clamp01((t - shrinkAt) / dur.base))
    const fade = 1 - clamp01((t - shrinkAt - dur.base) / dur.fast)
    const away = 1 - clamp01((voyage.state.sectorProgress[0] ?? 0) * 4)
    const alpha = Math.min(1, t / dur.fast) * fade * away
    p.visible = alpha > 0.001
    if (!p.visible) return

    g.position.copy(camera.position)
    g.quaternion.copy(camera.quaternion)
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * GUIDE_DEPTH
    const halfW = halfH * (size.width / size.height)
    const portrait = size.width / size.height < 0.8
    const u = material.uniforms
    const c = u.uCenter.value as number[]
    c[0] = portrait ? halfW * 0.62 : halfW * 0.6
    c[1] = portrait ? halfH * portraitGuideY(size.width / size.height, true) : -halfH * 0.48
    c[2] = -GUIDE_DEPTH
    u.uGather.value = gather
    u.uShrink.value = shrink
    u.uTime.value = t
    u.uAlpha.value = alpha
    u.uSize.value = size.height * dpr * 0.036
  })

  if (count === 0) return null
  return (
    <group ref={group}>
      <points ref={points} geometry={geometry} material={material} frustumCulled={false} renderOrder={10} />
    </group>
  )
}

/** 點火：平台上一圈光環隨捲動往外擴、先亮後暗 */
function Ignition() {
  const ring = useRef<Mesh | null>(null)
  const pad = BODY_ANCHORS.launchpad
  const material = useMemo(() => softRingMaterial(def.accent, { trail: 0.3, width: 0.008 }), [])
  useEffect(() => () => material.dispose(), [material])
  useFrame(() => {
    const m = ring.current
    if (!m) return
    const p = clamp01(voyage.state.sectorProgress[0] ?? 0)
    m.visible = p > 0.01 && p < 0.99
    if (!m.visible) return
    const k = pad.radius * (0.35 + p * 1.9)
    m.scale.set(k, k, k)
    material.uniforms.uOpacity.value = Math.sin(Math.PI * p) * 0.95
  })
  return (
    <mesh
      ref={ring}
      geometry={SOFT_RING_GEOMETRY}
      material={material}
      position={[pad.pos[0], pad.pos[1] + 0.35, pad.pos[2]]}
      rotation-x={-Math.PI / 2}
      visible={false}
    />
  )
}

export default function LaunchScene() {
  return (
    <>
      <IrisParticles />
      <Ignition />
    </>
  )
}
