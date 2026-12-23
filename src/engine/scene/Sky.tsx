/**
 * 深空背景（MW-31）：銀河帶、塵埃暗帶、絲狀星雲。
 * 雜訊很貴，所以只在載入後畫一次到貼圖（切成橫條、一幀畫一條，不卡主執行緒與 GPU），之後每幀只取樣一次。
 * 貼圖存的是「遮罩」不是顏色（R 雲氣、G 銀河光、B 亮絲），顏色每幀用目前的強調色配，所以換區不用重畫。
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BackSide,
  Color,
  HalfFloatType,
  LinearFilter,
  Matrix3,
  Mesh,
  OrthographicCamera,
  PlaneGeometry,
  RepeatWrapping,
  Scene,
  ShaderMaterial,
  WebGLRenderTarget,
} from 'three'
import { NOISE } from '../../assets3d/lib/glsl'
import { voyage } from '../voyage'
import { rig, skyRotation, type GlTier } from './shared'

const SIZE: Record<GlTier, number> = { high: 2048, mid: 1024, low: 768 }
/** 一幀畫一條 */
const STRIPS = 16
/** 首幀之後多久才開始烤：讓開機那段的主執行緒先空出來 */
const BAKE_DELAY = 0.5

const BAKE_FRAG = /* glsl */ `
varying vec2 vUv;
${NOISE}
float ridge(vec3 p){
  float a=0.55;float s=0.0;float w=1.0;
  for(int i=0;i<OCTAVES;i++){float n=1.0-abs(snoise(p));n*=n;s+=a*n*w;w=clamp(n*1.6,0.0,1.0);p=p*2.1+vec3(4.1,9.7,1.3);a*=0.5;}
  return s;
}
void main(){
  // 跟 SphereGeometry 的 uv 對齊：接縫兩邊取到同一個方向
  float phi=vUv.x*6.2831853;float th=(1.0-vUv.y)*3.14159265;
  vec3 d=vec3(-cos(phi)*sin(th),cos(th),sin(phi)*sin(th));
  vec3 p=d*1.35+vec3(2.7,0.4,5.1);
  vec3 q=vec3(fbm(p),fbm(p+vec3(5.2,1.3,8.1)),fbm(p+vec3(1.7,9.2,3.4)));
  float body=fbm(p*1.25+q*1.5);
  // 銀河帶：一個斜的大圓，邊界被雜訊推歪
  float lat=dot(d,normalize(vec3(0.42,0.82,0.38)))+q.x*0.16;
  float band=exp(-lat*lat*9.0);
  float core=exp(-lat*lat*46.0);
  // 塵埃：沿著銀河中線的暗帶，把光切開
  float dust=smoothstep(-0.15,0.85,fbm(p*2.2+q*1.3)+0.35*core);
  float cloud=smoothstep(-0.12,0.95,body)*(0.3+0.9*band);
  cloud*=1.0-0.75*dust*band;
  float galaxy=(0.35*band+0.75*core)*(0.65+0.7*fbm(p*3.4+q))*(1.0-0.88*dust);
  float fil=pow(ridge(p*1.5+q*1.1),2.6)*smoothstep(0.0,0.7,body+0.25*band)*(1.0-0.6*dust);
  gl_FragColor=vec4(max(vec3(cloud,galaxy,fil),0.0),1.0);
}
`
const SKY_VERT = /* glsl */ `
varying vec2 vUv;
uniform mat3 uRot;
void main(){
  vUv=uv;
  // 只跟著相機轉、不跟著移動；深度壓在最遠
  vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*(uRot*position),1.0);
  gl_Position=p.xyww;
}
`
const SKY_FRAG = /* glsl */ `
uniform sampler2D uMap;uniform vec3 uVoid;uniform vec3 uAccent;uniform float uReveal;uniform float uBoost;uniform float uWarp;
varying vec2 vUv;
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec3 m=texture2D(uMap,vUv).rgb*uReveal;
  // 強調色只佔一部分：底子永遠是冷的藍黑，換區時只是光變色，不是整片染色
  float l=dot(uAccent,vec3(0.3,0.5,0.2));
  vec3 tint=mix(vec3(0.1,0.19,0.52),uAccent*(0.42/max(l,0.25)),0.36);
  vec3 cool=vec3(0.2,0.33,0.78);
  vec3 warm=vec3(0.78,0.66,0.86);
  vec3 col=uVoid;
  col+=m.r*m.r*tint*0.085*uBoost;
  col+=m.g*mix(cool,warm,smoothstep(0.2,0.8,m.g))*0.04;
  col+=m.b*mix(tint*2.0,vec3(0.7,0.82,1.0),0.3)*0.06*uBoost;
  col*=1.0-0.6*uWarp;
  // 抖動：很暗的漸層在 8-bit 螢幕上才不會有色階
  col+=(h(gl_FragCoord.xy)-0.5)*0.0009;
  gl_FragColor=vec4(max(col,0.0),1.0);
  #include <colorspace_fragment>
}
`

export function Sky({ tier }: { tier: GlTier }) {
  const mesh = useRef<Mesh | null>(null)
  const baked = useRef({ strip: 0, start: -1, reveal: 0, boost: 1 })
  const { target, bakeScene, bakeCamera, bakeMaterial, material } = useMemo(() => {
    const w = SIZE[tier]
    const target = new WebGLRenderTarget(w, w / 2, {
      type: HalfFloatType,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
      wrapS: RepeatWrapping,
      depthBuffer: false,
    })
    const bakeMaterial = new ShaderMaterial({
      defines: { OCTAVES: tier === 'high' ? 6 : 5 },
      vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
      fragmentShader: BAKE_FRAG,
      depthTest: false,
      depthWrite: false,
    })
    const bakeScene = new Scene()
    const quad = new Mesh(new PlaneGeometry(2, 2), bakeMaterial)
    quad.frustumCulled = false
    bakeScene.add(quad)
    const material = new ShaderMaterial({
      uniforms: {
        uMap: { value: target.texture },
        uRot: { value: new Matrix3() },
        uVoid: { value: new Color('#04050a') },
        uAccent: { value: new Color() },
        uReveal: { value: 0 },
        uBoost: { value: 1 },
        uWarp: { value: 0 },
      },
      vertexShader: SKY_VERT,
      fragmentShader: SKY_FRAG,
      side: BackSide,
      depthWrite: false,
    })
    return { target, bakeScene, bakeCamera: new OrthographicCamera(), bakeMaterial, material }
  }, [tier])

  useEffect(() => {
    baked.current = { strip: 0, start: -1, reveal: 0, boost: 1 }
    return () => {
      target.dispose()
      bakeMaterial.dispose()
      material.dispose()
      ;(bakeScene.children[0] as Mesh).geometry.dispose()
    }
  }, [target, bakeScene, bakeMaterial, material])

  useFrame(({ gl, clock }, dt) => {
    const b = baked.current
    if (b.start < 0) b.start = clock.elapsedTime
    if (b.strip < STRIPS && clock.elapsedTime - b.start > BAKE_DELAY) {
      const h = target.height / STRIPS
      target.scissorTest = true
      target.scissor.set(0, b.strip * h, target.width, h)
      const prev = gl.getRenderTarget()
      const auto = gl.autoClear
      gl.autoClear = false
      gl.setRenderTarget(target)
      gl.render(bakeScene, bakeCamera)
      gl.setRenderTarget(prev)
      gl.autoClear = auto
      b.strip++
    }
    const done = b.strip >= STRIPS
    if (mesh.current) mesh.current.visible = done
    if (!done) return
    b.reveal += (1 - b.reveal) * (1 - Math.exp(-dt * 1.6))
    // 技能星座那一區在星雲裡面：雲氣濃一點
    const want = voyage.state.sectorId === 'constellation' ? 2.1 : 1
    b.boost += (want - b.boost) * (1 - Math.exp(-dt * 1.8))
    const u = material.uniforms
    u.uRot.value.copy(skyRotation())
    u.uAccent.value.copy(rig.accent)
    u.uReveal.value = b.reveal
    u.uBoost.value = b.boost
    u.uWarp.value = voyage.state.warp
  })

  return (
    <mesh ref={mesh} material={material} frustumCulled={false} renderOrder={-100} visible={false}>
      <sphereGeometry args={[1, 48, 32]} />
    </mesh>
  )
}
