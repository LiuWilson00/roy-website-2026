/**
 * 岩石小衛星（半徑 1；外層自己縮放、擺位置）。給 origin 區的 5 顆核心價值衛星用：
 *   import Moon from '../../assets3d/lib/Moon'   （只能在 Scene.tsx／scene/ 裡 import）
 *   <group position={…} scale={0.6}><Moon tier={tier} accent="#FFC978" seed={2} proximity={ref} focused={i === current} /></group>
 */
import { useEffect, useMemo } from 'react'
import type { BodyProps } from '../../content'
import { sphereArgs, useBodyMaterial } from './kit'

const FRAG = /* glsl */ `
uniform float uSeed;
void main(){
  vec3 n=normalize(vObj);
  vec3 p=n*2.2+uSeed*13.7;
  float h=fbm(p)+0.4*fbm(p*3.0);
  // 隕石坑：格狀亂數的圓坑
  vec3 q=n*4.0+uSeed*3.1;vec3 id=floor(q);vec3 f=fract(q)-0.5;
  float c=smoothstep(0.34,0.26,length(f))*step(0.55,hash31(id));
  vec3 grey=mix(vec3(0.2,0.19,0.18),vec3(0.62,0.58,0.52),smoothstep(-0.5,0.6,h));
  vec3 col=mix(grey,grey*0.55,c);
  col=mix(col,uAccent,0.14+0.2*uFocus);
  float diff=clamp(dot(vNormalW,uLight),0.0,1.0);
  float rim=pow(1.0-clamp(dot(vNormalW,vViewW),0.0,1.0),3.0);
  gl_FragColor=vec4(col*(0.06+1.15*diff)+uAccent*rim*(0.15+0.6*uFocus),1.0);
}
`

export default function Moon({ seed = 0, ...props }: BodyProps & { seed?: number }) {
  const uniforms = useMemo(() => ({ uSeed: { value: seed } }), [seed])
  const material = useBodyMaterial(FRAG, props, { uniforms })
  useEffect(() => {
    material.uniforms.uSeed.value = seed
  }, [material, seed])
  return (
    <mesh material={material}>
      <sphereGeometry args={sphereArgs(props.tier === 'high' ? 'mid' : props.tier)} />
    </mesh>
  )
}
