/** 上流物業：環帶行星——大理石紋的氣態行星，細緻的金色行星環。 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Color, DoubleSide, ShaderMaterial, Vector3, type Mesh } from 'three'
import type { BodyProps } from '../../content'
import { Atmosphere, KEY_LIGHT, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

const FRAG = /* glsl */ `
void main(){
  vec3 n=normalize(vObj);
  float t=uTime*0.01;
  // 大理石紋：雜訊扭曲後取正弦
  vec3 q=n*vec3(1.4,3.6,1.4)+vec3(t,0.0,0.0);
  float w=fbm(q+1.6*fbm(q*1.7+4.0));
  float vein=sin((n.y*5.5+w*3.2)*3.14159);
  float m=vein*0.5+0.5;
  vec3 cream=vec3(0.93,0.89,0.8);
  vec3 stone=vec3(0.36,0.3,0.26);
  vec3 col=mix(stone,cream,smoothstep(0.15,0.75,m));
  col=mix(col,uAccent,smoothstep(0.06,0.0,abs(vein))*0.85);
  col=mix(col,vec3(0.14,0.11,0.1),smoothstep(0.55,0.9,fbm(n*6.0+w))*0.35);
  vec3 N=normalize(vNormalW);
  float mu=dot(N,uLight);
  // 金色紋理微微凹下去；拋光大理石的反光
  float groove=smoothstep(0.1,0.0,abs(vein));
  vec3 B=bump(N,-groove*0.6+0.4*w,0.004);
  // 環落在星球上的影子：從表面往光走，碰到環面（物件座標的 y=0）的位置是不是在環的範圍裡
  float tr=-n.y/(abs(vLightO.y)<1e-3?1e-3:vLightO.y);
  float rr=length(n.xz+vLightO.xz*tr);
  float rt=(rr-1.28)/(2.15-1.28);
  float ringShade=step(0.0,tr)*smoothstep(0.0,0.05,rt)*smoothstep(1.0,0.92,rt);
  ringShade*=(0.62+0.3*sin(rr*58.0))*(1.0-0.8*smoothstep(0.04,0.0,abs(rt-0.42)));
  vec3 sun=sunlight(dot(B,uLight))*(1.0-0.8*ringShade);
  float s=clamp(dot(B,normalize(uLight+normalize(vViewW))),0.0,1.0);
  vec3 lit=col*(sun+NIGHT)+vec3(1.0,0.94,0.82)*(pow(s,26.0)*0.12+pow(s,140.0)*0.35)*smoothstep(0.0,0.3,mu)*(1.0-ringShade);
  lit=aerial(lit,uAccent,mu,0.45+0.2*uFocus);
  gl_FragColor=vec4(lit,1.0);
}
`
const RING_VERT = /* glsl */ `
varying vec2 vPos;varying vec3 vWorld;
void main(){vPos=position.xy;vec4 wp=modelMatrix*vec4(position,1.0);vWorld=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}
`
const RING_FRAG = /* glsl */ `
uniform vec3 uColor;uniform vec3 uLight;uniform vec3 uCenter;uniform float uScale;
varying vec2 vPos;varying vec3 vWorld;
float h1(float x){return fract(sin(x*127.1)*43758.5453);}
void main(){
  float r=length(vPos);
  float t=(r-1.28)/(2.15-1.28);
  // 一圈圈粗細不同的環縫
  // 細紋比一個像素還密時收成平均值：遠處、側看才不會閃成鋸齒
  float px=fwidth(r);
  float f1=smoothstep(0.02,0.006,px);float f2=smoothstep(0.006,0.0018,px);
  float n1=mix(0.5,h1(floor(r*90.0)),f1);float n2=mix(0.5,h1(floor(r*260.0)),f2);
  float a=0.0;
  a+=0.55*(0.5+0.5*sin(r*58.0));
  a+=0.3*n1;
  a+=0.25*n2;
  a*=smoothstep(0.0,0.04,t)*smoothstep(1.0,0.9,t);
  a*=1.0-0.85*smoothstep(0.03,0.0,abs(t-0.42));
  a*=1.0-0.6*smoothstep(0.015,0.0,abs(t-0.74));
  // 行星落在環上的影子
  vec3 rel=(vWorld-uCenter)/uScale;
  float along=dot(rel,uLight);
  float off=length(rel-uLight*along);
  float shadow=1.0-smoothstep(1.02,0.92,off)*step(along,0.0)*0.85;
  vec3 gold=uColor*vec3(1.05,0.9,0.62);
  vec3 col=mix(gold*0.62,mix(gold,vec3(1.0,0.95,0.8),0.35),mix(0.5,h1(floor(r*90.0)+3.0),f1)*0.7+0.3*n2)*1.15*shadow;
  // 逆光時冰粒會往前散射：環靠近光的那側比較亮
  col*=0.82+0.4*pow(clamp(dot(normalize(vWorld-cameraPosition),uLight)*0.5+0.5,0.0,1.0),3.0);
  gl_FragColor=vec4(col,clamp(a*1.25,0.0,1.0)*0.92);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

function GoldRing({ accent }: { accent: string }) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: {
          uColor: { value: new Color(accent) },
          uLight: { value: KEY_LIGHT.clone() },
          uCenter: { value: new Vector3() },
          uScale: { value: 1 },
        },
        vertexShader: RING_VERT,
        fragmentShader: RING_FRAG,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
      }),
    [accent],
  )
  useEffect(() => () => material.dispose(), [material])
  const ref = useRef<Mesh | null>(null)
  useFrame(() => {
    // 影子要知道行星的世界位置與縮放（引擎包在外層的 group）
    const mesh = ref.current
    if (!mesh) return
    const e = mesh.matrixWorld.elements
    material.uniforms.uCenter.value.set(e[12], e[13], e[14])
    material.uniforms.uScale.value = Math.hypot(e[0], e[1], e[2])
  })
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} material={material} renderOrder={2}>
      <ringGeometry args={[1.28, 2.15, 160, 1]} />
    </mesh>
  )
}

export default function PlanetShangliu(props: BodyProps) {
  const material = useBodyMaterial(FRAG, props)
  return (
    <group rotation={[0.36, 0, -0.22]}>
      <Spin speed={0.04}>
        <mesh material={material}>
          <sphereGeometry args={sphereArgs(props.tier)} />
        </mesh>
      </Spin>
      <Atmosphere color={props.accent} radius={1.09} strength={0.55} />
      <GoldRing accent={props.accent} />
    </group>
  )
}
