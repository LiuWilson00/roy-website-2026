/**
 * 宇宙生態的 DOM 縫（MW-19）：入口 chunk 唯一認得的 life 檔，本身只有幾行。
 * 掛在 App 裡；頁面閒下來之後才去載 `./residents/Dom.tsx`、`./hangar/Dom.tsx`、`./eggs/Dom.tsx`
 * （各自預設匯出一個吃 `LifeDomProps` 的元件）。哪個檔還不存在就不掛——MW-21／22／23 誰先 merge 都不會壞，
 * 也都不用再改 App.tsx。3D 的部分另外從 `src/engine/scene/index.tsx` 掛（MW-21）。
 */
import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { useTier } from '../engine/tier'
import type { LifeDomProps } from './types'

const modules = import.meta.glob<{ default: ComponentType<LifeDomProps> }>('./{residents,hangar,eggs}/Dom.tsx')
const layers = Object.entries(modules).map(([path, load]) => ({ path, Layer: lazy(load) }))

/** 首屏之後才載：等瀏覽器閒下來，最晚 4 秒 */
function useIdle(): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (!layers.length) return
    const done = () => setIdle(true)
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(done, { timeout: 4000 })
      return () => window.cancelIdleCallback(id)
    }
    const id = window.setTimeout(done, 2500)
    return () => window.clearTimeout(id)
  }, [])
  return idle
}

export function LifeRoot() {
  const tier = useTier()
  const idle = useIdle()
  if (!idle) return null
  return (
    <>
      {layers.map(({ path, Layer }) => (
        <Suspense key={path} fallback={null}>
          <Layer tier={tier} />
        </Suspense>
      ))}
    </>
  )
}
