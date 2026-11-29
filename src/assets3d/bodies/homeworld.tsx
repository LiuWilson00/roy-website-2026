/** 母星：暖色的類地行星——海、金色大陸、流動的雲、暖色大氣。5 顆衛星（核心價值）由 origin 區的 Scene 畫（可用 ../lib/Moon）。 */
import type { BodyProps } from '../../content'
import { Atmosphere, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

const FRAG = /* glsl */ `
void main(){
  vec3 n=normalize(vObj);
  float h=fbm(n*1.6+vec3(3.1,0.0,7.7))+0.35*fbm(n*4.2);
  float land=smoothstep(0.02,0.1,h);
  float high=smoothstep(0.25,0.6,h);
  vec3 ocean=mix(vec3(0.015,0.07,0.13),vec3(0.03,0.16,0.22),smoothstep(-0.5,0.05,h));
  vec3 soil=mix(vec3(0.42,0.27,0.1),uAccent*0.85,high);
  soil=mix(soil,vec3(0.16,0.2,0.08),smoothstep(0.1,0.0,abs(h-0.14))*0.6);
  vec3 col=mix(ocean,soil,land);
  float ice=smoothstep(0.78,0.9,abs(n.y)+0.08*h);
  col=mix(col,vec3(0.9,0.93,0.95),ice);
  float diff=clamp(dot(vNormalW,uLight),0.0,1.0);
  vec3 hv=normalize(uLight+vViewW);
  float spec=pow(clamp(dot(vNormalW,hv),0.0,1.0),48.0)*(1.0-land)*0.7;
  // 雲：比地表轉得快一點
  float c=fbm(n*2.6+vec3(uTime*0.012,0.0,uTime*0.008)+0.5*fbm(n*5.0));
  float cloud=smoothstep(0.08,0.5,c)*0.85;
  col=mix(col,vec3(1.0,0.97,0.92),cloud);
  float term=smoothstep(-0.15,0.35,dot(vNormalW,uLight));
  vec3 lit=col*(0.05+1.1*diff)+vec3(1.0,0.9,0.75)*spec*diff;
  // 夜面：海岸邊零星的燈火
  vec3 lp=n*110.0;float lights=step(0.8,hash31(floor(lp)))*smoothstep(0.42,0.1,length(fract(lp)-0.5))*land*(1.0-term)*smoothstep(0.3,0.5,fbm(n*4.0+2.0)+0.4);
  lit+=uAccent*lights*1.3;
  float rim=pow(1.0-clamp(dot(vNormalW,vViewW),0.0,1.0),3.0);
  lit+=uAccent*rim*(0.25+0.35*term)*(0.7+0.3*uFocus);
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
      <Atmosphere color={props.accent} radius={1.12} strength={0.75} power={2.6} />
    </>
  )
}
