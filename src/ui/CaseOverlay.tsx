/**
 * CaseOverlay：case study 覆蓋層的殼（DESIGN.md §4.5）。內容由作品區（MW-6）用 children 提供。
 * 開關跟著深連結 `#works/<slug>`：開＝hashRoute.openCase(slug)；關＝Esc、關閉鈕、瀏覽器上一頁。
 * 殼負責：鎖主捲動、自己可捲動、焦點移入與還原、從星球的位置展開。
 */
import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { anchorStore, gsap, isReduced, motion, scrollLock, useHashRoute, voyage } from '../engine'
import { useLanguage } from '../i18n'

export interface CaseOverlayProps {
  /** 依 slug 畫內容 */
  children: (slug: string) => ReactNode
  /** 對話框的名稱（螢幕閱讀器） */
  label?: (slug: string) => string
}

export function CaseOverlay({ children, label }: CaseOverlayProps) {
  const { caseSlug, closeCase } = useHashRoute()
  const { t } = useLanguage()
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!caseSlug) return
    const el = ref.current
    const before = document.activeElement as HTMLElement | null
    scrollLock(true)
    el?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeCase()
      }
    }
    window.addEventListener('keydown', onKey)
    let tween: gsap.core.Tween | null = null
    if (el && !isReduced()) {
      const body = voyage.bodyOfSlug(caseSlug)
      const a = body ? anchorStore.get(body) : null
      const origin = a?.visible ? `${a.x}px ${a.y}px` : '50% 50%'
      tween = gsap.fromTo(
        el,
        { autoAlpha: 0, scale: 0.94, transformOrigin: origin },
        { autoAlpha: 1, scale: 1, duration: motion.dur.base, ease: motion.ease.enter, clearProps: 'transform' },
      )
    }
    return () => {
      tween?.kill()
      window.removeEventListener('keydown', onKey)
      scrollLock(false)
      before?.focus?.({ preventScroll: true })
    }
  }, [caseSlug, closeCase])

  if (!caseSlug) return null
  return createPortal(
    <div
      ref={ref}
      className="case-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={label?.(caseSlug) ?? caseSlug}
      tabIndex={-1}
      data-lenis-prevent
    >
      <button type="button" className="case-overlay__close hud-btn" onClick={closeCase}>
        <span aria-hidden="true">✕</span> {t.close} <kbd>Esc</kbd>
      </button>
      <div className="case-overlay__body">{children(caseSlug)}</div>
    </div>,
    document.body,
  )
}
