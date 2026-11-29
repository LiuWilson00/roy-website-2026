/**
 * 06 signal 的 3D 佈景（lazy chunk）：
 * - 一道綠色訊號光束從太空站往來船的方向掃：還在遠處時左右掃，越靠近越收斂、變淡；
 *   還沒進這一區（在小行星帶看過去）時只是遠方一道淡淡的光，離鏡頭太近的那一段淡掉（MW-24；這一區 14–46 單位、在小行星帶 30–70）
 * - Email 複製成功（store 的 pulseCount 變了）：天線位置發出幾圈往外擴的脈衝環
 * 太空站本體由引擎掛（assets3d/bodies/signal-station，自己每 2.4 秒也會閃一下）。
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, Color, DoubleSide, ShaderMaterial, Vector2, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import { getSector, SECTOR_IDS } from '../../content'
import { BODY_ANCHORS, motion, useTier, voyage } from '../../engine'
import { pulseCount } from './store'

const def = getSector('signal')
const station = BODY_ANCHORS['signal-station']
const INDEX = SECTOR_IDS.indexOf('signal')
const BEAM_LENGTH = 150
const RINGS = 3

const BEAM_VERT = /* glsl */ `
varying vec2 vUv;
varying float vDepth;
void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.0);vDepth=-mv.z;gl_Position=projectionMatrix*mv;}
`
// 沿長度方向漸淡，中間有幾段往外流動的亮帶
const BEAM_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
uniform float uTime;
uniform vec2 uNear;
varying vec2 vUv;
varying float vDepth;
void main(){
  float along=vUv.y;
  float band=0.55+0.45*sin(along*42.0-uTime*5.0);
  // 靠近鏡頭的那一段淡掉（MW-24）：光束遠端半徑 1.1，掃過相機旁邊時會變成一大片綠色楔形、透進面板
  float a=(1.0-along)*(0.25+0.75*band)*uOpacity*smoothstep(uNear.x,uNear.y,vDepth);
  gl_FragColor=vec4(uColor,a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`

export default function SignalScene() {
  const tier = useTier()
  const camera = useThree((s) => s.camera)
  const beam = useRef<Group | null>(null)
  const rings = useRef<(Mesh | null)[]>([])
  const mem = useMemo(() => ({ fired: -10, t: 0 }), [])

  const material = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: { uColor: { value: new Color(def.accent) }, uOpacity: { value: 0 }, uTime: { value: 0 }, uNear: { value: new Vector2(14, 46) } },
        vertexShader: BEAM_VERT,
        fragmentShader: BEAM_FRAG,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
      }),
    [],
  )
  useEffect(() => () => material.dispose(), [material])

  // 複製成功 → 發脈衝
  useEffect(
    () =>
      pulseCount.subscribe(() => {
        mem.fired = mem.t
      }),
    [mem],
  )

  useFrame((_, dt) => {
    mem.t += dt
    const p = voyage.state.sectorProgress[INDEX] ?? 0
    // 訊號站的區域進度：0＝剛離開小行星帶，1＝靠港
    const far = 1 - Math.min(1, p * 1.15)
    material.uniforms.uTime.value = mem.t
    // 還在小行星帶（這一區還沒開始）：亮度減半、掃的幅度收小、離鏡頭 70 單位內就開始淡（30 內全淡），不跟小行星帶的面板搶
    const here = voyage.state.sectorId === 'signal' ? 1 : 0.5
    material.uniforms.uNear.value.set(here === 1 ? 14 : 30, here === 1 ? 46 : 70)
    material.uniforms.uOpacity.value = (tier === 'low' ? 0.25 : 0.12 + 0.3 * far) * here
    if (beam.current) {
      beam.current.rotation.y = Math.sin(mem.t * 0.45) * (0.05 + 0.3 * far) * here
      beam.current.rotation.x = Math.sin(mem.t * 0.31) * 0.04 * far
    }
    const since = mem.t - mem.fired
    for (let i = 0; i < RINGS; i++) {
      const m = rings.current[i]
      if (!m) continue
      const k = (since - i * 0.22) / motion.dur.slow
      m.visible = k > 0 && k < 1
      if (!m.visible) continue
      m.quaternion.copy(camera.quaternion)
      const e = 1 - Math.pow(1 - k, 3)
      m.scale.setScalar(station.radius * (0.5 + e * 2.1))
      ;(m.material as MeshBasicMaterial).opacity = (1 - k) * 0.7
    }
  })

  if (tier === 'static') return null
  return (
    <group position={station.pos}>
      {/* 光束：從站往 +Z（來船的方向），根部細、遠端寬 */}
      <group ref={beam}>
        <mesh position={[0, station.radius * 0.35, BEAM_LENGTH / 2]} rotation-x={Math.PI / 2} material={material}>
          <cylinderGeometry args={[1.1, 0.03, BEAM_LENGTH, 24, 1, true]} />
        </mesh>
      </group>
      {Array.from({ length: RINGS }, (_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            rings.current[i] = el
          }}
          position={[0, station.radius * 0.35, 0]}
          visible={false}
        >
          <ringGeometry args={[0.985, 1, 96]} />
          <meshBasicMaterial color={def.accent} transparent opacity={0} blending={AdditiveBlending} depthWrite={false} side={DoubleSide} />
        </mesh>
      ))}
    </group>
  )
}
