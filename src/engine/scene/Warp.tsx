/**
 * 曲速（MW-31 重做）：全部貼著相機、只在 warp > 0 時畫。
 * - 星線：有寬度的光帶（不是 1px 的線），頭亮尾淡；進去時慢慢拉長、出來時快速收短
 * - 隧道：一個開口圓筒，內壁是往後流的光絲
 * - 出曲速的瞬間，一道光環從前方迎面擴開、掠過鏡頭
 * 進度來自捲動位置（warpProgressAt），往回捲就倒著播。low 不畫（轉場只做淡出淡入）。
 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, ShaderMaterial, type Group, type Mesh } from 'three'
import { SOFT_RING_GEOMETRY, softRingMaterial } from '../../assets3d/lib/softRing'
import { warpProgressAt } from '../layout'
import { clamp, seeded, smoothstep } from '../math'
import { voyage } from '../voyage'
import { rig, type GlTier } from './shared'

const DEPTH = 90
/** 出曲速的光環：曲速進度走到哪裡開始擴 */
const EXIT_AT = 0.72

function streakGeometry(count: number): BufferGeometry {
  const rand = seeded(7)
  const pos = new Float32Array(count * 4 * 3)
  const corner = new Float32Array(count * 4 * 3)
  const index: number[] = []
  for (let i = 0; i < count; i++) {
    const a = rand() * Math.PI * 2
    const r = 2 + Math.pow(rand(), 0.7) * 15
    const z = -rand() * DEPTH
    const seed = rand()
    for (let k = 0; k < 4; k++) {
      const o = (i * 4 + k) * 3
      pos.set([Math.cos(a) * r, Math.sin(a) * r, z], o)
      corner.set([k % 2 === 0 ? -1 : 1, k < 2 ? 0 : 1, seed], o)
    }
    const b = i * 4
    index.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
  }
  return new BufferGeometry().setAttribute('position', new BufferAttribute(pos, 3)).setAttribute('aCorner', new BufferAttribute(corner, 3)).setIndex(index)
}

const streakMaterial = () =>
  new ShaderMaterial({
    uniforms: { uShift: { value: 0 }, uLen: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new Color('#ffffff') } },
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
    vertexShader: /* glsl */ `
      attribute vec3 aCorner;
      uniform float uShift;
      uniform float uLen;
      varying vec2 vUv;
      varying float vSeed;
      varying float vFar;
      void main() {
        vec3 p = position;
        p.z = -mod(-position.z - uShift, ${DEPTH}.0) - 1.5;
        // 寬度沿著圓周方向：面朝航線中心，遠近自然變細
        vec2 t = normalize(vec2(-position.y, position.x));
        p.xy += t * aCorner.x * (0.012 + 0.03 * aCorner.z * aCorner.z);
        p.z -= aCorner.y * uLen * (0.35 + aCorner.z);
        vUv = vec2(aCorner.x, aCorner.y);
        vSeed = aCorner.z;
        // 遠處淡入、貼臉淡出：不會憑空出現，也不會在鏡頭前閃一大條
        vFar = smoothstep(${DEPTH}.0, ${DEPTH * 0.7}, -p.z) * smoothstep(1.0, 7.0, -p.z);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vSeed;
      varying float vFar;
      void main() {
        float across = 1.0 - abs(vUv.x);
        float along = pow(1.0 - vUv.y, 1.8);
        float a = across * along * vFar * uOpacity * (0.35 + 0.65 * vSeed);
        gl_FragColor = vec4(mix(uColor, vec3(1.0), along * (0.35 + 0.5 * vSeed)), a);
      }`,
  })

const tunnelMaterial = () =>
  new ShaderMaterial({
    uniforms: { uShift: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new Color('#ffffff') } },
    transparent: true,
    depthWrite: false,
    depthTest: false,
    side: BackSide,
    blending: AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vZ;
      void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform float uShift;
      uniform float uOpacity;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vZ;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      // 圓周方向首尾相接（wrap）的 value noise
      float vn(vec2 p, float wrap) {
        vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float x0 = mod(i.x, wrap); float x1 = mod(i.x + 1.0, wrap);
        return mix(mix(hash(vec2(x0, i.y)), hash(vec2(x1, i.y)), f.x), mix(hash(vec2(x0, i.y + 1.0)), hash(vec2(x1, i.y + 1.0)), f.x), f.y);
      }
      void main() {
        float z = vZ;
        // 光絲：圓周方向細、航行方向拉得很長；慢慢扭轉
        float u = vUv.x + z * 0.0009;
        float a = vn(vec2(u * 46.0, z * 0.035 + uShift * 0.03), 46.0);
        float b = vn(vec2(u * 128.0, z * 0.055 + uShift * 0.055), 128.0);
        float fil = pow(a, 3.0) * 0.8 + pow(a * b, 2.2) * 1.5;
        // 遠端收成一點亮光，近端淡掉，不蓋住畫面邊
        float fade = smoothstep(6.0, 40.0, z) * smoothstep(210.0, 120.0, z);
        float alpha = fil * fade * uOpacity;
        gl_FragColor = vec4(mix(uColor, vec3(1.0), clamp(fil - 0.6, 0.0, 0.5)), alpha);
      }`,
  })

export function Warp({ tier }: { tier: GlTier }) {
  const group = useRef<Group | null>(null)
  const exit = useRef<Mesh | null>(null)
  const camera = useThree((s) => s.camera)
  const fx = useMemo(() => {
    const tunnel = new CylinderGeometry(17, 17, 220, 48, 1, true)
    tunnel.rotateX(Math.PI / 2)
    tunnel.translate(0, 0, -100)
    return {
      streaks: streakGeometry(tier === 'high' ? 620 : 300),
      streakMat: streakMaterial(),
      tunnel,
      tunnelMat: tunnelMaterial(),
      ringMat: softRingMaterial('#ffffff', { trail: 0.3, width: 0.01 }),
    }
  }, [tier])
  useEffect(
    () => () => {
      fx.streaks.dispose()
      fx.streakMat.dispose()
      fx.tunnel.dispose()
      fx.tunnelMat.dispose()
      fx.ringMat.dispose()
    },
    [fx],
  )

  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const w = voyage.state.warp
    g.visible = w > 0.004
    if (!g.visible) return
    g.position.copy(camera.position)
    g.quaternion.copy(camera.quaternion)
    const p = warpProgressAt(voyage.state.layout, voyage.state.s)
    // 進：慢慢加速；出：最後 25% 快速收短
    const drive = smoothstep(clamp(p / 0.5)) * (1 - smoothstep(clamp((p - 0.74) / 0.24)))
    const step = Math.min(dt, 0.05) * (14 + drive * 230)
    const s = fx.streakMat.uniforms
    s.uShift.value += step
    s.uLen.value = 0.6 + drive * drive * 34
    s.uOpacity.value = Math.min(1, w * 1.5)
    s.uColor.value.copy(rig.accent)
    const t = fx.tunnelMat.uniforms
    t.uShift.value += step
    t.uOpacity.value = drive * drive * 0.55
    t.uColor.value.copy(rig.accent)

    const ring = exit.current
    if (!ring) return
    const k = clamp((p - EXIT_AT) / (1 - EXIT_AT))
    ring.visible = k > 0 && k < 1
    // 從前方一點迎面擴開（越近越快），掠過畫面邊緣時淡掉
    ring.scale.setScalar(0.4 + k ** 2.4 * 46)
    fx.ringMat.uniforms.uOpacity.value = Math.sin(Math.PI * Math.sqrt(k)) * 0.9
    fx.ringMat.uniforms.uColor.value.copy(rig.accent)
  })
  if (tier === 'low') return null
  return (
    <group ref={group} visible={false}>
      <mesh geometry={fx.tunnel} material={fx.tunnelMat} frustumCulled={false} renderOrder={-1} />
      <mesh geometry={fx.streaks} material={fx.streakMat} frustumCulled={false} />
      <mesh ref={exit} geometry={SOFT_RING_GEOMETRY} material={fx.ringMat} position-z={-24} frustumCulled={false} visible={false} />
    </group>
  )
}
