/**
 * 星空（GPU 點）。全部是程式產生的，不吃外部資產。星雲背景在 Sky.tsx、曲速在 Warp.tsx。
 * 星星兩層、一個 draw call：近的分布在航線四周（飛過去有視差），遠的釘在天球上（跟背景一起轉、沿銀河帶比較密）。
 */
import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Matrix3,
  ShaderMaterial,
  Vector3,
} from 'three'
import { STAR_TUBE } from '../galaxy'
import { seeded } from '../math'
import { skyRotation, STAR_COUNT, type GlTier } from './shared'

// 依色溫：藍白、白、黃白、橘（熱的星少、暗橘的多，跟真的星空一樣）
const STAR_TINTS = ['#9db8ff', '#cfdcff', '#dfe8ff', '#ffffff', '#ffffff', '#fff3e2', '#ffd9ae']
/** 釘在天球上的比例 */
const FAR_SHARE = 0.4
const BAND = new Vector3(0.42, 0.82, 0.38).normalize()

export function Starfield({ tier }: { tier: GlTier }) {
  const dpr = useThree((s) => s.viewport.dpr)
  const { geometry, material } = useMemo(() => {
    const count = STAR_COUNT[tier]
    const rand = seeded(20261129)
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const phase = new Float32Array(count)
    const c = new Color()
    const far = new Float32Array(count)
    const d = new Vector3()
    for (let i = 0; i < count; i++) {
      const isFar = i < count * FAR_SHARE
      if (isFar) {
        d.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1).normalize()
        // 一半的星往銀河帶靠
        if (rand() < 0.55) d.addScaledVector(BAND, -d.dot(BAND) * (0.7 + rand() * 0.28)).normalize()
        pos.set([d.x, d.y, d.z], i * 3)
      } else {
        const a = rand() * Math.PI * 2
        const r = STAR_TUBE.rMin + (STAR_TUBE.rMax - STAR_TUBE.rMin) * Math.pow(rand(), 1.6)
        pos[i * 3] = Math.cos(a) * r
        pos[i * 3 + 1] = Math.sin(a) * r * 0.8
        pos[i * 3 + 2] = STAR_TUBE.zNear + (STAR_TUBE.zFar - STAR_TUBE.zNear) * rand()
      }
      far[i] = isFar ? 1 : 0
      c.set(STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)]).multiplyScalar(isFar ? 0.25 + rand() * 0.45 : 0.5 + rand() * 0.5)
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
      // 大部分很小，極少數亮星（才有十字光芒）
      size[i] = isFar ? 1.1 + Math.pow(rand(), 6) * 2.2 : 1.1 + Math.pow(rand(), 9) * 7
      phase[i] = rand()
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(pos, 3))
    geometry.setAttribute('color', new BufferAttribute(col, 3))
    geometry.setAttribute('aSize', new BufferAttribute(size, 1))
    geometry.setAttribute('aPhase', new BufferAttribute(phase, 1))
    geometry.setAttribute('aFar', new BufferAttribute(far, 1))
    const material = new ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 }, uSky: { value: new Matrix3() } },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        attribute float aFar;
        uniform float uTime;
        uniform float uPx;
        uniform mat3 uSky;
        varying vec3 vColor;
        varying float vSpike;
        void main() {
          vec4 mv = aFar > 0.5 ? vec4(mat3(viewMatrix) * (uSky * position) * 1500.0, 1.0) : modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          // 兩個不成比例的頻率相乘：閃得不規律，不會像呼吸燈
          float tw = sin(uTime * (0.7 + aPhase * 1.6) + aPhase * 40.0) * sin(uTime * 2.3 + aPhase * 91.0);
          float px = aSize * uPx * (aFar > 0.5 ? 1.0 : clamp(70.0 / max(1.0, -mv.z), 0.6, 2.4));
          vSpike = smoothstep(4.0, 7.5, px / uPx);
          // 亮星放大成 3 倍的面片，才有空間畫光芒；太小的點固定 1.4px、改用亮度變暗，移動時才不會閃爍
          float draw = max(px * mix(1.0, 3.2, vSpike), 1.4 * uPx);
          // 航線盡頭的星會擠在消失點變成一團：越遠越淡，飛近才亮起來
          float reach = aFar > 0.5 ? 1.0 : smoothstep(620.0, 160.0, -mv.z);
          vColor = color * reach * (0.82 + 0.3 * tw) * min(1.0, px / (1.4 * uPx));
          gl_PointSize = draw;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vSpike;
        void main() {
          vec2 p = (gl_PointCoord - 0.5) * 2.0;
          float r = length(p);
          float dotShape = smoothstep(1.0, 0.1, r);
          // 亮星：小而亮的核、柔的光暈、細的十字光芒
          float edge = smoothstep(1.0, 0.35, r);
          float core = smoothstep(0.3, 0.06, r);
          float halo = 0.1 / (0.1 + r * r * 9.0);
          vec2 q = abs(p);
          float spike = exp(-q.y * 34.0) * exp(-q.x * 4.2) + exp(-q.x * 34.0) * exp(-q.y * 4.2);
          float bright = core + (halo * 0.35 + spike * 0.55) * edge;
          float a = mix(dotShape, bright, vSpike);
          gl_FragColor = vec4(mix(vColor, vec3(1.0), core * vSpike * 0.7), min(a, 1.0));
        }`,
    })
    return { geometry, material }
  }, [tier])

  useEffect(
    () => () => {
      geometry.dispose()
      material.dispose()
    },
    [geometry, material],
  )
  useFrame((state) => {
    material.uniforms.uTime.value = state.clock.elapsedTime
    material.uniforms.uPx.value = dpr
    material.uniforms.uSky.value.copy(skyRotation())
  })
  return <points geometry={geometry} material={material} frustumCulled={false} />
}

