/** 母星：暖色的類地行星——海、金色大陸、流動的雲、暖色大氣。5 顆衛星（核心價值）由 origin 區的 Scene 畫（可用 ../lib/Moon）。 */
import type { BodyProps } from '../../content'
import { Atmosphere, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

const FRAG = /* glsl */ `
float cloudAt(vec3 n){
  vec3 q=n*2.3+vec3(uTime*0.012,0.0,uTime*0.008);
  float w=fbm(n*4.4+3.0);
  return smoothstep(0.02,0.62,fbm(q+0.55*w)+0.12*w);
}
void main(){
  vec3 n=normalize(vObj);
  vec3 N=normalize(vNormalW);vec3 V=normalize(vViewW);
  float h=fbm(n*1.6+vec3(3.1,0.0,7.7))+0.35*fbm(n*4.2);
  float land=smoothstep(0.035,0.055,h);
  float high=smoothstep(0.22,0.62,h);
  // 海：越靠岸越淺、越亮
  vec3 ocean=mix(vec3(0.006,0.03,0.075),vec3(0.02,0.15,0.21),smoothstep(-0.45,0.05,h));
  ocean=mix(ocean,vec3(0.07,0.34,0.36),smoothstep(-0.06,0.04,h)*0.75);
  // 陸：海岸灘地 → 綠帶 → 金色高原 → 淺色山脊
  vec3 soil=mix(vec3(0.33,0.25,0.13),vec3(0.13,0.17,0.07),smoothstep(0.04,0.1,h));
  soil=mix(soil,vec3(0.5,0.31,0.12),smoothstep(0.12,0.28,h));
  soil=mix(soil,uAccent*vec3(0.85,0.78,0.7),high);
  soil=mix(soil,vec3(0.86,0.8,0.72),smoothstep(0.62,0.85,h));
  vec3 col=mix(ocean,soil,land);
  float ice=smoothstep(0.76,0.84,abs(n.y)+0.12*h);
  col=mix(col,vec3(0.86,0.91,0.95),ice);
  vec3 B=bump(N,max(h,0.04),0.055*(0.35+0.65*land));
  float mu=dot(N,uLight);
  // 雲：自己有厚度；影子沿著光的反方向落在地表
  float cloud=cloudAt(n);
  #if OCTAVES > 3
  float shade=cloudAt(normalize(n+vLightO*0.035));
  #else
  float shade=cloud;
  #endif
  vec3 ground=col*(sunlight(dot(B,uLight))*(1.0-0.62*shade*(1.0-cloud))+NIGHT);
  // 海面反光：一塊寬的加一點亮的
  float s=clamp(dot(N,normalize(uLight+V)),0.0,1.0);
  ground+=vec3(1.0,0.86,0.68)*(pow(s,22.0)*0.16+pow(s,160.0)*0.6)*(1.0-land)*(1.0-ice)*(1.0-shade)*smoothstep(0.0,0.3,mu);
  vec3 CN=bump(N,cloud,0.028);
  vec3 sky=vec3(0.96,0.95,0.94)*(sunlight(dot(CN,uLight))*0.95+NIGHT);
  vec3 lit=mix(ground,sky,cloud*0.9);
  // 夜面：海岸邊零星的燈火
  float night=1.0-smoothstep(-0.12,0.12,mu);
  vec3 lp=n*110.0;float lights=step(0.8,hash31(floor(lp)))*smoothstep(0.42,0.1,length(fract(lp)-0.5))*land*night*smoothstep(0.3,0.5,h+0.3);
  lit+=uAccent*lights*1.3*(1.0-0.8*cloud);
  lit=aerial(lit,mix(uAccent,vec3(0.55,0.72,1.0),0.35),mu,0.75+0.2*uFocus);
  gl_FragColor=vec4(lit,1.0);
}
`

export default function Homeworld(props: BodyProps) {
  const material = useBodyMaterial(FRAG, props)
  return (
    <>
      <Spin speed={0.02} tilt={0.3}>
        <mesh material={material}>
          <sphereGeometry args={sphereArgs(props.tier)} />
        </mesh>
      </Spin>
      <Atmosphere color={props.accent} radius={1.13} strength={0.95} power={2.6} />
    </>
  )
}
