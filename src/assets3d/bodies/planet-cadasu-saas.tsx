/** CADASU v2 SaaS：雲層伴星——藍白雲帶的小氣態行星，外面一圈流動的資料環。 */
import type { BodyProps } from '../../content'
import { Atmosphere, HudRing, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

const FRAG = /* glsl */ `
void main(){
  vec3 n=normalize(vObj);
  float t=uTime*0.02;
  float warp=fbm(n*vec3(1.6,5.0,1.6)+vec3(t,0.0,-t));
  float bands=sin((n.y+0.12*warp)*13.0)*0.5+0.5;
  float swirl=fbm(n*vec3(3.0,9.0,3.0)+warp*1.4+vec3(-t*1.5,0.0,t));
  float m=clamp(bands*0.7+swirl*0.5,0.0,1.0);
  vec3 deep=vec3(0.02,0.07,0.28);
  vec3 col=mix(deep,uAccent,smoothstep(0.1,0.55,m));
  col=mix(col,vec3(0.92,0.96,1.0),smoothstep(0.55,0.95,m));
  float diff=clamp(dot(vNormalW,uLight),0.0,1.0);
  float rim=pow(1.0-clamp(dot(vNormalW,vViewW),0.0,1.0),3.0);
  vec3 lit=col*(0.06+1.15*diff)+uAccent*rim*(0.35+0.25*uFocus);
  gl_FragColor=vec4(lit,1.0);
}
`

export default function PlanetCadasuSaas(props: BodyProps) {
  const material = useBodyMaterial(FRAG, props)
  return (
    <>
      <Spin speed={0.06} tilt={-0.25}>
        <mesh material={material}>
          <sphereGeometry args={sphereArgs(props.tier)} />
        </mesh>
      </Spin>
      <Atmosphere color={props.accent} radius={1.13} strength={0.8} />
      <HudRing inner={1.42} outer={1.62} color={props.accent} color2="#FFFFFF" major={0} minor={120} dash={48} speed={0.08} tilt={[0.45, 0, -0.3]} />
    </>
  )
}
