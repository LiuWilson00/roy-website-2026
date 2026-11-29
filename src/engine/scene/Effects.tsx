/** 後製（只有 high tier 載入）：Bloom＋Noise＋Vignette，曲速時加色差與更強的 Bloom。 */
import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Bloom, ChromaticAberration, EffectComposer, Noise, Vignette } from '@react-three/postprocessing'
import { BlendFunction, type BloomEffect } from 'postprocessing'
import { Vector2 } from 'three'
import { voyage } from '../voyage'

export default function Effects() {
  const offset = useMemo(() => new Vector2(0, 0), [])
  const bloom = useRef<BloomEffect | null>(null)
  useFrame(() => {
    const w = voyage.state.warp
    offset.set(w * 0.0045, w * 0.002)
    if (bloom.current) bloom.current.intensity = 0.5 + w * 1.6
  })
  return (
    <EffectComposer multisampling={0}>
      <Bloom ref={bloom} mipmapBlur luminanceThreshold={0.72} luminanceSmoothing={0.2} intensity={0.5} />
      <ChromaticAberration offset={offset} radialModulation={false} modulationOffset={0} />
      {/* 顆粒用 soft-light：不會把太空黑洗成灰 */}
      <Noise blendFunction={BlendFunction.SOFT_LIGHT} opacity={0.18} />
      <Vignette eskil={false} offset={0.22} darkness={0.72} />
    </EffectComposer>
  )
}
