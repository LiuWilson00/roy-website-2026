/**
 * 正式的 IRIS 模型（MW-4：public/models/guide/iris.glb，Meshopt 壓縮）。
 * clip：idle／cruise／boost／scan／dock（GUIDE.clips）；依 guide 的模式交叉淡入。sleep＝慢速的 idle。
 */
import { useEffect, useMemo, useRef } from 'react'
import { useAnimations, useGLTF } from '@react-three/drei'
import type { Group } from 'three'
import { plateIris } from '../../assets3d/lib/irisHull'
import { GUIDE } from '../../content'
import { guide, type GuideMode } from '../guide'
import { motion } from '../motion'
import type { GlTier } from './shared'

const clipOf = (mode: GuideMode) => (mode === 'sleep' ? 'idle' : mode)

export default function GuideGlb({ onReady, tier }: { onReady: () => void; tier: GlTier }) {
  const group = useRef<Group | null>(null)
  const { scene, animations } = useGLTF(GUIDE.model, false, true)
  // 船殼材質要在第一次畫之前就換好；換 tier 時重套（low 不套）
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useMemo(() => plateIris(scene), [scene, tier])
  const { actions } = useAnimations(animations, group)

  useEffect(() => {
    onReady()
    let current = ''
    const apply = () => {
      const mode = guide.state.mode
      const name = clipOf(mode)
      const next = actions[name]
      if (!next) return
      next.timeScale = mode === 'sleep' ? 0.4 : 1
      if (name === current) return
      const prev = actions[current]
      next.reset().fadeIn(motion.dur.fast).play()
      prev?.fadeOut(motion.dur.fast)
      current = name
    }
    apply()
    return guide.subscribe(apply)
  }, [actions, onReady])

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  )
}
