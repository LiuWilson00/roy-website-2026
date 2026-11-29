/**
 * Debug 面板（網址加 `?debug=1`）：每一區的進度、航程位置、目前的站、tier、fps、draw calls、IRIS 狀態。
 * 可以直接切 tier（等同 `?tier=`）與跳站。lazy 載入，平常不進 bundle。
 */
import { useEffect, useRef, useState } from 'react'
import { SECTORS } from '../content'
import { guide } from './guide'
import { renderStats } from './stats'
import { tierStore, useTier, type Tier } from './tier'
import { voyage } from './voyage'

const TIERS: Tier[] = ['high', 'mid', 'low', 'static']

export default function DebugPanel() {
  const tier = useTier()
  const [open, setOpen] = useState(true)
  const bars = useRef<(HTMLSpanElement | null)[]>([])
  const nums = useRef<(HTMLSpanElement | null)[]>([])
  const info = useRef<HTMLPreElement | null>(null)

  useEffect(() => {
    // 給手動測試與自動化用：console 裡可以 __voyage.goTo('works')
    Object.assign(window, { __voyage: voyage, __guide: guide, __tier: tierStore })
    const id = window.setInterval(() => {
      const v = voyage.state
      v.sectorProgress.forEach((p, i) => {
        const bar = bars.current[i]
        const num = nums.current[i]
        if (bar) bar.style.transform = `scaleX(${p.toFixed(3)})`
        if (num) num.textContent = p.toFixed(2)
        bar?.parentElement?.parentElement?.classList.toggle('is-current', i === v.sectorIndex)
      })
      if (info.current) {
        const env = tierStore.env
        info.current.textContent = [
          `voyage   ${(v.progress * 100).toFixed(1)}%   s ${v.s.toFixed(1)} / ${v.layout.maxVh.toFixed(0)} vh`,
          `velocity ${v.velocity.toFixed(0)} vh/s   warp ${v.warp.toFixed(2)}`,
          `sector   ${v.sectorId}   station ${v.station?.key ?? '—'}`,
          `guide    ${guide.state.mode}${guide.state.line ? '  (speaking)' : ''}`,
          `tier     ${tierStore.get()}${tierStore.locked ? ' (locked)' : ''}   ${v.flat ? 'flat' : 'lenis'}${v.locked ? ' LOCKED' : ''}`,
          `fps ${renderStats.fps.toFixed(0)}   calls ${renderStats.calls}   tris ${(renderStats.triangles / 1000).toFixed(1)}k`,
          `gpu      ${(env.renderer ?? '').slice(0, 44) || '—'}`,
          `mem ${env.deviceMemory ?? '?'}GB  cores ${env.cores ?? '?'}  touch ${env.touch ? 'y' : 'n'}  dpr ${window.devicePixelRatio}`,
        ].join('\n')
      }
    }, 100)
    return () => window.clearInterval(id)
  }, [])

  return (
    <aside className={`debug font-hud${open ? '' : ' is-closed'}`} aria-label="Debug">
      <button type="button" className="debug__toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        DEBUG {open ? '−' : '+'}
      </button>
      <div className="debug__body" hidden={!open}>
        <pre ref={info} className="debug__info" />
        <ol className="debug__sectors">
          {SECTORS.map((def, i) => (
            <li key={def.id}>
              <button type="button" onClick={() => voyage.goTo(def.id)}>
                {def.code} {def.id}
              </button>
              <span className="debug__track">
                <span
                  className="debug__bar"
                  style={{ background: def.accent }}
                  ref={(el) => {
                    bars.current[i] = el
                  }}
                />
              </span>
              <span
                className="debug__num"
                ref={(el) => {
                  nums.current[i] = el
                }}
              />
            </li>
          ))}
        </ol>
        <div className="debug__tiers">
          {TIERS.map((x) => (
            <button key={x} type="button" aria-pressed={tier === x} onClick={() => tierStore.force(x)}>
              {x}
            </button>
          ))}
          <button type="button" onClick={() => voyage.prev()}>
            ◀ prev
          </button>
          <button type="button" onClick={() => voyage.next()}>
            next ▶
          </button>
        </div>
      </div>
    </aside>
  )
}
