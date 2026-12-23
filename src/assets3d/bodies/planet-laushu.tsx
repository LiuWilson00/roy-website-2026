/** Laushu：帳本行星——球面是一格格的帳本欄列與對帳掃描線，上面飄著雲（雲端事務所），外圈繞著一帶單據。 */
import { useEffect, useMemo } from 'react'
import { Color, DoubleSide, InstancedBufferAttribute, Object3D, PlaneGeometry, ShaderMaterial, Vector3 } from 'three'
import type { BodyProps } from '../../content'
import { Atmosphere, HudRing, KEY_LIGHT, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

const AMBER = '#FFB547'

const FRAG = /* glsl */ `
uniform vec3 uAmber;
void main(){
  vec3 n=normalize(vObj);
  float lat=asin(clamp(n.y,-1.0,1.0));
  vec2 uv=vec2(atan(n.z,n.x)/6.2831853+0.5,lat/3.14159265+0.5);
  float pole=smoothstep(1.42,1.05,abs(lat));
  // 帳本：16 欄 × 30 列，每 4 欄一組（摘要｜說明｜說明｜金額）
  vec2 c=uv*vec2(16.0,30.0);
  vec2 id=floor(c);vec2 f=fract(c);
  float kind=mod(id.x,4.0);
  float rule=lineAA(0.5-abs(f.y-0.5),0.0);
  float colLine=lineAA(f.x,0.0)*step(kind,0.5)+lineAA(f.x,0.0)*step(2.5,kind)*0.5;
  float h=hash21(id+7.0);
  float filled=step(0.24,hash21(id+31.0));
  float isAmount=step(2.5,kind);
  float len=mix(0.28+0.58*h,0.3+0.42*h,isAmount);
  float x0=mix(0.1,0.9-len,isAmount);
  float bar=step(x0,f.x)*step(f.x,x0+len)*(1.0-smoothstep(0.07,0.12,abs(f.y-0.5)))*filled;
  float header=step(mod(id.y,10.0),0.5);
  // 對帳掃描：沿經度前進，掃過的金額欄變亮
  float dx=fract(uv.x-uTime*0.03+1.0);
  float band=smoothstep(0.1,0.0,dx);
  float done=smoothstep(0.55,0.45,dx);
  vec3 N=normalize(vNormalW);
  float mu=dot(N,uLight);
  float diff=clamp(mu,0.0,1.0);
  float rim=pow(1.0-clamp(dot(vNormalW,vViewW),0.0,1.0),2.8);
  float glow=0.38+0.62*smoothstep(-0.3,0.7,mu);
  float power=0.75+0.3*uProx+0.25*uFocus;
  vec3 col=vec3(0.045,0.014,0.03)*(0.3+2.4*sunlight(mu));
  col+=uAccent*header*0.07*pole*glow;
  col+=uAccent*(rule*0.2+colLine*0.42)*pole*glow;
  vec3 ink=mix(vec3(0.82,0.74,0.78),uAccent,0.25);
  col+=ink*bar*(1.0-isAmount)*0.34*pole*glow*power;
  col+=uAmber*bar*isAmount*(0.35+0.75*done+1.5*band)*pole*glow*power;
  col+=uAccent*band*0.07;
  // 雲：慢慢飄的雲團蓋在帳本上
  float cl=smoothstep(0.12,0.62,fbm(n*2.3+vec3(uTime*0.014,0.0,uTime*0.006)));
  #if OCTAVES > 3
  vec3 sn=normalize(n+vLightO*0.05);
  float sh=smoothstep(0.12,0.62,fbm(sn*2.3+vec3(uTime*0.014,0.0,uTime*0.006)));
  col*=1.0-0.6*sh*(1.0-cl);
  #endif
  vec3 cloud=mix(vec3(1.0,0.95,0.93),uAccent,0.22)*(sunlight(dot(bump(N,cl,0.04),uLight))*0.95+NIGHT);
  col=mix(col,cloud,cl*0.72);
  col=aerial(col,uAccent,mu,0.6+0.2*uFocus);
  col+=uAccent*rim*0.1;
  gl_FragColor=vec4(col,1.0);
}
`

const SHEET_VERT = /* glsl */ `
attribute float aSeed;
varying vec2 vUv;varying float vSeed;varying vec3 vNormalW;
void main(){
  vUv=uv;vSeed=aSeed;
  vec4 wp=modelMatrix*instanceMatrix*vec4(position,1.0);
  vNormalW=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*wp;
}
`
const SHEET_FRAG = /* glsl */ `
uniform vec3 uColor;uniform vec3 uAmber;uniform vec3 uLight;
varying vec2 vUv;varying float vSeed;varying vec3 vNormalW;
void main(){
  vec2 p=abs(vUv-0.5);
  float edge=max(p.x,p.y);
  float border=smoothstep(0.445,0.47,edge);
  // 單據上的幾行字與右下角的印章
  float row=fract(vUv.y*7.0);
  float rowId=floor(vUv.y*7.0);
  float w=0.35+0.5*fract(sin((rowId+vSeed*13.0)*91.7)*43758.5453);
  float text=step(0.16,vUv.x)*step(vUv.x,0.16+w*0.68)*step(abs(row-0.5),0.16)*step(1.5,rowId)*step(rowId,5.5);
  float stamp=smoothstep(0.02,0.0,abs(length(vUv-vec2(0.72,0.24))-0.12));
  float lit=0.45+0.55*abs(dot(vNormalW,uLight));
  vec3 paper=mix(vec3(0.95,0.9,0.9),uColor,0.18)*0.5*lit;
  vec3 col=paper;
  col=mix(col,vec3(0.2,0.12,0.16),text*0.75);
  col=mix(col,uAmber*1.3,stamp);
  col=mix(col,uColor*1.5,border);
  gl_FragColor=vec4(col,0.94);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

/** 單據帶：一圈小紙片，朝外、各自歪一點，整圈慢慢轉 */
function Receipts({ count, accent }: { count: number; accent: string }) {
  const geometry = useMemo(() => {
    const g = new PlaneGeometry(0.15, 0.2)
    let seed = 11
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    const seeds = new Float32Array(count)
    for (let i = 0; i < count; i++) seeds[i] = rand()
    g.setAttribute('aSeed', new InstancedBufferAttribute(seeds, 1))
    return g
  }, [count])
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uColor: { value: new Color(accent) }, uAmber: { value: new Color(AMBER) }, uLight: { value: KEY_LIGHT.clone() } },
        vertexShader: SHEET_VERT,
        fragmentShader: SHEET_FRAG,
        side: DoubleSide,
        transparent: true,
      }),
    [accent],
  )
  const matrices = useMemo(() => {
    let seed = 23
    const rand = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
    const o = new Object3D()
    const out = new Vector3()
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + rand() * 0.12
      const r = 1.42 + rand() * 0.3
      o.position.set(Math.cos(a) * r, (rand() - 0.5) * 0.16, Math.sin(a) * r)
      o.lookAt(out.copy(o.position).multiplyScalar(2))
      o.rotateZ((rand() - 0.5) * 0.9)
      o.rotateX((rand() - 0.5) * 0.7)
      const s = 0.75 + rand() * 0.6
      o.scale.set(s, s, s)
      o.updateMatrix()
      return o.matrix.clone()
    })
  }, [count])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])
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

export default function PlanetLaushu(props: BodyProps) {
  const material = useBodyMaterial(FRAG, props, { uniforms: { uAmber: { value: new Color(AMBER) } } })
  return (
    <group rotation={[0.3, 0, 0.16]}>
      <Spin speed={0.04}>
        <mesh material={material}>
          <sphereGeometry args={sphereArgs(props.tier)} />
        </mesh>
      </Spin>
      <Atmosphere color={props.accent} radius={1.1} strength={0.7} lit={0.8} />
      <HudRing inner={1.24} outer={1.3} color={props.accent} color2={AMBER} major={12} minor={120} opacity={0.55} speed={-0.02} />
      <Spin speed={0.11}>
        <Receipts count={props.tier === 'high' ? 44 : 24} accent={props.accent} />
      </Spin>
    </group>
  )
}
