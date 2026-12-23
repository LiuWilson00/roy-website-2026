/** 全社區：聚落行星——夜面佈滿一簇簇暖色燈火，像社區的窗；邊緣一道晨昏線。 */
import { Vector3 } from 'three'
import type { BodyProps } from '../../content'
import { Atmosphere, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

/** 光從右後方來：正面大半是夜面，燈火才看得到 */
const LIGHT = new Vector3(0.82, 0.3, -0.42).normalize()

const FRAG = /* glsl */ `
float lights(vec3 n,float scale,float density){
  vec3 p=n*scale;vec3 id=floor(p);vec3 f=fract(p)-0.5;
  float h=hash31(id);
  vec3 o=(vec3(hash31(id+11.0),hash31(id+23.0),hash31(id+37.0))-0.5)*0.6;
  float d=length(f-o);
  float tw=0.75+0.25*sin(uTime*(0.6+h*2.0)+h*40.0);
  return step(1.0-density,h)*smoothstep(0.2,0.02,d)*tw;
}
void main(){
  vec3 n=normalize(vObj);
  float h=fbm(n*1.8+vec3(5.0,1.0,2.0))+0.3*fbm(n*5.0);
  float land=smoothstep(-0.02,0.08,h);
  // 聚落：低頻雜訊決定哪裡有人住，裡面再分大街小巷
  float settle=smoothstep(0.05,0.45,fbm(n*3.2+vec3(9.0,4.0,1.0)))*land;
  float l=lights(n,36.0,0.55)*0.8+lights(n,78.0,0.5)+lights(n,150.0,0.35)*0.7;
  float roads=lineAA(fbm(n*7.0+3.0),0.012)*0.5;
  float city=(l+roads*0.6)*settle;
  float sun=dot(vNormalW,uLight);
  float day=smoothstep(-0.1,0.3,sun);
  vec3 N=normalize(vNormalW);
  vec3 ground=mix(vec3(0.014,0.04,0.08),mix(vec3(0.075,0.07,0.06),vec3(0.2,0.15,0.1),smoothstep(0.1,0.6,h)),land);
  vec3 col=ground*(sunlight(dot(bump(N,max(h,0.03),0.06),uLight))*2.0+vec3(0.13,0.16,0.24));
  // 城市的光暈：聚落上空一層暖霧，燈才不會像貼上去的點
  float haze=settle*settle*(1.0-day);
  col+=uAccent*vec3(1.0,0.7,0.45)*haze*0.1;
  col+=mix(uAccent,vec3(1.0,0.9,0.7),0.25)*city*(1.0-day)*(1.5+0.6*uFocus+0.4*uProx);
  // 晨昏線的暖光
  col+=uAccent*smoothstep(0.25,0.0,abs(sun-0.05))*0.12;
  float rim=pow(1.0-clamp(dot(vNormalW,vViewW),0.0,1.0),3.2);
  col+=vec3(0.1,0.18,0.4)*rim*0.45*(1.0-day);
  col=aerial(col,uAccent,sun,0.8);
  gl_FragColor=vec4(col,1.0);
}
`

export default function PlanetCegCommunity(props: BodyProps) {
  const material = useBodyMaterial(FRAG, props, { light: LIGHT })
  return (
    <>
      <Spin speed={0.025} tilt={0.2}>
        <mesh material={material}>
          <sphereGeometry args={sphereArgs(props.tier)} />
        </mesh>
      </Spin>
      <Atmosphere color={props.accent} radius={1.1} strength={0.9} lit={1} light={LIGHT} />
    </>
  )
}
