/** CADASU v2 SaaS：雲層伴星——藍白雲帶的小氣態行星，外面一圈流動的資料環。 */
import type { BodyProps } from '../../content'
import { Atmosphere, HudRing, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

const FRAG = /* glsl */ `
void main(){
  vec3 n=normalize(vObj);
  float t=uTime*0.02;
  // 兩次扭曲：雲帶的邊緣才會捲起來，像真的氣流在擠
  float warp=fbm(n*vec3(1.6,5.0,1.6)+vec3(t,0.0,-t));
  float curl=fbm(n*vec3(3.4,8.0,3.4)+warp*2.2+vec3(-t*1.5,0.0,t));
  float bands=sin((n.y+0.1*warp+0.045*curl)*15.0)*0.5+0.5;
  // 一個大風暴眼
  vec3 eye=normalize(vec3(0.55,-0.28,0.79));
  float ed=length((n-eye)*vec3(1.0,1.9,1.0));
  float storm=smoothstep(0.34,0.05,ed);
  float spin=sin(ed*46.0-atan(n.y-eye.y,n.x-eye.x)*2.0-uTime*0.25)*0.5+0.5;
  float m=clamp(bands*0.62+curl*0.55+0.08,0.0,1.0);
  m=mix(m,0.45+0.5*spin,storm*0.8);
  vec3 col=mix(vec3(0.012,0.045,0.2),uAccent*0.9,smoothstep(0.08,0.55,m));
  col=mix(col,vec3(0.86,0.93,1.0),smoothstep(0.5,1.0,m));
  vec3 N=normalize(vNormalW);
  float mu=dot(N,uLight);
  vec3 lit=col*(sunlight(dot(bump(N,m,0.02),uLight))+NIGHT);
  lit=aerial(lit,uAccent,mu,0.9+0.3*uFocus);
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
      <Atmosphere color={props.accent} radius={1.13} strength={0.9} />
      <HudRing inner={1.42} outer={1.62} color={props.accent} color2="#FFFFFF" major={0} minor={120} dash={48} speed={0.08} tilt={[0.45, 0, -0.3]} />
    </>
  )
}
