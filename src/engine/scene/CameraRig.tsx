/** 相機沿路徑飛行（scrub）＋曲速的 FOV＋游標視差與呼吸；順便管背景色、打光、強調色。 */
import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Color, Vector3, type DirectionalLight, type PerspectiveCamera, type PointLight } from 'three'
import { KEY_LIGHT } from '../../assets3d/lib/hull'
import { getSector } from '../../content'
import { bodyAccent, buildCameraKeys, FAR_STAR, sampleCamera, type CameraKey } from '../galaxy'
import { damp } from '../math'
import { voyage } from '../voyage'
import { BASE_FOV, rig, VOID_COLOR, WARP_FOV, type GlTier } from './shared'

const KEY = KEY_LIGHT.clone().multiplyScalar(100)

export function CameraRig({ tier }: { tier: GlTier }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const scene = useThree((s) => s.scene)
  const gl = useThree((s) => s.gl)
  const portrait = useThree((s) => s.size.width / s.size.height < 0.8)
  const keys = useRef<CameraKey[]>([])
  const pointer = useRef({ x: 0, y: 0 })
  const key = useRef<PointLight | null>(null)
  const sun = useRef<DirectionalLight | null>(null)
  const tmp = useMemo(() => ({ look: new Vector3(), target: new Color(), bg: new Color(VOID_COLOR), void: new Color(VOID_COLOR) }), [])
  const fps = useRef({ acc: 0, frames: 0 })

  useEffect(() => {
    const build = () => {
      keys.current = buildCameraKeys(voyage.state.layout, portrait)
    }
    build()
    return voyage.onLayout(build)
  }, [portrait])

  useEffect(() => {
    scene.background = tmp.bg
    gl.info.autoReset = false
    sun.current?.position.set(FAR_STAR[0], FAR_STAR[1] + 40, FAR_STAR[2] + 700)
  }, [scene, gl, tmp])

  useFrame((state, dt) => {
    // 上一幀的繪製統計（給 debug 面板）
    rig.stats.calls = gl.info.render.calls
    rig.stats.triangles = gl.info.render.triangles
    gl.info.reset()
    fps.current.acc += dt
    fps.current.frames++
    if (fps.current.acc >= 0.5) {
      rig.stats.fps = fps.current.frames / fps.current.acc
      fps.current.acc = 0
      fps.current.frames = 0
    }

    const v = voyage.state
    const pose = sampleCamera(keys.current, v.s)
    const t = state.clock.elapsedTime
    const parallax = tier === 'low' ? 0 : 1
    pointer.current.x = damp(pointer.current.x, state.pointer.x * parallax, 0.9, dt)
    pointer.current.y = damp(pointer.current.y, state.pointer.y * parallax, 0.9, dt)
    camera.position.set(
      pose.cam[0] + Math.sin(t * 0.4) * 0.07 + pointer.current.x * 0.35,
      pose.cam[1] + Math.sin(t * 0.53) * 0.05 + pointer.current.y * 0.2,
      pose.cam[2],
    )
    camera.lookAt(tmp.look.set(pose.look[0], pose.look[1], pose.look[2]))
    camera.rotateZ(-pose.roll)
    const fov = BASE_FOV + (WARP_FOV - BASE_FOV) * v.warp
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov
      camera.updateProjectionMatrix()
    }

    // 強調色：星球用自己的，其他用區域的
    const def = getSector(v.sectorId)
    const st = v.station
    tmp.target.set(st?.bodyId && st.sectorId === 'works' ? bodyAccent(st.bodyId, def.accent) : def.accent)
    rig.accent.lerp(tmp.target, 1 - Math.exp(-dt * 2.2))
    tmp.bg.copy(tmp.void).lerp(rig.accent, 0.018)
    if (key.current) {
      key.current.position.copy(camera.position)
      key.current.color.copy(rig.accent)
    }
  })

  return (
    <>
      <ambientLight intensity={tier === 'low' ? 0.55 : 0.22} />
      {/* 航線盡頭那顆恆星：從背後勾一圈暖邊 */}
      <directionalLight ref={sun} intensity={tier === 'low' ? 2.2 : 1.5} color="#fff4e0" />
      {/* 主光：跟星球的 KEY_LIGHT 同方向，人造物才有明確的向光面與背光面 */}
      {tier !== 'low' && <directionalLight position={KEY} intensity={1.75} color="#fff1dc" />}
      {/* 貼著相機的強調色只當補光；太強會把整座站平平地染成一個顏色 */}
      <pointLight ref={key} intensity={tier === 'low' ? 0.9 : 0.22} decay={0} />
    </>
  )
}
