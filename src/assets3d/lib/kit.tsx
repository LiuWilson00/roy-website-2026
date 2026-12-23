/**
 * 天體元件共用的積木：shader 材質、自轉、大氣光暈、HUD 刻度環、glb 載入。
 * 規則（ENGINE.md §7）：元件以原點為中心、半徑 1；不碰相機與捲動；每幀的值走 ref／uniform，不進 React state。
 */
/* eslint-disable react-refresh/only-export-components -- 這個檔是工具箱，不是頁面元件 */
import { useEffect, useMemo, useRef, type ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import {
  AdditiveBlending,
  BackSide,
  Color,
  DoubleSide,
  ShaderMaterial,
  type Vector3,
  type Group,
  type IUniform,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  type ShaderMaterialParameters,
} from 'three'
import type { BodyProps } from '../../content'
import { BODY_HEAD, BODY_TAIL, BODY_VERTEX } from './glsl'
import { useTier } from '../../engine/tier'
import { applyHull, KEY_LIGHT, type HullOptions } from './hull'

export type GlTier = BodyProps['tier']

/** 主光方向：定義在 hull.ts（人造物共用同一個方向）。星球自己打光，不吃場景的燈 */
export { KEY_LIGHT }

/** 球體分段：high 夠圓，mid 省一半 */
export const sphereArgs = (tier: GlTier, radius = 1): [number, number, number] =>
  tier === 'high' ? [radius, 96, 64] : [radius, 56, 36]

interface BodyMaterialOptions extends Omit<ShaderMaterialParameters, 'uniforms' | 'vertexShader' | 'fragmentShader'> {
  uniforms?: Record<string, IUniform>
  light?: Vector3
  vertex?: string
}

/**
 * 星球的 ShaderMaterial。fragment 只寫 main()（開頭的 uniform／雜訊、結尾的 tone mapping 由這裡補）。
 * uTime、uProx（proximity）、uFocus（focused，0↔1 平滑）每幀更新。
 */
export function useBodyMaterial(fragmentMain: string, props: BodyProps, options: BodyMaterialOptions = {}): ShaderMaterial {
  const { tier, accent, proximity, focused } = props
  const { uniforms: extra, light, vertex, ...params } = options
  const material = useMemo(
    () =>
      new ShaderMaterial({
        defines: { OCTAVES: tier === 'high' ? 5 : 3 },
        uniforms: {
          uTime: { value: 0 },
          uProx: { value: 0 },
          uFocus: { value: 0 },
          uAccent: { value: new Color(accent) },
          uLight: { value: (light ?? KEY_LIGHT).clone() },
          ...extra,
        },
        vertexShader: vertex ?? BODY_VERTEX,
        fragmentShader: `${BODY_HEAD}\n${fragmentMain}`.replace(/\}\s*$/, `${BODY_TAIL}}`),
        ...params,
      }),
    // 材質只在 tier 變的時候重建；其他值用 uniform 更新
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [tier, fragmentMain],
  )
  useEffect(() => {
    material.uniforms.uAccent.value.set(accent)
  }, [material, accent])
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }, dt) => {
    const u = material.uniforms
    u.uTime.value = clock.elapsedTime
    u.uProx.value = proximity.current
    u.uFocus.value += ((focused ? 1 : 0) - u.uFocus.value) * Math.min(1, dt * 3)
  })
  return material
}

/** 繞 Y 自轉（speed：弧度／秒），tilt 是自轉軸的傾角 */
export function Spin({ speed = 0.05, tilt = 0, children }: { speed?: number; tilt?: number; children: ReactNode }) {
  const ref = useRef<Group | null>(null)
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * speed
  })
  return (
    <group rotation-z={tilt}>
      <group ref={ref}>{children}</group>
    </group>
  )
}

const ATMOSPHERE_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uFalloff;
uniform float uStrength;
uniform float uRadius;
uniform vec3 uLight;
uniform float uLit;
varying vec3 vNormalW;
varying vec3 vViewW;
void main(){
  // 背面殼：由法線與視線的夾角反推「視線離星球表面最近時的高度」h（0＝貼地、1＝殼的外緣）
  vec3 n=normalize(vNormalW);vec3 v=normalize(vViewW);
  float a=dot(n,v);
  float b=uRadius*sqrt(max(0.0,1.0-a*a));
  float h=clamp((b-1.0)/(uRadius-1.0),0.0,1.0);
  // 空氣密度隨高度指數下降：貼地一道亮線、往外很快變薄
  float haze=exp(-h*uFalloff);
  float line=exp(-h*uFalloff*5.0);
  float i=(haze*0.62+line*0.75)*smoothstep(1.0,0.72,h);
  // 晨昏線：向光側亮、背光側只留一道細邊；交界帶偏暖
  float mu=dot(normalize(n-v*a),uLight);
  float day=smoothstep(-0.42,0.55,mu);
  float dusk=smoothstep(0.5,0.0,abs(mu+0.02));
  float lit=mix(0.75,0.07+1.08*day,uLit);
  vec3 col=mix(uColor,mix(uColor,vec3(1.0,0.5,0.24),0.55),dusk*0.6*uLit);
  col=mix(col,vec3(1.0),line*day*0.32);
  gl_FragColor=vec4(col,i*uStrength*lit);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
const ATMOSPHERE_VERT = /* glsl */ `
varying vec3 vNormalW;
varying vec3 vViewW;
void main(){
  vec4 wp=modelMatrix*vec4(position,1.0);
  vNormalW=normalize(mat3(modelMatrix)*normal);
  vViewW=normalize(cameraPosition-wp.xyz);
  gl_Position=projectionMatrix*viewMatrix*wp;
}
`

/** 大氣：比星球大一圈的背面殼，加色混合。power 越大空氣越薄；lit=1 時明暗完全跟著太陽 */
export function Atmosphere({
  color,
  radius = 1.14,
  power = 3,
  strength = 0.9,
  lit = 0.9,
  light = KEY_LIGHT,
}: {
  color: string
  radius?: number
  power?: number
  strength?: number
  lit?: number
  light?: Vector3
}) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uColor: { value: new Color(color) },
          uFalloff: { value: power * 1.25 },
          uStrength: { value: strength },
          uRadius: { value: radius },
          uLight: { value: light.clone() },
          uLit: { value: lit },
        },
        vertexShader: ATMOSPHERE_VERT,
        fragmentShader: ATMOSPHERE_FRAG,
        side: BackSide,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    [color, radius, power, strength, lit, light],
  )
  useEffect(() => () => material.dispose(), [material])
  return (
    <mesh material={material}>
      <sphereGeometry args={[radius, 64, 48]} />
    </mesh>
  )
}

const RING_VERT = /* glsl */ `
varying vec2 vPos;
void main(){vPos=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`
const HUD_RING_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform vec3 uColor2;
uniform float uInner;
uniform float uOuter;
uniform float uMajor;
uniform float uMinor;
uniform float uDash;
uniform float uTime;
uniform float uOpacity;
varying vec2 vPos;
void main(){
  float r=length(vPos);
  float t=(r-uInner)/(uOuter-uInner);
  float ang=atan(vPos.y,vPos.x)/6.2831853+0.5;
  float fr=fwidth(t)+1e-5;
  float base=1.0-smoothstep(0.06,0.06+fr*1.5,abs(t-0.08));
  float am=abs(fract(ang*uMinor)-0.5);float aM=abs(fract(ang*uMajor)-0.5);
  // 加一點底：刻度數 0 或剛好沒有變化的像素，兩個門檻會相等，smoothstep 沒有定義（NaN 會被 Bloom 擴散成整片黑）
  float wm=fwidth(ang*uMinor)*1.2+1e-5;float wM=fwidth(ang*uMajor)*1.5+1e-5;
  float minor=(1.0-smoothstep(wm,wm*2.0,am))*step(t,0.4)*step(0.08,t);
  float major=(1.0-smoothstep(wM,wM*2.0,aM))*step(t,0.95)*step(0.08,t);
  // 資料流：外緣一圈會流動的虛線
  float dash=step(0.5,fract(ang*uDash-uTime*0.08))*(1.0-smoothstep(0.05,0.05+fr*1.5,abs(t-0.78)))*step(0.5,uDash);
  float a=max(max(base,minor*0.6),max(major,dash));
  vec3 col=mix(uColor,uColor2,major*step(0.5,uMajor)*0.85);
  gl_FragColor=vec4(col,a*uOpacity);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

/** HUD 風的刻度環（尺寸標註環、資料環）：躺在 XZ 平面，major／minor 是一圈有幾格刻度，dash>0 多一圈流動的虛線 */
export function HudRing({
  inner,
  outer,
  color,
  color2,
  major = 36,
  minor = 180,
  dash = 0,
  opacity = 0.9,
  speed = 0.03,
  tilt = [0, 0, 0],
}: {
  inner: number
  outer: number
  color: string
  color2?: string
  major?: number
  minor?: number
  dash?: number
  opacity?: number
  speed?: number
  tilt?: [number, number, number]
}) {
  const ref = useRef<Mesh | null>(null)
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uColor: { value: new Color(color) },
          uColor2: { value: new Color(color2 ?? color) },
          uInner: { value: inner },
          uOuter: { value: outer },
          uMajor: { value: major },
          uMinor: { value: minor },
          uDash: { value: dash },
          uTime: { value: 0 },
          uOpacity: { value: opacity },
        },
        vertexShader: RING_VERT,
        fragmentShader: HUD_RING_FRAG,
        side: DoubleSide,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    [color, color2, inner, outer, major, minor, dash, opacity],
  )
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }, dt) => {
    material.uniforms.uTime.value = clock.elapsedTime
    if (ref.current) ref.current.rotation.z += dt * speed
  })
  return (
    <group rotation={tilt}>
      <mesh ref={ref} rotation-x={-Math.PI / 2} material={material}>
        <ringGeometry args={[inner, outer, 160, 1]} />
      </mesh>
    </group>
  )
}

// ───────────────────────── glb ─────────────────────────

export const bodyModelPath = (name: string) => `/models/bodies/${name}.glb`

export interface BodyModel {
  root: Object3D
  /** 材質名稱以 Glow 開頭的發光材質（已換成強調色），元件自己調 emissiveIntensity */
  glows: MeshStandardMaterial[]
  node: (name: string) => Object3D | undefined
}

/**
 * 載入 public/models/bodies/<name>.glb（Meshopt），回傳這個元件自己的一份（同一個 glb 掛很多次時互不影響，例：7 個航標）。
 * 發光材質（Glow*）的顏色換成 accent。`hull`：材質名稱 → 船殼參數（hull.ts；放在模組層級的常數，不要每次新建）。
 */
export function useBodyModel(name: string, accent: string, hull?: Record<string, HullOptions>): BodyModel {
  const { scene } = useGLTF(bodyModelPath(name), false, true)
  // 降到 low 時換回沒有船殼的材質（省效能）；high ↔ mid 不用重建
  const plated = useTier() !== 'low'
  const model = useMemo<BodyModel>(() => {
    const root = scene.clone(true)
    const glows: MeshStandardMaterial[] = []
    const cloned = new Map<string, MeshStandardMaterial>()
    root.traverse((o) => {
      const mesh = o as Mesh
      if (!mesh.isMesh) return
      const src = mesh.material as MeshStandardMaterial
      let mat = cloned.get(src.uuid)
      if (!mat) {
        mat = src.clone()
        cloned.set(src.uuid, mat)
        if (mat.name.startsWith('Glow')) {
          glows.push(mat)
          if (hull) applyHull(mat, { cell: 1, glow: true })
        } else if (hull?.[mat.name]) applyHull(mat, { ...hull[mat.name], scale: mesh.scale.x })
      }
      mesh.material = mat
    })
    return { root, glows, node: (n) => root.getObjectByName(n) }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- plated：applyHull 讀的是模組狀態
  }, [scene, hull, plated])
  useEffect(() => {
    for (const m of model.glows) m.emissive.set(accent)
  }, [model, accent])
  useEffect(
    () => () => {
      model.root.traverse((o) => {
        const mesh = o as Mesh
        if (mesh.isMesh) (mesh.material as MeshStandardMaterial).dispose()
      })
    },
    [model],
  )
  return model
}
