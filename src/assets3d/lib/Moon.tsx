/**
 * 小衛星（半徑 1；外層自己縮放、擺位置）。給 origin 區的 5 顆核心價值衛星用：
 *   import Moon from '../../assets3d/lib/Moon'   （只能在 Scene.tsx／scene/ 裡 import）
 *   <group position={…} scale={0.6}><Moon tier={tier} accent="#FFC978" seed={2} kind="ice" proximity={ref} focused={i === current} /></group>
 *
 * kind 決定表面：
 *   rock  灰岩＋隕石坑
 *   ice   冰殼＋藍色裂縫
 *   lava  玄武岩＋發光熔岩脈
 *   dune  鏽紅沙丘條紋＋極冠
 *   gas   小型氣態衛星的雲帶
 */
import { useEffect, useMemo } from 'react'
import type { BodyProps } from '../../content'
import { sphereArgs, useBodyMaterial } from './kit'

export type MoonKind = 'rock' | 'ice' | 'lava' | 'dune' | 'gas'
const KIND_ID: Record<MoonKind, number> = { rock: 0, ice: 1, lava: 2, dune: 3, gas: 4 }

const FRAG = /* glsl */ `
uniform float uSeed;
uniform float uKind;
// 細胞雜訊：到最近兩個特徵點的距離（裂縫／熔岩脈用 F2−F1）
vec2 cells(vec3 p){
  vec3 id=floor(p);vec3 f=fract(p);
  float f1=8.0,f2=8.0;
  for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)for(int z=-1;z<=1;z++){
    vec3 g=vec3(float(x),float(y),float(z));
    vec3 o=vec3(hash31(id+g),hash31(id+g+17.1),hash31(id+g+31.7));
    float d=length(g+o-f);
    if(d<f1){f2=f1;f1=d;}else if(d<f2){f2=d;}
  }
  return vec2(f1,f2);
}
float craters(vec3 n,float s){
  vec3 q=n*s+uSeed*3.1;vec3 id=floor(q);vec3 f=fract(q)-0.5;
  float r=length(f);float on=step(0.6,hash31(id));
  float bowl=smoothstep(0.33,0.2,r)*on;
  float lip=smoothstep(0.26,0.33,r)*smoothstep(0.4,0.33,r)*on;
  return bowl-0.6*lip;
}
void main(){
  vec3 n=normalize(vObj);
  vec3 p=n*2.0+uSeed*13.7;
  float h=fbm(p)+0.45*fbm(p*3.1)+0.2*fbm(p*7.3);
  vec3 col;vec3 glow=vec3(0.0);
  float rough=1.0;
  if(uKind<0.5){
    // rock：冷灰岩，兩種尺度的坑
    float c=craters(n,4.0)+0.6*craters(n,9.0);
    col=mix(vec3(0.16,0.16,0.17),vec3(0.58,0.57,0.55),smoothstep(-0.6,0.7,h));
    col*=1.0-0.45*max(c,0.0);col+=0.08*max(-c,0.0);
  }else if(uKind<1.5){
    // ice：白藍冰殼＋粗細兩層裂縫
    vec2 v=cells(n*5.0+uSeed);
    float crack=1.0-smoothstep(0.0,0.06,v.y-v.x);
    vec2 v2=cells(n*13.0+uSeed*2.0);
    float fine=1.0-smoothstep(0.0,0.04,v2.y-v2.x);
    col=mix(vec3(0.70,0.80,0.88),vec3(0.95,0.97,1.0),smoothstep(-0.4,0.6,h));
    col=mix(col,vec3(0.22,0.52,0.78),crack*0.85+fine*0.35);
    rough=0.55;
  }else if(uKind<2.5){
    // lava：黑玄武岩，被扭曲的裂谷裡只有一部分在發光
    vec3 w=n*3.2+vec3(fbm(p*1.3),fbm(p*1.3+5.2),fbm(p*1.3+9.7))*0.9+uSeed;
    vec2 v=cells(w);
    float edge=v.y-v.x;
    float vein=1.0-smoothstep(0.0,0.05,edge);
    float halo=1.0-smoothstep(0.0,0.22,edge);
    float live=smoothstep(-0.1,0.35,fbm(p*1.1+uSeed*2.0));
    float pulse=0.7+0.3*sin(uTime*1.3+uSeed*4.0+h*6.0);
    col=mix(vec3(0.035,0.03,0.035),vec3(0.17,0.15,0.15),smoothstep(-0.5,0.8,h));
    col=mix(col,vec3(0.3,0.08,0.02),halo*live*0.5);
    glow=(vec3(1.0,0.32,0.05)*halo*0.35+vec3(1.0,0.78,0.3)*vein)*live*pulse*2.0;
  }else if(uKind<3.5){
    // dune：鏽紅沙丘，被雜訊扭曲的緯度條紋＋極冠
    float lat=n.y;
    float band=sin(lat*18.0+fbm(p*1.6)*3.5);
    col=mix(vec3(0.42,0.17,0.08),vec3(0.82,0.5,0.28),0.5+0.5*band);
    col=mix(col,col*0.6,smoothstep(0.2,0.8,fbm(p*4.0)));
    col=mix(col,vec3(0.93,0.9,0.86),smoothstep(0.78,0.86,abs(lat)+0.05*h));
  }else{
    // gas：迷你氣態衛星，慢慢流動的雲帶
    float lat=n.y+0.08*fbm(vec3(n.xz*3.0,uTime*0.05)+uSeed);
    float band=sin(lat*11.0+uSeed)*0.5+0.5;
    float swirl=fbm(vec3(lat*6.0,n.x*2.0+uTime*0.04,n.z*2.0));
    col=mix(vec3(0.36,0.30,0.55),vec3(0.86,0.78,0.92),band);
    col=mix(col,vec3(0.55,0.42,0.7),smoothstep(0.1,0.6,swirl));
    rough=0.7;
  }
  // 只留一點區域色，不再把每顆都染成同一個色調
  col=mix(col,uAccent,0.04+0.12*uFocus);
  vec3 N=normalize(vNormalW);
  float mu=dot(N,uLight);
  float diff=clamp(mu,0.0,1.0);
  vec3 sun=sunlight(dot(bump(N,h,uKind>3.5?0.0:0.05),uLight));
  float spec=pow(clamp(dot(reflect(-uLight,vNormalW),vViewW),0.0,1.0),24.0)*(1.0-rough)*0.6;
  float rim=pow(1.0-clamp(dot(vNormalW,vViewW),0.0,1.0),3.0);
  vec3 lit=col*(sun*1.05+NIGHT*2.0)+vec3(spec)*diff+glow*(0.35+0.65*(1.0-diff));
  gl_FragColor=vec4(lit+uAccent*rim*(0.12+0.6*uFocus),1.0);
}
`

export default function Moon({ seed = 0, kind = 'rock', ...props }: BodyProps & { seed?: number; kind?: MoonKind }) {
  const uniforms = useMemo(() => ({ uSeed: { value: seed }, uKind: { value: KIND_ID[kind] } }), [seed, kind])
  const material = useBodyMaterial(FRAG, props, { uniforms })
  useEffect(() => {
    material.uniforms.uSeed.value = seed
    material.uniforms.uKind.value = KIND_ID[kind]
  }, [material, seed, kind])
  return (
    <mesh material={material}>
      <sphereGeometry args={sphereArgs(props.tier === 'high' ? 'mid' : props.tier)} />
    </mesh>
  )
}
