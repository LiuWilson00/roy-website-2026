/**
 * 海報圖／資產檢視頁（dev only）：一次畫一個天體，透明底 1024×1024，燈光跟引擎一致（ambient＋平行光＋強調色點光）。
 * tools/blender/posters/render.mjs 用 Playwright 開這頁、等 window.__posterReady、截圖轉 webp。
 */
/* eslint-disable react-refresh/only-export-components -- dev 檢視頁，不需要 fast refresh */
import { StrictMode, Suspense, useEffect, useMemo, useRef, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import { AdditiveBlending, Color, Matrix4, MeshStandardMaterial, Quaternion, ShaderMaterial, Vector3, type Group, type Mesh } from 'three'
import { GUIDE, SECTORS, type BodyProps } from '../../content'
import type { BodyId } from '../../content/schema'
import { bodies, POSTER_FRAME } from '../index'
import { NOISE } from '../lib/glsl'
import { KEY_LIGHT } from '../lib/kit'
import { setHullTier } from '../lib/hull'
import { plateIris } from '../lib/irisHull'
import { useRocks } from '../lib/rocks'
import { IrisParts, LifeSubject } from './life'

const params = new URLSearchParams(location.search)
const bodyId = (params.get('body') ?? 'homeworld') as BodyId | 'iris'
const tier = (params.get('tier') === 'mid' ? 'mid' : 'high') as BodyProps['tier']
const clip = params.get('clip') ?? 'idle'
/** MW-20：?life=<Node> 看生態資產（參數見 ./life.tsx）；?body=iris&parts=slot:id,… 把零件掛到 IRIS 上 */
const lifeName = params.get('life')
const partsSpec = params.get('parts')
if (params.get('bg')) document.body.classList.add('bg')

/** 作品星球的強調色（DESIGN.md §4.4）；其餘用所在區域的光色 */
const PLANET_ACCENT: Partial<Record<BodyId, string>> = {
  'planet-cadasu-pro': '#3DE8FF',
  'planet-cadasu-saas': '#5B8CFF',
  'planet-ghost': '#C9B8FF',
  'planet-ceg-community': '#FFB547',
  'planet-shangliu': '#E8C98A',
  'planet-laushu': '#FF8A7A',
  'planet-virsody': '#B6F35A',
  'planet-hypelink': '#FF4FD8',
  'planet-window-seat': '#FFE45C',
}
const accentOf = (id: BodyId | 'iris'): string =>
  id === 'iris' ? '#3DE8FF' : (PLANET_ACCENT[id] ?? SECTORS.find((s) => s.bodies.includes(id))?.accent ?? '#3DE8FF')

/** 取景：frame＝要放進畫面的半徑（POSTER_FRAME）；dir＝相機方向（看向原點） */
const DIR: Partial<Record<BodyId | 'iris', [number, number, number]>> = {
  iris: [-0.62, 0.3, -1],
  launchpad: [0.3, 0.62, 1],
  beacon: [0.25, 0.3, 1],
  'signal-station': [0.35, 0.28, 1],
  'asteroid-belt': [0, 0.25, 1],
  nebula: [0, 0, 1],
  'planet-cadasu-pro': [0, 0.22, 1],
  'planet-cadasu-saas': [0, 0.22, 1],
  'planet-shangliu': [0, 0.12, 1],
  'planet-laushu': [0, 0.2, 1],
  'planet-ghost': [0, 0.1, 1],
  'planet-window-seat': [0, 0.2, 1],
}
const dirOverride = params.get('dir')?.split(',').map(Number) as [number, number, number] | undefined
const view = { frame: Number(params.get('frame')) || (bodyId === 'iris' ? 0.78 : POSTER_FRAME[bodyId]), dir: dirOverride ?? DIR[bodyId] ?? ([0, 0.15, 1] as [number, number, number]) }
const FOV = 26

function Framing() {
  const camera = useThree((s) => s.camera)
  useEffect(() => {
    if (lifeName) return // LifeSubject 自己依包圍球取景
    const d = view.frame / Math.tan((FOV * Math.PI) / 360)
    camera.position.copy(new Vector3(...view.dir).normalize().multiplyScalar(d))
    camera.lookAt(0, 0, 0)
  }, [camera])
  return null
}

function Ready() {
  useEffect(() => {
    const id = window.setTimeout(() => {
      ;(window as unknown as { __posterReady: boolean }).__posterReady = true
    }, 1500)
    return () => window.clearTimeout(id)
  }, [])
  return null
}

function Iris() {
  const group = useRef<Group | null>(null)
  const { scene, animations } = useGLTF(GUIDE.model, false, true)
  useMemo(() => plateIris(scene), [scene])
  const { actions } = useAnimations(animations, group)
  useEffect(() => {
    actions[clip]?.reset().play()
    ;(window as unknown as { __iris: unknown }).__iris = {
      clips: animations.map((a) => a.name),
      nodes: GUIDE.nodes.map((n) => {
        const o = scene.getObjectByName(n) as Mesh | undefined
        return { name: n, mesh: !!o?.isMesh, material: (o?.material as MeshStandardMaterial | undefined)?.type, emissive: !!(o?.material as MeshStandardMaterial | undefined)?.emissive }
      }),
    }
  }, [actions, animations, scene])
  useFrame((_, dt) => {
    const ring = scene.getObjectByName('LensRing')
    if (ring) ring.rotation.z += dt * 0.6
  })
  return (
    <group ref={group}>
      <primitive object={scene} />
      {partsSpec && <IrisParts iris={scene} spec={partsSpec} />}
    </group>
  )
}

/** 小行星帶的海報：帶子本身在 1024 方圖裡太細，改畫一小群石塊的特寫 */
function RockCluster({ accent }: { accent: string }) {
  const rocks = useRocks()
  const material = useMemo(
    () => new MeshStandardMaterial({ color: new Color('#8c7f6a').lerp(new Color(accent), 0.35), roughness: 0.95, flatShading: true }),
    [accent],
  )
  const items = useMemo(() => {
    let s = 11
    const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    const big: [number, number, number, number][] = [
      [-0.1, 0.02, 0, 0.46],
      [0.62, 0.22, -0.3, 0.24],
      [-0.7, -0.2, 0.2, 0.2],
      [0.42, -0.42, 0.3, 0.15],
      [-0.4, 0.5, -0.2, 0.13],
    ]
    const small = Array.from({ length: 46 }, () => [(rand() - 0.5) * 2.1, (rand() - 0.5) * 1.5, (rand() - 0.5) * 1.2, 0.015 + rand() * rand() * 0.07] as [number, number, number, number])
    return [...big, ...small].map(([x, y, z, k], i) => {
      const q = new Quaternion().setFromAxisAngle(new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(), rand() * 6.28)
      const rock = rocks[i === 0 ? 4 : i % 4]
      return { rock, matrix: new Matrix4().compose(new Vector3(x, y, z), q, new Vector3(k, k * (0.8 + rand() * 0.3), k)).multiply(rock.base) }
    })
  }, [rocks])
  return (
    <>
      {items.map((it, i) => (
        <mesh key={i} geometry={it.rock.geometry} material={material} matrixAutoUpdate={false} matrix={it.matrix} />
      ))}
    </>
  )
}

/** 星雲的海報（場景裡的霧由引擎畫，這張只給 static／low tier 與 OG 圖用） */
function NebulaPoster({ accent }: { accent: string }) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        defines: { OCTAVES: 5 },
        uniforms: { uColor: { value: new Color(accent) }, uColor2: { value: new Color('#FF4FD8') } },
        vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
        fragmentShader: `uniform vec3 uColor;uniform vec3 uColor2;varying vec2 vUv;${NOISE}
void main(){
  vec2 p=(vUv-0.5)*2.0;float r=length(p);
  vec3 q=vec3(p*1.6,0.3);
  float n=fbm(q+0.9*fbm(q*1.8+2.0));
  float cloud=smoothstep(-0.25,0.7,n)*smoothstep(1.0,0.15,r+0.25*n);
  float core=smoothstep(0.7,0.0,r)*0.35;
  vec3 col=mix(uColor*0.8,mix(uColor,uColor2,smoothstep(0.2,0.8,fbm(q*1.2+5.0)+0.4)),cloud)*1.9;
  // 幾顆星（三個星座的位置感）
  vec2 g=floor(vUv*46.0);float h=hash21(g);
  float star=step(0.965,h)*smoothstep(0.35,0.0,length(fract(vUv*46.0)-0.5))*smoothstep(1.0,0.5,r);
  col+=vec3(1.0)*star*2.0;
  gl_FragColor=vec4(col,clamp(cloud*1.1+core+star,0.0,1.0));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    [accent],
  )
  return (
    <mesh material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}

function Subject() {
  const accent = accentOf(bodyId)
  const proximity = useRef(1)
  const gl = useThree((s) => s.gl)
  // ?hull=off：看改前的材質（不套船殼、舊的打光）
  const plated = params.get('hull') !== 'off'
  useMemo(() => setHullTier(gl, plated ? 'high' : 'low'), [gl, plated])
  let node: ReactNode
  if (lifeName) node = <LifeSubject name={lifeName} />
  else if (bodyId === 'iris') node = <Iris />
  else if (bodyId === 'nebula') node = <NebulaPoster accent={accent} />
  else if (bodyId === 'asteroid-belt' && !params.get('raw')) node = <RockCluster accent={accent} />
  else {
    const Body = bodies[bodyId]
    node = Body ? <Body tier={tier} accent={accent} proximity={proximity} focused={false} /> : null
  }
  return (
    <>
      <ambientLight intensity={plated ? 0.22 : 0.55} />
      <directionalLight intensity={plated ? 1.75 : 2.2} color="#fff1dc" position={KEY_LIGHT.clone().multiplyScalar(10)} />
      <pointLight intensity={plated ? 0.22 : 0.9} decay={0} color={accent} position={[3, -2, 4]} />
      {node}
      <Ready />
    </>
  )
}

createRoot(document.getElementById('stage')!).render(
  <StrictMode>
    <Canvas dpr={1} gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true, premultipliedAlpha: false }} camera={{ fov: FOV, near: 0.1, far: 100 }}>
      <Framing />
      <Suspense fallback={null}>
        <Subject />
      </Suspense>
    </Canvas>
  </StrictMode>,
)
