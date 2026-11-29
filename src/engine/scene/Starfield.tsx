/** 星空（GPU 點）、曲速星線、星雲霧團。全部是程式產生的，不吃外部資產。 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  ShaderMaterial,
  type Group,
} from 'three'
import { SECTORS } from '../../content'
import { BODY_ANCHORS, STAR_TUBE } from '../galaxy'
import { seeded } from '../math'
import { voyage } from '../voyage'
import { rig, STAR_COUNT, type GlTier } from './shared'

const STAR_TINTS = ['#ffffff', '#cfe4ff', '#ffe9c9', '#9fd8ff', '#ffd0f0']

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
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2
      const r = STAR_TUBE.rMin + (STAR_TUBE.rMax - STAR_TUBE.rMin) * Math.pow(rand(), 1.6)
      pos[i * 3] = Math.cos(a) * r
      pos[i * 3 + 1] = Math.sin(a) * r * 0.8
      pos[i * 3 + 2] = STAR_TUBE.zNear + (STAR_TUBE.zFar - STAR_TUBE.zNear) * rand()
      c.set(STAR_TINTS[Math.floor(rand() * STAR_TINTS.length)]).multiplyScalar(0.55 + rand() * 0.45)
      col[i * 3] = c.r
      col[i * 3 + 1] = c.g
      col[i * 3 + 2] = c.b
      size[i] = 1 + Math.pow(rand(), 4) * 4
      phase[i] = rand()
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(pos, 3))
    geometry.setAttribute('color', new BufferAttribute(col, 3))
    geometry.setAttribute('aSize', new BufferAttribute(size, 1))
    geometry.setAttribute('aPhase', new BufferAttribute(phase, 1))
    const material = new ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uPx: { value: 1 } },
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aPhase;
        uniform float uTime;
        uniform float uPx;
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          vTwinkle = 0.72 + 0.28 * sin(uTime * 1.4 + aPhase * 6.2831);
          gl_PointSize = aSize * uPx * clamp(70.0 / max(1.0, -mv.z), 0.55, 2.6);
          vColor = color;
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.05, d);
          gl_FragColor = vec4(vColor * vTwinkle, a);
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
  })
  return <points geometry={geometry} material={material} frustumCulled={false} />
}

/** 曲速星線：貼著相機的一圈線段，強度跟 voyage.state.warp */
export function WarpStreaks({ tier }: { tier: GlTier }) {
  const group = useRef<Group | null>(null)
  const camera = useThree((s) => s.camera)
  const { geometry, material } = useMemo(() => {
    const count = tier === 'high' ? 520 : 260
    const rand = seeded(7)
    const pos = new Float32Array(count * 2 * 3)
    const end = new Float32Array(count * 2)
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2
      const r = 1.6 + rand() * 13
      const z = -rand() * 90
      for (let k = 0; k < 2; k++) {
        const o = (i * 2 + k) * 3
        pos[o] = Math.cos(a) * r
        pos[o + 1] = Math.sin(a) * r
        pos[o + 2] = z
        end[i * 2 + k] = k
      }
    }
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(pos, 3))
    geometry.setAttribute('aEnd', new BufferAttribute(end, 1))
    const material = new ShaderMaterial({
      uniforms: { uShift: { value: 0 }, uLen: { value: 0 }, uOpacity: { value: 0 }, uColor: { value: new Color('#ffffff') } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
        attribute float aEnd;
        uniform float uShift;
        uniform float uLen;
        varying float vHead;
        void main() {
          vec3 p = position;
          p.z = -mod(-position.z - uShift, 90.0) - 1.5;
          p.z -= aEnd * uLen * (0.4 + fract(position.x * 7.31));
          vHead = 1.0 - aEnd;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        uniform vec3 uColor;
        varying float vHead;
        void main() {
          gl_FragColor = vec4(mix(uColor, vec3(1.0), vHead * 0.6), uOpacity * (0.15 + 0.85 * vHead));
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
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    const w = voyage.state.warp
    g.visible = w > 0.01
    if (!g.visible) return
    g.position.copy(camera.position)
    g.quaternion.copy(camera.quaternion)
    material.uniforms.uShift.value += dt * (20 + w * 220)
    material.uniforms.uLen.value = w * 26
    material.uniforms.uOpacity.value = Math.min(1, w * 1.4)
    material.uniforms.uColor.value.copy(rig.accent)
  })
  if (tier === 'low') return null // low：轉場只做淡出淡入
  return (
    <group ref={group} visible={false}>
      <lineSegments geometry={geometry} material={material} frustumCulled={false} />
    </group>
  )
}

function glowTexture(): CanvasTexture {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  if (g) {
    const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    grad.addColorStop(0, 'rgba(255,255,255,0.9)')
    grad.addColorStop(0.35, 'rgba(255,255,255,0.28)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, 128, 128)
  }
  return new CanvasTexture(c)
}

/** 每一區一團帶該區光色的霧（additive sprite）。星座區的星雲比較濃 */
export function Nebulae({ tier }: { tier: GlTier }) {
  const texture = useMemo(glowTexture, [])
  const clouds = useMemo(() => {
    const rand = seeded(42)
    const per = tier === 'low' ? 1 : tier === 'mid' ? 2 : 3
    return SECTORS.flatMap((def) => {
      const anchor = BODY_ANCHORS[def.bodies[Math.floor(def.bodies.length / 2)]]
      const dense = def.id === 'constellation'
      const n = dense ? per * 3 : per
      const spread = def.id === 'works' ? 140 : dense ? 22 : 34
      return Array.from({ length: n }, () => ({
        position: [
          anchor.pos[0] + (rand() - 0.5) * spread,
          anchor.pos[1] + (rand() - 0.5) * spread * 0.5,
          anchor.pos[2] - (dense ? 10 : 70) - rand() * (def.id === 'works' ? 220 : 90),
        ] as [number, number, number],
        scale: (dense ? 46 : 70) + rand() * 60,
        color: def.accent,
        opacity: dense ? 0.1 : 0.04,
      }))
    })
  }, [tier])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <>
      {clouds.map((c, i) => (
        <sprite key={i} position={c.position} scale={c.scale}>
          <spriteMaterial map={texture} color={c.color} opacity={c.opacity} transparent depthWrite={false} blending={AdditiveBlending} />
        </sprite>
      ))}
    </>
  )
}
