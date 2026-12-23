/** CADASU Pro：藍圖行星——深色球體上的發光工程圖線框與經緯格，外圈是尺寸標註的刻度環。 */
import { Color } from 'three'
import type { BodyProps } from '../../content'
import { Atmosphere, HudRing, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

const AMBER = '#FFB547'

const FRAG = /* glsl */ `
uniform vec3 uAmber;
void main(){
  vec3 n=normalize(vObj);
  float lat=asin(clamp(n.y,-1.0,1.0));
  vec2 uv=vec2(atan(n.z,n.x)/6.2831853+0.5,lat/3.14159265+0.5);
  float pole=smoothstep(1.45,1.1,abs(lat));
  // 經緯格：粗格 15°、細格 5°
  vec2 g=uv*vec2(24.0,12.0);
  vec2 gd=0.5-abs(fract(g)-0.5);
  float coarse=max(lineAA(gd.x,0.0),lineAA(gd.y,0.0));
  vec2 g2=uv*vec2(72.0,36.0);
  vec2 gd2=0.5-abs(fract(g2)-0.5);
  float fine=max(lineAA(gd2.x,0.0),lineAA(gd2.y,0.0))*pole;
  // 工程圖：每格隨機一種圖元（矩形＋尺寸線／同心圓＋十字／剖面線）
  vec2 c=uv*vec2(12.0,6.0);
  vec2 id=floor(c);vec2 f=fract(c)-0.5;
  float h=hash21(id+3.0);float h2=hash21(id+17.0);
  float shape=0.0;float dim=0.0;
  if(h<0.34){
    vec2 sz=vec2(0.2+0.14*h2,0.14+0.12*hash21(id+29.0));
    vec2 d=abs(f)-sz;
    shape=lineAA(max(d.x,d.y),0.004);
    vec2 d2=abs(f)-sz*0.55;
    shape=max(shape,lineAA(max(d2.x,d2.y),0.002)*0.6);
    float y=-sz.y-0.09;
    dim=lineAA(f.y-y,0.003)*step(abs(f.x),sz.x);
    dim=max(dim,lineAA(abs(f.x)-sz.x,0.003)*step(abs(f.y-y),0.04));
  }else if(h<0.58){
    float r=0.16+0.16*h2;
    shape=lineAA(length(f)-r,0.004);
    shape=max(shape,lineAA(length(f)-r*0.42,0.003)*0.7);
    shape=max(shape,min(lineAA(f.x,0.002),step(abs(f.y),r*1.25))*0.5);
    shape=max(shape,min(lineAA(f.y,0.002),step(abs(f.x),r*1.25))*0.5);
    dim=lineAA(f.x-f.y,0.003)*step(length(f),r*1.5)*step(r,length(f));
  }else if(h<0.72){
    vec2 d=abs(f)-vec2(0.3,0.2);
    float inside=step(max(d.x,d.y),0.0);
    shape=max(lineAA(max(d.x,d.y),0.004),inside*step(0.82,fract((f.x+f.y)*16.0))*0.45);
  }
  shape*=pole;dim*=pole;
  // 掃描帶：由南往北掃，掃到的線變亮（工程圖被辨識）
  float sweep=fract(uTime*0.045);
  float band=smoothstep(0.1,0.0,abs(uv.y-sweep))+smoothstep(0.1,0.0,abs(uv.y-sweep+1.0));
  // 線條微微凸起，會接到太陽的光；底是暗色玻璃
  vec3 N=normalize(vNormalW);
  float mu=dot(N,uLight);
  vec3 B=bump(N,max(shape,coarse*0.5),0.006);
  float diff=clamp(mu,0.0,1.0);
  float s=clamp(dot(B,normalize(uLight+normalize(vViewW))),0.0,1.0);
  float rim=pow(1.0-clamp(dot(vNormalW,vViewW),0.0,1.0),2.6);
  float topo=fbm(n*2.2+4.0);
  vec3 base=mix(vec3(0.004,0.013,0.035),vec3(0.01,0.045,0.085),smoothstep(-0.4,0.5,topo))*(0.35+2.4*sunlight(mu));
  base+=uAccent*lineAA(fract(topo*7.0)-0.5,0.0)*0.05*(0.4+diff);
  base+=vec3(0.75,0.95,1.0)*(pow(s,30.0)*0.035+pow(s,320.0)*0.3)*smoothstep(0.0,0.3,mu);
  float glow=0.42+0.58*smoothstep(-0.3,0.7,mu);
  float power=(0.7+0.3*uProx+0.25*uFocus);
  vec3 col=base;
  col+=uAccent*(coarse*0.34+fine*0.09)*glow;
  col+=uAccent*shape*(0.9+1.6*band)*glow*power;
  col+=uAmber*dim*(0.8+1.2*band)*glow*power;
  col+=uAccent*band*0.05;
  col=aerial(col,uAccent,mu,0.55);
  col+=uAccent*rim*0.12;
  gl_FragColor=vec4(col,1.0);
}
`

export default function PlanetCadasuPro(props: BodyProps) {
  const material = useBodyMaterial(FRAG, props, { uniforms: { uAmber: { value: new Color(AMBER) } } })
  return (
    <>
      <Spin speed={0.035} tilt={0.22}>
        <mesh material={material}>
          <sphereGeometry args={sphereArgs(props.tier)} />
        </mesh>
      </Spin>
      <Atmosphere color={props.accent} radius={1.1} strength={0.62} lit={0.75} />
      <HudRing inner={1.32} outer={1.46} color={props.accent} color2={AMBER} major={36} minor={180} tilt={[0.32, 0, 0.18]} />
      <HudRing inner={1.62} outer={1.67} color={props.accent} major={0} minor={72} opacity={0.5} speed={-0.02} tilt={[-0.5, 0, -0.35]} />
    </>
  )
}
