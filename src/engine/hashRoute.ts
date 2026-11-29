/**
 * 深連結（DESIGN.md §4.7）：`#origin`、`#works`、`#works/<slug>`（直接開 case study）。
 * - 換區時引擎用 replaceState 更新 hash（voyage.ts），不產生歷史紀錄
 * - case study 開啟用 pushState，所以瀏覽器上一頁可以關；開著的時候換案例用 replaceState
 */
import { useSyncExternalStore } from 'react'
import type { SectorId } from '../content/schema'
import { SECTOR_IDS } from '../content'
import { voyage } from './voyage'

export interface HashTarget {
  sector: SectorId | null
  /** `#works/<slug>` 的 slug */
  slug: string | null
}

export function parseHash(hash: string): HashTarget {
  const [head, ...rest] = decodeURIComponent(hash.replace(/^#\/?/, '')).split('/')
  const sector = (SECTOR_IDS as readonly string[]).includes(head) ? (head as SectorId) : null
  const slug = sector === 'works' && rest[0] ? rest[0] : null
  return { sector, slug }
}

/**
 * 這次 hash 變化是不是「關掉 case study」（`#works/<slug>` → 沒有 slug 的網址）。
 * 關案例（Esc、關閉鈕、上一頁）要留在原本那顆星球，不可以當成深連結跳到那一區的開頭。
 */
export function isCaseClose(oldUrl: string, newUrl: string): boolean {
  const hashOf = (url: string) => (url.includes('#') ? url.slice(url.indexOf('#')) : '')
  return parseHash(hashOf(oldUrl)).slug !== null && parseHash(hashOf(newUrl)).slug === null
}

let caseSlug: string | null = null
let pushed = false
/** 開案例那一刻的捲動位置：關掉（上一頁）時瀏覽器可能自己捲去 `#works` 的錨點，要捲回來 */
let openedAtY: number | null = null
const listeners = new Set<() => void>()
const setCase = (slug: string | null) => {
  if (slug === caseSlug) return
  caseSlug = slug
  listeners.forEach((l) => l())
}

export const hashRoute = {
  get caseSlug() {
    return caseSlug
  },
  subscribe(cb: () => void) {
    listeners.add(cb)
    return () => {
      listeners.delete(cb)
    }
  },
  /** 開 case study：`#works/<slug>` */
  openCase(slug: string) {
    if (caseSlug === slug) return
    const { pathname, search } = window.location
    const url = `${pathname}${search}#works/${slug}`
    if (caseSlug) {
      // 已經開著一個案例（上一個／下一個）：換掉目前這筆，不疊歷史——關閉或上一頁一次就回到航程
      history.replaceState(history.state, '', url)
    } else {
      // 關案例是 history.back()：Chromium 回到 `#works` 這筆時會把畫面捲到 <section id="works"> 的開頭（MW-16）。
      // 這筆紀錄改成不讓瀏覽器還原捲動，並記住位置當保險
      try {
        history.scrollRestoration = 'manual'
      } catch {
        /* 舊瀏覽器 */
      }
      openedAtY = window.scrollY
      history.pushState({ case: slug }, '', url)
      pushed = true
    }
    setCase(slug)
  },
  closeCase() {
    if (!caseSlug) return
    if (pushed) {
      pushed = false
      history.back() // popstate 會把 caseSlug 清掉
      return
    }
    const { pathname, search } = window.location
    history.replaceState(null, '', `${pathname}${search}#works`)
    setCase(null)
  },
}

/** 讀初始 hash、接上 popstate／hashchange 與站內 `<a href="#…">`。由 <Voyage> 呼叫一次 */
export function mountHashRoute(): () => void {
  const apply = (immediate: boolean) => {
    const { sector, slug } = parseHash(window.location.hash)
    if (slug) {
      if (!voyage.goTo(slug, { immediate })) voyage.goTo('works', { immediate })
    } else if (sector) voyage.goTo(sector, { immediate })
    setCase(slug)
  }
  apply(true)
  voyage.enableHashSync()

  const onPop = () => {
    pushed = false
    setCase(parseHash(window.location.hash).slug)
  }
  const onHashChange = (e: HashChangeEvent) => {
    if (isCaseClose(e.oldURL, e.newURL)) {
      setCase(null)
      if (openedAtY !== null && Math.abs(window.scrollY - openedAtY) > 1) window.scrollTo(0, openedAtY)
      openedAtY = null
      return
    }
    apply(false)
  }
  const onClick = (e: MouseEvent) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const a = (e.target as Element | null)?.closest?.('a[href^="#"]')
    if (!a) return
    const { sector, slug } = parseHash(a.getAttribute('href') ?? '')
    if (!sector) return
    e.preventDefault()
    if (slug) hashRoute.openCase(slug)
    else voyage.goTo(sector)
  }
  window.addEventListener('popstate', onPop)
  window.addEventListener('hashchange', onHashChange)
  document.addEventListener('click', onClick)
  return () => {
    window.removeEventListener('popstate', onPop)
    window.removeEventListener('hashchange', onHashChange)
    document.removeEventListener('click', onClick)
  }
}

/** 深連結狀態與 case study 的開關 */
export function useHashRoute() {
  const slug = useSyncExternalStore(hashRoute.subscribe, () => hashRoute.caseSlug, () => null)
  return { caseSlug: slug, openCase: hashRoute.openCase, closeCase: hashRoute.closeCase }
}
