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
  float diff=clamp(dot(vNormalW,uLight),0.0,1.0);
  vec3 col=shell*(0.08+1.1*diff);
  // 窗光不吃日照（夜面也亮），靠近時更亮
  vec3 glow=mix(uAccent,vec3(1.0,0.82,0.55),step(0.93,fract(id*31.7)));
  col+=glow*win*on*band*(0.85+0.6*uFocus+0.3*uProx);
  float rim=pow(1.0-clamp(dot(vNormalW,vViewW),0.0,1.0),3.0);
  col+=uAccent*rim*(0.25+0.25*uFocus);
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
      <Atmosphere color={props.accent} radius={1.1} strength={0.55} />
      <HudRing inner={1.38} outer={1.5} color={props.accent} color2="#FFC978" major={12} minor={96} dash={24} speed={-0.05} tilt={[0.38, 0, 0.26]} />
    </>
  )
}
