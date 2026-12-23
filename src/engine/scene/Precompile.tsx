/**
 * shader 先編譯好才顯示（MW-31）。
 * 沒有快取的瀏覽器（第一次來的訪客）第一次畫到一個新材質時，主執行緒會停下來等編譯，一次 50–450ms。
 * 這裡在東西還在遠處／還沒輪到時就用 compileAsync 交給瀏覽器在背景編譯，好了再把群組打開。
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useThree } from '@react-three/fiber'
import { WebGLRenderTarget, type Group } from 'three'
import type { GlTier } from './shared'

/** 等太久（驅動沒回報完成）就直接顯示 */
const GIVE_UP_MS = 4000

export function Precompile({ tier, children, onReady }: { tier: GlTier; children: ReactNode; onReady?: () => void }) {
  const group = useRef<Group | null>(null)
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const scene = useThree((s) => s.scene)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const g = group.current
    if (!g) return
    let alive = true
    const done = () => {
      if (!alive) return
      alive = false
      setReady(true)
      onReady?.()
    }
    const timer = window.setTimeout(done, GIVE_UP_MS)
    // high 走後製：場景畫進 render target，輸出的色域跟直接畫到畫面不同，程式也不同；編譯時要用一樣的條件
    const target = tier === 'high' ? new WebGLRenderTarget(1, 1) : null
    const before = gl.getRenderTarget()
    if (target) gl.setRenderTarget(target)
    gl.compileAsync(g, camera, scene).then(done, done)
    if (target) gl.setRenderTarget(before)
    return () => {
      alive = false
      window.clearTimeout(timer)
      target?.dispose()
    }
    // 只在掛上時編一次（tier 變了整個場景會重掛）
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return (
    <group ref={group} visible={ready}>
      {children}
    </group>
  )
}
