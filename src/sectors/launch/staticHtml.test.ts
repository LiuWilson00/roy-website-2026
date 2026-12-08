/**
 * MW-9：voyage.html 裡的 Hero 靜態 HTML 必須跟 React 渲染出來的一模一樣，
 * 不然 React 接手那一刻版面會跳（CLS）或字會換掉（LCP 重算）。
 */
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'
import { planHeights, MOBILE_SCROLL_SCALE } from '../../engine/layout'
import { SectorContext } from '../../engine/hooks'
import { I18nProvider } from '../../i18n'
import { getSector } from '../../content/voyage'
import launch from './index'
import { heroBootScript, heroShell, LAUNCH_SECTOR_VH, launchMarkup, LANGUAGE_STORAGE_KEY, type HeroLanguage } from './staticHtml'

function renderLaunch(lang: HeroLanguage): string {
  // I18nProvider 從 localStorage 讀初始語言
  ;(globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => (k === LANGUAGE_STORAGE_KEY ? lang : null),
    setItem: () => {},
  }
  return renderToStaticMarkup(
    createElement(I18nProvider, null, createElement(SectorContext.Provider, { value: 'launch' }, createElement(launch.Dom))),
  )
}

afterEach(() => {
  delete (globalThis as { localStorage?: unknown }).localStorage
})

describe('Hero 靜態 HTML', () => {
  for (const lang of ['en', 'zh'] as const) {
    it(`跟 launch 的 Dom 渲染結果一致（${lang}）`, () => {
      expect(launchMarkup(lang)).toBe(renderLaunch(lang))
    })
  }

  it('首屏外殼的區域高度＝引擎排的 launch 高度（桌機、手機）', () => {
    const i = 0
    expect(getSector('launch').id).toBe('launch')
    expect(planHeights(1)[i]).toBe(LAUNCH_SECTOR_VH)
    expect(planHeights(MOBILE_SCROLL_SCALE)[i]).toBe(LAUNCH_SECTOR_VH)
    expect(heroShell('en')).toContain(`--sector-vh:${LAUNCH_SECTOR_VH};--sector-accent:${getSector('launch').accent}`)
  })

  it('角框與文字區塊在 React 接手前是藏著的；inline script 不會提早關掉 <script>', () => {
    expect(heroShell('zh')).toContain('class="launch__frame js-frame" aria-hidden="true" style="visibility:hidden"')
    expect(heroShell('zh')).toContain('<div class="launch__copy" style="visibility:hidden">')
    expect(heroShell('zh')).toContain('data-hero-static=""')
    const script = heroBootScript()
    expect(script).not.toMatch(/<\/script/i)
    expect(script).toContain('zh-Hant')
  })

  it('inline script 依 localStorage 選語言、寫進 #root', async () => {
    for (const [stored, lang] of [
      ['zh', 'zh'],
      ['en', 'en'],
      [null, 'en'],
    ] as const) {
      const copy = { style: { visibility: 'hidden' } }
      const root = { innerHTML: '', querySelector: () => copy }
      const docEl = { lang: 'en' }
      const win: { __heroReady?: Promise<void> } = {}
      const fn = new Function('localStorage', 'document', 'window', heroBootScript())
      // 沒有 requestAnimationFrame（或背景分頁）：直接顯示
      fn({ getItem: () => stored }, { documentElement: docEl, getElementById: () => root, hidden: true }, win)
      expect(root.innerHTML).toBe(heroShell(lang))
      expect(docEl.lang).toBe(lang === 'zh' ? 'zh-Hant' : 'en')
      expect(copy.style.visibility).toBe('')
      await expect(win.__heroReady).resolves.toBeUndefined()
    }
  })
})
