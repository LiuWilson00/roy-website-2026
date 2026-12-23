/** Ghost：霧行星——半透明的霧殼、裡面忽明忽暗的光、邊緣飄散的霧絲。 */
import { AdditiveBlending } from 'three'
import type { BodyProps } from '../../content'
import { Atmosphere, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

const CORE = /* glsl */ `
void main(){
  vec3 n=normalize(vObj);
  float f=clamp(dot(vNormalW,vViewW),0.0,1.0);
  float flick=0.55+0.45*snoise(vec3(uTime*0.7,n.x*2.0,n.y*2.0));
  float pulse=0.75+0.25*sin(uTime*1.3);
  vec3 col=mix(uAccent*vec3(0.8,0.7,1.0),vec3(1.0),pow(f,6.0)*0.22)*(0.38+0.4*flick)*pulse*(1.0+0.4*uFocus);
  gl_FragColor=vec4(col,pow(f,1.8)*0.9);
}
`
const FOG = /* glsl */ `
uniform float uLayer;
void main(){
  vec3 n=normalize(vObj);
  float t=uTime*0.03;
  vec3 p=n*(1.5+uLayer)+vec3(t,t*0.6,-t)+uLayer*7.0;
  float d=fbm(p+0.8*fbm(p*2.1-vec3(t*2.0)));
  float f=clamp(dot(vNormalW,vViewW),0.0,1.0);
  float diff=clamp(dot(vNormalW,uLight)*0.6+0.5,0.0,1.0);
  // 霧的自遮：往光的方向再看一眼，前面有霧擋著的地方比較暗
  #if OCTAVES > 3
  float ahead=fbm(p+vLightO*0.28+0.8*d);
  diff*=1.0-0.6*smoothstep(-0.1,0.6,ahead);
  #endif
  // 中心透出核心的光，邊緣霧比較厚
  float density=smoothstep(-0.35,0.55,d);
  float edge=mix(1.0,0.45,pow(f,1.5));
  float alpha=density*edge*(0.46-0.16*uLayer);
  alpha*=smoothstep(0.0,0.25,f);
  vec3 violet=uAccent*vec3(0.55,0.42,1.0);
  vec3 col=mix(violet*0.45,uAccent*0.8,density*0.7)*(0.2+0.95*diff);
  float inner=pow(f,2.4)*(0.55+0.45*sin(uTime*1.3+d*4.0));
  col+=uAccent*inner*0.2;
  col+=violet*pow(1.0-f,2.0)*0.3;
  gl_FragColor=vec4(col,alpha);
}
`
const WISP = /* glsl */ `
void main(){
  vec3 n=normalize(vObj);
  float t=uTime*0.05;
  float d=fbm(n*vec3(2.2,5.0,2.2)+vec3(t,-t*0.4,t*0.7));
  float f=clamp(dot(vNormalW,vViewW),0.0,1.0);
  float wisp=smoothstep(0.12,0.6,d)*smoothstep(0.0,0.3,f)*smoothstep(0.75,0.3,f);
  gl_FragColor=vec4(uAccent*vec3(0.75,0.65,1.0),wisp*0.35);
}
`

export default function PlanetGhost(props: BodyProps) {
  const core = useBodyMaterial(CORE, props, { transparent: true, blending: AdditiveBlending, depthWrite: false })
  const fogInner = useBodyMaterial(FOG, props, { transparent: true, depthWrite: false, uniforms: { uLayer: { value: 0 } } })
  const fogOuter = useBodyMaterial(FOG, props, { transparent: true, depthWrite: false, uniforms: { uLayer: { value: 1 } } })
  const wisp = useBodyMaterial(WISP, props, { transparent: true, blending: AdditiveBlending, depthWrite: false })
  const high = props.tier === 'high'
  return (
    <>
      <mesh material={core} renderOrder={1}>
        <sphereGeometry args={[0.5, 32, 24]} />
      </mesh>
      <Spin speed={0.03} tilt={0.15}>
        <mesh material={fogInner} renderOrder={2}>
          <sphereGeometry args={sphereArgs(props.tier, 0.86)} />
        </mesh>
      </Spin>
      <Spin speed={-0.02} tilt={-0.3}>
        <mesh material={fogOuter} renderOrder={3}>
          <sphereGeometry args={sphereArgs(props.tier, 1)} />
        </mesh>
      </Spin>
      <Atmosphere color="#8F7BFF" radius={1.2} strength={0.32} power={2.4} lit={0.3} />
      {high && (
        <Spin speed={0.045} tilt={0.5}>
          <mesh material={wisp} renderOrder={4} scale={[1.22, 1.12, 1.22]}>
            <sphereGeometry args={[1, 48, 32]} />
          </mesh>
        </Spin>
      )}
    </>
  )
}
