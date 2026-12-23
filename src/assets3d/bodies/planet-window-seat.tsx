/**
 * Window Seat（MW-30）：舷窗行星——深色岩殼上一格一格的窗，有的亮、有的暗、輪流亮起，
 * 像很多座位上的 session 在工作；外面一圈虛線刻度環代表並行的 session。
 * 3 個 draw call（球＋Atmosphere＋HudRing），跟 cadasu-saas 同級（mid tier draw call 吃緊）。
 */
import type { BodyProps } from '../../content'
import { Atmosphere, HudRing, Spin, sphereArgs, useBodyMaterial } from '../lib/kit'

const FRAG = /* glsl */ `
void main(){
  vec3 n=normalize(vObj);
  // 經緯度格：赤道附近窗多、兩極留白
  float lon=atan(n.z,n.x)/6.28318+0.5;
  float lat=asin(clamp(n.y,-1.0,1.0))/3.14159+0.5;
  vec2 grid=vec2(lon*84.0,lat*42.0);
  vec2 cell=floor(grid);
  vec2 f=fract(grid);
  float id=hash21(cell);
  // 窗框：格子裡一個圓角矩形
  vec2 d=abs(f-0.5);
  float win=1.0-smoothstep(0.23,0.29,max(d.x*0.9,d.y*1.3));
  // 輪流亮起：每格自己的相位，亮的大約四成
  float phase=fract(id*7.31+uTime*(0.03+0.05*fract(id*13.7)));
  // 一區一區亮（像有人在的街區），不是整顆平均撒
  float district=smoothstep(0.22,0.36,fbm(n*2.4+vec3(3.1,0.0,1.7)));
  float on=step(0.32,id)*district*smoothstep(0.0,0.08,phase)*(1.0-smoothstep(0.82,0.9,phase));
  float band=1.0-smoothstep(0.62,0.9,abs(n.y));
  // 岩殼
  float rock=fbm(n*3.2);
  vec3 shell=mix(vec3(0.035,0.04,0.055),vec3(0.11,0.12,0.15),rock);
  shell=mix(shell,vec3(0.025,0.028,0.036),win*0.5*band);
  // 船殼：大片的接縫、窗框往內凹，低角度的光會勾出邊
  vec2 pan=vec2(lon*14.0,lat*7.0);
  vec2 pd=0.5-abs(fract(pan)-0.5);
  float seam=max(lineAA(pd.x,0.004),lineAA(pd.y,0.004))*band;
  shell*=(0.82+0.36*hash21(floor(pan)))*(1.0-0.55*seam);
  vec3 N=normalize(vNormalW);
  float mu=dot(N,uLight);
  vec3 B=bump(N,rock*0.6-win*band*0.35-seam*0.4,0.02);
  float s=clamp(dot(B,normalize(uLight+normalize(vViewW))),0.0,1.0);
  vec3 col=shell*(sunlight(dot(B,uLight))*1.25+NIGHT*2.0)+vec3(1.0,0.93,0.8)*pow(s,20.0)*0.09*smoothstep(0.0,0.3,mu);
  // 窗光不吃日照（夜面也亮），靠近時更亮
  vec3 glow=mix(uAccent,vec3(1.0,0.82,0.55),step(0.93,fract(id*31.7)));
  // 窗裡是一間房：上緣亮、往下暗，有的拉了半截窗簾
  float room=0.55+0.6*f.y;
  float blind=step(0.6,fract(id*53.1))*step(0.45+0.25*fract(id*17.3),f.y);
  col+=glow*win*on*band*room*(1.0-0.75*blind)*(0.9+0.6*uFocus+0.3*uProx);
  // 漏到窗框外的光
  col+=glow*on*band*(1.0-win)*smoothstep(0.75,0.25,max(d.x,d.y)*1.6)*0.07;
  col=aerial(col,uAccent,mu,0.4+0.15*uFocus);
  gl_FragColor=vec4(col,1.0);
}
`

export default function PlanetWindowSeat(props: BodyProps) {
  const material = useBodyMaterial(FRAG, props)
  return (
    <>
      <Spin speed={0.045} tilt={0.18}>
        <mesh material={material}>
          <sphereGeometry args={sphereArgs(props.tier)} />
        </mesh>
      </Spin>
      <Atmosphere color={props.accent} radius={1.1} strength={0.6} />
      <HudRing inner={1.38} outer={1.5} color={props.accent} color2="#FFFFFF" major={12} minor={96} dash={24} speed={-0.05} tilt={[0.38, 0, 0.26]} />
    </>
  )
}
