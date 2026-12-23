/**
 * 生態資產的檢視（dev only，掛在 posters.html 底下；MW-20）：
 *   ?life=Whale&clip=swim            單看一個居民並播 clip（clip 可以寫 swim 或 Whale.swim）
 *   ?life=Hauler_LOD1                看 LOD
 *   ?life=Jelly&inst=1               用 lifeGeometry()＋InstancedMesh 畫一排（確認 instancing 那條路）
 *   ?life=wisp｜link-courier｜seat-lantern｜plankton   沒有模型的四種（程式畫的示意，只用來截收集冊圖）
 *   &accent=%23FFB547                發光件換成強調色（不給＝模型自己的預設發光色）
 *   &t=1.2                           停在 clip 的第幾秒（截圖用；不給就一直播）
 *   &sing=0.4                        星鯨唱歌的斑點進度 0…1（MW-26：lifeMaterial 的 sing，跟 clip=sing&t=1.6 一起用）
 *   &dir=-0.8,0.35,-1                相機方向（看向模型中心）
 *   ?body=iris&parts=thruster:ramjet,antenna:halo,wing:delta,charm:crown   把零件掛到 IRIS 上
 */
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { AdditiveBlending, AnimationMixer, Box3, Color, InstancedMesh, Matrix4, Sphere, Vector3, type Group, type Mesh, type Object3D } from 'three'
import type { PartSlot } from '../../life/types'
import { LIFE_MANIFEST, lifeGeometry, lifeMaterial, mountPart, useLifeModel, useLifePack, type LifeNode } from '../life'

const params = new URLSearchParams(location.search)
const FOV = 26
const dirParam = params.get('dir')?.split(',').map(Number)
const accent = params.get('accent') ?? undefined
const tParam = params.get('t')
const singParam = params.get('sing')

function useFit(target: React.RefObject<Object3D | null>, dir: [number, number, number], pad = 0.86) {
  const camera = useThree((s) => s.camera)
  useLayoutEffect(() => {
    if (!target.current) return
    target.current.updateWorldMatrix(true, true)
    const sphere = new Box3().setFromObject(target.current).getBoundingSphere(new Sphere())
    const d = (sphere.radius * pad) / Math.sin((FOV * Math.PI) / 360)
    camera.position.copy(new Vector3(...((dirParam as [number, number, number] | undefined) ?? dir)).normalize().multiplyScalar(d).add(sphere.center))
    camera.lookAt(sphere.center)
    camera.near = d / 50
    camera.far = d * 4
    camera.updateProjectionMatrix()
  })
}

function Model({ node, clip }: { node: string; clip: string | null }) {
  const group = useRef<Group | null>(null)
  const model = useLifeModel(node as LifeNode, { accent, sing: singParam != null })
  const base = node.replace(/_LOD1$/, '')
  const mixer = useMemo(() => new AnimationMixer(model.root), [model])
  useEffect(() => {
    const wanted = clip ? (clip.includes('.') ? clip : `${base}.${clip}`) : null
    const found = model.clips.find((c) => c.name === wanted)
    if (found) mixer.clipAction(found).reset().play()
    if (found && tParam) mixer.setTime(Number(tParam))
    if (singParam != null) {
      model.material.userData.life.sing.value = Number(singParam)
      model.material.userData.life.singGain.value = 5
    }
    let glow = 0
    let total = 0
    model.root.traverse((o) => {
      const col = (o as Mesh).geometry?.attributes.color
      if (!col) return
      for (let i = 0; i < col.count; i++) {
        total++
        if (col.getW(i) < 0.25) glow++
      }
    })
    ;(window as unknown as { __life: unknown }).__life = { node, clips: model.clips.map((c) => c.name), playing: found?.name ?? null, verts: total, glowVerts: glow }
    return () => void mixer.stopAllAction()
  }, [model, mixer, clip, base, node])
  useFrame((_, dt) => {
    if (!tParam) mixer.update(dt)
  })
  useFit(group, node.startsWith('Jelly') ? [-0.5, 0.15, 1] : [-0.8, 0.38, -1])
  return (
    <group ref={group}>
      <primitive object={model.root} />
    </group>
  )
}

/** instancing 那條路：lifeGeometry() 烤成一個幾何，一個 InstancedMesh 畫五隻 */
function Instanced({ node }: { node: string }) {
  const base = node.replace(/_LOD1$/, '') as LifeNode
  const { scene } = useLifePack(LIFE_MANIFEST.nodes[base].pack)
  const mesh = useMemo(() => {
    const geometry = lifeGeometry(scene, node)
    const r = geometry.boundingSphere!.radius
    const im = new InstancedMesh(geometry, lifeMaterial({ accent, glass: 0.5, hull: node }), 5)
    const tints = ['#FFFFFF', '#FFD9C0', '#C0E4FF', '#D8FFC0', '#F0C0FF']
    for (let i = 0; i < 5; i++) {
      im.setMatrixAt(i, new Matrix4().makeRotationY(i * 0.5).setPosition((i - 2) * r * 1.7, Math.sin(i * 1.7) * r * 0.4, 0))
      im.setColorAt(i, new Color(tints[i]))
    }
    ;(window as unknown as { __life: unknown }).__life = { node, instanced: true, tris: geometry.index!.count / 3, drawCalls: 1 }
    return im
  }, [scene, node])
  const group = useRef<Group | null>(null)
  useFit(group, [-0.3, 0.3, -1], 0.8)
  return (
    <group ref={group}>
      <primitive object={mesh} />
    </group>
  )
}

/** 沒有模型的四種（wisp／link-courier／seat-lantern／plankton）：收集冊圖用的示意畫法。真正的畫法是 MW-21 的 points。 */
function Sketch({ kind }: { kind: string }) {
  const group = useRef<Group | null>(null)
  const color = accent ?? (kind === 'wisp' ? '#C9B8FF' : kind === 'link-courier' ? '#FF4FD8' : kind === 'seat-lantern' ? '#FFE45C' : '#3DE8FF')
  const dots = useMemo(() => {
    let s = kind.length * 7919
    const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
    const out: { p: [number, number, number]; r: number; c: string }[] = []
    if (kind === 'wisp') {
      out.push({ p: [0, 0, 0], r: 0.32, c: color })
      for (let i = 0; i < 5; i++) out.push({ p: [(rand() - 0.5) * 1.6, (rand() - 0.3) * 1.3, (rand() - 0.5) * 0.4], r: 0.07 + rand() * 0.09, c: color })
    } else if (kind === 'link-courier') {
      for (let i = 0; i < 6; i++) out.push({ p: [-0.9 + i * 0.3, -0.5 + i * 0.17 + (i % 2) * 0.12, 0], r: 0.035 + i * 0.012, c: color })
      out.push({ p: [0.95, 0.52, 0], r: 0.26, c: color })
    } else if (kind === 'seat-lantern') {
      // 一段弧上的一排燈，亮暗交錯
      for (let i = 0; i < 7; i++) {
        const a = -0.9 + i * 0.3
        out.push({ p: [Math.sin(a) * 1.0, -0.35 + Math.cos(a) * 0.35 - 0.2, 0], r: i % 3 === 1 ? 0.07 : 0.15, c: i % 3 === 1 ? '#5A5F6E' : color })
      }
    } else {
      for (let i = 0; i < 70; i++) {
        const a = rand() * 6.283
        const r = Math.sqrt(rand()) * 0.95
        out.push({ p: [Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.75, (rand() - 0.5) * 0.6], r: 0.02 + rand() * rand() * 0.07, c: rand() < 0.3 ? '#FFFFFF' : color })
      }
    }
    return out
  }, [kind, color])
  useFit(group, [0, 0, 1], 0.8)
  return (
    <group ref={group}>
      {dots.map((d, i) => (
        <group key={i} position={d.p}>
          <mesh rotation={kind === 'link-courier' && i === dots.length - 1 ? [0.5, 0.6, 0] : [0, 0, 0]}>
            {kind === 'link-courier' && i === dots.length - 1 ? <octahedronGeometry args={[d.r, 0]} /> : <sphereGeometry args={[d.r * 0.55, 16, 12]} />}
            <meshBasicMaterial color={kind === 'link-courier' && i === dots.length - 1 ? d.c : '#FFFFFF'} wireframe={kind === 'link-courier' && i === dots.length - 1} />
          </mesh>
          <mesh>
            <sphereGeometry args={[d.r, 16, 12]} />
            <meshBasicMaterial color={d.c} transparent opacity={0.55} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
          <mesh>
            <sphereGeometry args={[d.r * 1.7, 16, 12]} />
            <meshBasicMaterial color={d.c} transparent opacity={0.16} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

export function LifeSubject({ name }: { name: string }) {
  if (name === 'wisp' || name === 'link-courier' || name === 'seat-lantern' || name === 'plankton') return <Sketch kind={name} />
  if (params.get('inst')) return <Instanced node={name} />
  return <Model node={name} clip={params.get('clip')} />
}

/** ?body=iris&parts=slot:id,…：把零件掛到 IRIS 上（mountPart 的實際使用） */
export function IrisParts({ iris, spec }: { iris: Object3D; spec: string }) {
  const { scene } = useLifePack('iris-parts')
  useEffect(() => {
    const mounted: Object3D[] = []
    const slots: PartSlot[] = []
    for (const item of spec.split(',')) {
      const [slot, id] = item.split(':') as [PartSlot, string]
      slots.push(slot)
      mounted.push(...mountPart(iris, scene, slot, `Part_${slot}_${id}`, slot === 'thruster' || slot === 'wing'))
    }
    ;(window as unknown as { __parts: unknown }).__parts = mounted.map((o) => ({ name: o.name, parent: o.parent?.name, meshes: o.children.length || 1 }))
    return () => {
      for (const o of mounted) o.removeFromParent()
      for (const slot of slots) mountPart(iris, scene, slot, null, false)
    }
  }, [iris, scene, spec])
  return null
}
