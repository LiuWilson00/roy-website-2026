/** Virsody：展間行星——實景掃描的點雲球，一道掃描環上下掃過，外面浮著一圈畫框（展牆上的作品）。 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  InstancedBufferAttribute,
  Object3D,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
  type Group,
  type Mesh,
  type Points,
} from 'three'
import type { BodyProps } from '../../content'
import { Spin, useBodyMaterial } from '../lib/kit'

const CORE = /* glsl */ `
void main(){
  vec3 n=normalize(vObj);
  float f=clamp(dot(vNormalW,vViewW),0.0,1.0);
  float diff=clamp(dot(vNormalW,uLight),0.0,1.0);
  // 展間的地面格線：淡淡的經緯格
  vec2 uv=vec2(atan(n.z,n.x)/6.2831853+0.5,asin(clamp(n.y,-1.0,1.0))/3.14159265+0.5);
  vec2 g=uv*vec2(32.0,16.0);
  vec2 gd=0.5-abs(fract(g)-0.5);
  float grid=max(lineAA(gd.x,0.0),lineAA(gd.y,0.0))*smoothstep(1.0,0.6,abs(n.y));
  vec3 col=vec3(0.012,0.022,0.03)*(0.3+2.4*sunlight(dot(vNormalW,uLight)))+uAccent*grid*0.07*(0.4+0.6*diff)+uAccent*pow(1.0-f,3.5)*(0.1+0.4*diff+0.15*uFocus);
  gl_FragColor=vec4(col,1.0);
}
`
const CLOUD_VERT = /* glsl */ `
attribute float aSeed;
uniform float uTime;uniform float uSize;uniform float uScan;
varying float vGlow;varying float vHit;
void main(){
  float d=abs(position.y-uScan);
  float hit=smoothstep(0.17,0.0,d);
  vHit=hit;
  vGlow=0.2+0.12*sin(uTime*1.3+aSeed*40.0)+0.55*hit;
  vec4 mv=modelViewMatrix*vec4(position*(1.0+hit*0.035),1.0);
  gl_PointSize=uSize*(0.6+0.6*aSeed+0.9*hit)/-mv.z;
  gl_Position=projectionMatrix*mv;
}
`
const CLOUD_FRAG = /* glsl */ `
uniform vec3 uColor;
varying float vGlow;varying float vHit;
void main(){
  float d=length(gl_PointCoord-0.5);
  float a=smoothstep(0.5,0.1,d);
  gl_FragColor=vec4(mix(uColor,vec3(1.0),vHit*0.6)*vGlow,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`
const FRAME_VERT = /* glsl */ `
attribute float aSeed;
varying vec2 vUv;varying float vSeed;
void main(){
  vUv=uv;vSeed=aSeed;
  gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.0);
}
`
const FRAME_FRAG = /* glsl */ `
uniform vec3 uColor;uniform float uTime;
varying vec2 vUv;varying float vSeed;
float h2(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 p=abs(vUv-0.5);
  float edge=max(p.x,p.y);
  float border=smoothstep(0.455,0.468,edge);
  float inner=1.0-smoothstep(0.42,0.43,edge);
  // 畫作：幾塊色塊（展間裡那種海報）
  vec2 g=floor(vUv*vec2(2.0,3.0));
  float h=h2(g+vSeed*17.0);
  vec3 art=mix(vec3(0.07,0.1,0.95),uColor*0.9,step(0.55,h));
  art=mix(art,vec3(1.0,0.42,0.38),step(0.84,h));
  art=mix(art,vec3(0.9,0.92,0.95),step(h,0.14));
  float breathe=0.8+0.2*sin(uTime*0.9+vSeed*30.0);
  vec3 col=mix(art*0.7*breathe,uColor*1.5,border);
  gl_FragColor=vec4(col,max(border,inner*0.92));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

/** 掃描點雲：球面上均勻撒點、半徑帶一點雜訊（掃描的粗糙感），留幾塊沒掃到的空洞 */
function useCloud(count: number) {
  return useMemo(() => {
    const rand = rng(5)
    const pos = new Float32Array(count * 3)
    const seeds = new Float32Array(count)
    const golden = Math.PI * (3 - Math.sqrt(5))
    let n = 0
    for (let i = 0; i < count; i++) {
      const y = 1 - (2 * (i + 0.5)) / count
      const r = Math.sqrt(1 - y * y)
      const a = i * golden
      const x = Math.cos(a) * r
      const z = Math.sin(a) * r
      // 空洞：低頻的假雜訊
      const hole = Math.sin(x * 3.1 + 1.3) * Math.sin(y * 2.7 - 0.4) * Math.sin(z * 3.4 + 2.1)
      if (hole > 0.3 && rand() > 0.15) continue
      const k = 1 + (rand() - 0.5) * 0.035
      pos.set([x * k, y * k, z * k], n * 3)
      seeds[n] = rand()
      n++
    }
    return new BufferGeometry()
      .setAttribute('position', new BufferAttribute(pos.subarray(0, n * 3), 3))
      .setAttribute('aSeed', new BufferAttribute(seeds.subarray(0, n), 1))
  }, [count])
}

/** 畫框：兩圈、朝外，直幅橫幅交錯 */
function Frames({ accent }: { accent: string }) {
  const count = 11
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(1, 1)
    const rand = rng(41)
    g.setAttribute('aSeed', new InstancedBufferAttribute(Float32Array.from({ length: count }, () => rand()), 1))
    return g
  }, [])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uColor: { value: new Color(accent) }, uTime: { value: 0 } },
        vertexShader: FRAME_VERT,
        fragmentShader: FRAME_FRAG,
        side: DoubleSide,
        transparent: true,
      }),
    [accent],
  )
  const matrices = useMemo(() => {
    const rand = rng(97)
    const o = new Object3D()
    const out = new Vector3()
    return Array.from({ length: count }, (_, i) => {
      const upper = i % 2 === 0
      const a = (i / count) * Math.PI * 2
      const y = upper ? 0.34 + rand() * 0.1 : -0.3 - rand() * 0.12
      const r = 1.3 + rand() * 0.08
      const ring = Math.sqrt(Math.max(0.01, r * r - y * y))
      o.position.set(Math.cos(a) * ring, y, Math.sin(a) * ring)
      o.rotation.set(0, 0, 0)
      o.lookAt(out.set(o.position.x * 2, o.position.y * 1.2, o.position.z * 2))
      const portrait = i % 3 !== 0
      const s = 0.3 + rand() * 0.1
      o.scale.set(portrait ? s * 0.78 : s * 1.25, s, 1)
      o.updateMatrix()
      return o.matrix.clone()
    })
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.elapsedTime
  })
  return (
    <instancedMesh
      args={[geometry, material, count]}
      frustumCulled={false}
      ref={(mesh) => {
        if (!mesh) return
        matrices.forEach((m, i) => mesh.setMatrixAt(i, m))
        mesh.instanceMatrix.needsUpdate = true
      }}
    />
  )
}

const tmp = new Vector3()

export default function PlanetVirsody(props: BodyProps) {
  const { tier, accent, proximity } = props
  const core = useBodyMaterial(CORE, props)
  const cloud = useCloud(tier === 'high' ? 7000 : 4200)
  const points = useRef<Points | null>(null)
  const ring = useRef<Group | null>(null)
  const ringMesh = useRef<Mesh | null>(null)
  const cloudMat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uSize: { value: 40 }, uScan: { value: 0 }, uColor: { value: new Color(accent) } },
        vertexShader: CLOUD_VERT,
        fragmentShader: CLOUD_FRAG,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    [accent],
  )
  useEffect(() => () => cloud.dispose(), [cloud])
  useEffect(() => () => cloudMat.dispose(), [cloudMat])
  useFrame(({ clock, size, viewport }) => {
    const t = clock.elapsedTime
    // 掃描環：上下來回；掃到的點變大變亮
    const scan = Math.sin(t * 0.38) * 1.08
    const u = cloudMat.uniforms
    u.uTime.value = t
    u.uScan.value = scan
    const scale = points.current ? points.current.getWorldScale(tmp).x : 1
    u.uSize.value = (0.019 + 0.004 * proximity.current) * scale * size.height * viewport.dpr
    if (ring.current && ringMesh.current) {
      const r = Math.sqrt(Math.max(0, 1 - Math.min(1, scan * scan)))
      ring.current.position.y = scan
      ring.current.scale.setScalar(Math.max(0.001, r * 1.05 + 0.02))
      ringMesh.current.visible = Math.abs(scan) < 1
    }
  })
  return (
    <group rotation={[0.24, 0, -0.14]}>
      <Spin speed={0.06}>
        <mesh material={core}>
          <sphereGeometry args={[0.93, 48, 32]} />
        </mesh>
        <points ref={points} geometry={cloud} material={cloudMat} frustumCulled={false} />
        <group ref={ring}>
          <mesh ref={ringMesh} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.985, 1.015, 96, 1]} />
            <meshBasicMaterial color={accent} transparent opacity={0.9} side={DoubleSide} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
      </Spin>
      <Spin speed={-0.045}>
        <Frames accent={accent} />
      </Spin>
    </group>
  )
}
