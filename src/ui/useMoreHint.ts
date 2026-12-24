/**
 * 在面板裡捲的內容，下面還有就標 `data-more`：底部淡出，看得出來還沒完（engine.css；MW-31）。
 * 用 offset 量（不含 transform），進場動畫位移中的內容才不會誤判。
 */
import { useEffect, type RefObject } from 'react'

export function useMoreHint(ref: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => {
      let bottom = 0
      for (const c of el.children) {
        if (!(c instanceof HTMLElement)) continue
        const top = c.offsetParent === el ? 0 : el.offsetTop
        bottom = Math.max(bottom, c.offsetTop - top + c.offsetHeight)
      }
      el.toggleAttribute('data-more', bottom - el.clientHeight - el.scrollTop > 6)
    }
    const ro = new ResizeObserver(read)
    ro.observe(el)
    for (const c of el.children) ro.observe(c)
    el.addEventListener('scroll', read, { passive: true })
    return () => {
      ro.disconnect()
      el.removeEventListener('scroll', read)
    }
  }, [ref])
}
