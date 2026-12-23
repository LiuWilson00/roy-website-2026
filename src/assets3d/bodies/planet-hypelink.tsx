/** hypelink：節點行星——二十面體線框，光點沿著邊線流動，節點會脈動。 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  IcosahedronGeometry,
  ShaderMaterial,
  Vector3,
  type InstancedMesh,
  Matrix4,
} from 'three'
import type { BodyProps } from '../../content'
import { Spin, useBodyMaterial } from '../lib/kit'

const CORE = /* glsl */ `
void main(){
  float f=clamp(dot(vNormalW,vViewW),0.0,1.0);
  float diff=clamp(dot(vNormalW,uLight),0.0,1.0);
  vec3 N=normalize(vNormalW);
  // 玻璃球：裡面有慢慢流動的光，表面有一道反光
  vec3 n=normalize(vObj);
  float flow=fbm(n*2.0+vec3(uTime*0.05,-uTime*0.03,0.0)+0.6*fbm(n*3.1+uTime*0.02));
  float s=clamp(dot(N,normalize(uLight+normalize(vViewW))),0.0,1.0);
  vec3 col=vec3(0.03,0.008,0.055)*(0.35+2.0*sunlight(dot(N,uLight)));
  col+=uAccent*vec3(0.7,0.5,1.0)*smoothstep(0.05,0.7,flow)*(0.1+0.16*f);
  col+=vec3(1.0,0.85,1.0)*(pow(s,60.0)*0.05+pow(s,420.0)*0.45);
  col+=uAccent*pow(1.0-f,3.2)*(0.2+0.35*diff+0.15*uFocus);
  gl_FragColor=vec4(col,0.9);
}
`
const FLOW_VERT = /* glsl */ `
attribute vec3 aEnd;attribute vec2 aSeed;
uniform float uTime;uniform float uSize;
varying float vFade;
void main(){
  float t=fract(uTime*(0.12+aSeed.y*0.22)+aSeed.x);
  vec3 p=mix(position,aEnd,t);
  vFade=sin(t*3.14159);
  vec4 mv=modelViewMatrix*vec4(p,1.0);
  gl_PointSize=uSize*(0.6+0.8*aSeed.y)/-mv.z;
  gl_Position=projectionMatrix*mv;
}
`
const FLOW_FRAG = /* glsl */ `
uniform vec3 uColor;varying float vFade;
void main(){
  float d=length(gl_PointCoord-0.5);
  float a=smoothstep(0.5,0.0,d);
  gl_FragColor=vec4(mix(uColor,vec3(1.0),a*a*0.7),a*vFade);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

function useNetwork(detail: number, flowPerEdge: number) {
  return useMemo(() => {
    const ico = new IcosahedronGeometry(1, detail)
    const pos = ico.getAttribute('position')
    const key = (v: Vector3) => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`
    const nodes = new Map<string, Vector3>()
    const edges = new Map<string, [Vector3, Vector3]>()
    for (let i = 0; i < pos.count; i += 3) {
      const tri = [0, 1, 2].map((k) => new Vector3().fromBufferAttribute(pos, i + k))
      for (const v of tri) if (!nodes.has(key(v))) nodes.set(key(v), v)
      for (let k = 0; k < 3; k++) {
        const a = key(tri[k])
        const b = key(tri[(k + 1) % 3])
        const id = a < b ? `${a}|${b}` : `${b}|${a}`
        if (!edges.has(id)) edges.set(id, [nodes.get(a)!, nodes.get(b)!])
      }
    }
    ico.dispose()
    const edgeList = [...edges.values()]
    const line = new Float32Array(edgeList.length * 6)
    edgeList.forEach(([a, b], i) => line.set([a.x, a.y, a.z, b.x, b.y, b.z], i * 6))
    const lines = new BufferGeometry().setAttribute('position', new BufferAttribute(line, 3))
    // 光點：每條邊幾顆，方向隨機
    let seed = 7
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    const n = edgeList.length * flowPerEdge
    const start = new Float32Array(n * 3)
    const end = new Float32Array(n * 3)
    const seeds = new Float32Array(n * 2)
    for (let i = 0; i < n; i++) {
      const [a, b] = edgeList[i % edgeList.length]
      const [s, e] = rand() > 0.5 ? [a, b] : [b, a]
      start.set([s.x, s.y, s.z], i * 3)
      end.set([e.x, e.y, e.z], i * 3)
      seeds.set([rand(), rand()], i * 2)
    }
    const flow = new BufferGeometry()
      .setAttribute('position', new BufferAttribute(start, 3))
      .setAttribute('aEnd', new BufferAttribute(end, 3))
      .setAttribute('aSeed', new BufferAttribute(seeds, 2))
    return { nodes: [...nodes.values()], lines, flow }
  }, [detail, flowPerEdge])
}

export default function PlanetHypelink(props: BodyProps) {
  const { tier, accent, proximity } = props
  const net = useNetwork(1, tier === 'high' ? 2 : 1)
  const core = useBodyMaterial(CORE, props, { transparent: true })
  const nodeMesh = useRef<InstancedMesh | null>(null)
  const flowMat = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uSize: { value: 60 }, uColor: { value: new Color(accent) } },
        vertexShader: FLOW_VERT,
        fragmentShader: FLOW_FRAG,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    [accent],
  )
  const m = useMemo(() => new Matrix4(), [])
  useEffect(
    () => () => {
      net.lines.dispose()
      net.flow.dispose()
    },
    [net],
  )
  useEffect(() => () => flowMat.dispose(), [flowMat])
  useFrame(({ clock, size, viewport }) => {
    const t = clock.elapsedTime
    flowMat.uniforms.uTime.value = t
    // 點的大小跟著畫面高度與 DPR（gl_PointSize 是實體像素）；外層 group 的縮放由 modelView 的距離處理不到，所以乘上去
    const scale = nodeMesh.current ? nodeMesh.current.getWorldScale(tmp).x : 1
    flowMat.uniforms.uSize.value = 0.06 * scale * size.height * viewport.dpr
    const mesh = nodeMesh.current
    if (!mesh) return
    const boost = 1 + 0.5 * proximity.current
    net.nodes.forEach((p, i) => {
      // 節點輪流脈動：像訊號在網路上傳
      const pulse = 0.5 + 0.5 * Math.sin(t * 1.6 + i * 1.7)
      const s = (i % 3 === 0 ? 0.034 : 0.02) * (0.7 + 0.6 * pulse * pulse) * boost
      mesh.setMatrixAt(i, m.makeScale(s, s, s).setPosition(p))
    })
    mesh.instanceMatrix.needsUpdate = true
  })
  return (
    <Spin speed={0.09} tilt={0.35}>
      <mesh material={core}>
        <icosahedronGeometry args={[0.8, 2]} />
      </mesh>
      <lineSegments geometry={net.lines}>
        <lineBasicMaterial color={accent} transparent opacity={0.95} toneMapped={false} />
      </lineSegments>
      <lineSegments geometry={net.lines} scale={0.8}>
        <lineBasicMaterial color={accent} transparent opacity={0.28} />
      </lineSegments>
      <instancedMesh ref={nodeMesh} args={[undefined, undefined, net.nodes.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </instancedMesh>
      <points geometry={net.flow} material={flowMat} frustumCulled={false} />
    </Spin>
  )
}

const tmp = new Vector3()
