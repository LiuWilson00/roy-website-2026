/**
 * MW-9：Hero 的靜態 HTML（build 時由 vite.config.ts 的 heroStaticHtml plugin 寫進 voyage.html）。
 *
 * 手機上 LCP（Hero 副標）原本要等 JS 跑完才畫；先把首屏的 DOM 直接放在 HTML 裡，
 * React 掛上時用一模一樣的結構換掉，launch 的進場只描 HUD 框線、不重播文字（index.tsx 的 handoff）。
 *
 * 規則：這裡輸出的結構必須跟 <Voyage> ＋ launch 的 Dom 渲染出來的一致——
 * staticHtml.test.ts 會用 renderToStaticMarkup 比對，改了 index.tsx 的 JSX 要一起改這裡。
 * 只能 import 純資料（vite.config 會 bundle 這個檔，不能碰 window／React）。
 */
import { getSector } from '../../content/voyage'
import { site } from '../../content/site'
import { strings } from './strings'

export type HeroLanguage = 'en' | 'zh'

/** 跟 i18n/context.tsx 的 LANGUAGE_STORAGE_KEY、LANGUAGES[].htmlLang 一致 */
export const LANGUAGE_STORAGE_KEY = 'preferred-language'
export const HTML_LANG: Record<HeroLanguage, string> = { en: 'en', zh: 'zh-Hant' }

/** 靜態 Hero 的標記：launch/index.tsx 看到它就走 handoff（不重播文字進場） */
export const STATIC_MARK = 'data-hero-static'

const CORNERS = ['tl', 'tr', 'bl', 'br'] as const

/** 跟 React（renderToStaticMarkup）一樣的跳脫 */
const esc = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;')

/**
 * launch 區 Dom 的 HTML（＝ index.tsx 的 JSX）。
 * boot：voyage.html 用的版本——
 *   - HUD 角框先藏著（React 接手後才描出來，免得「先出現、消失、再描」）
 *   - 文字區塊先藏著，等首屏字體載完才顯示（heroBootScript）。不然靜態字用後備字體畫、
 *     React 換上的新節點用網頁字體畫，面積變大，瀏覽器會把 React 那份當成新的 LCP。
 */
export function launchMarkup(lang: HeroLanguage, { boot = false } = {}): string {
  const hidden = boot ? ' style="visibility:hidden"' : ''
  const def = getSector('launch')
  const s = strings[lang]
  const hero = site.hero
  const corners = CORNERS.map(
    (c) =>
      `<svg class="launch__corner launch__corner--${c}" viewBox="0 0 56 56"><path class="hud-line" d="M1,24 V1 H24"></path><path class="hud-line launch__corner-tick" d="M8,8 H16"></path></svg>`,
  ).join('')
  return (
    `<div class="launch">` +
    `<div class="launch__frame js-frame" aria-hidden="true"${hidden}>` +
    corners +
    `<span class="launch__coord launch__coord--tl font-hud">${esc(`// SECTOR ${def.code} · ${def.name.en}`)}</span>` +
    `<span class="launch__coord launch__coord--br font-hud">${esc(s.coord)}</span>` +
    `</div>` +
    `<div class="launch__copy"${hidden}>` +
    `<p class="launch__role js-kicker font-hud">${esc(hero.role[lang])}</p>` +
    `<h1 id="launch-title" class="launch__name js-title font-display">${esc(hero.name)}</h1>` +
    `<p class="launch__headline js-body font-display">${esc(hero.headline[lang])}</p>` +
    `<p class="launch__sub js-body text-dim">${esc(hero.sub[lang])}</p>` +
    `<div class="launch__actions js-card sector-actions">` +
    `<span class="ui-spark"><a href="#origin" class="ui-magnetic ui-magnetic--primary"><span class="ui-magnetic__label">${esc(hero.cta[lang])}</span></a><span class="ui-spark__layer" aria-hidden="true"></span></span>` +
    `<a href="/resume/resume-${lang}.pdf" download="" class="ui-magnetic ui-magnetic--ghost"><span class="ui-magnetic__label">${esc(s.resume)}</span></a>` +
    `<a class="launch__contact font-hud" href="#signal">${esc(s.contact)} <span aria-hidden="true">→</span></a>` +
    `</div>` +
    `</div>` +
    `<a class="launch__hint js-card font-hud" href="#origin" aria-label="${esc(s.hint)}"><span aria-hidden="true">${esc(s.hintShort)}</span><i class="launch__hint-line" aria-hidden="true"></i></a>` +
    `</div>`
  )
}

/** launch 區的捲動長度（vh）：桌機、手機都是一個舞台高（layout.ts 的 planHeights；測試會對） */
export const LAUNCH_SECTOR_VH = 100

/**
 * 首屏：星空底 ＋ <main> 裡的 launch 區（其餘區域等 React）。結構＝VoyageRoot.tsx。
 */
export function heroShell(lang: HeroLanguage): string {
  const def = getSector('launch')
  return (
    `<div class="voyage-backdrop" aria-hidden="true"></div>` +
    `<main id="content" class="voyage-main" tabindex="-1" ${STATIC_MARK}="">` +
    `<section id="launch" data-sector="launch" class="sector" aria-labelledby="launch-title" style="--sector-vh:${LAUNCH_SECTOR_VH};--sector-accent:${def.accent}">` +
    `<div class="sector-stage">${launchMarkup(lang, { boot: true })}</div>` +
    `</section>` +
    `</main>`
  )
}

/** 字體最多等多久（毫秒）：網路很慢時寧可先用後備字體顯示 */
export const FONT_WAIT_MS = 1500

/**
 * 放在 <div id="root"></div> 後面的 inline script：依 localStorage 選中／英，把首屏寫進 #root。
 * 同步執行（在 module script 之前）。第一次繪製之後等首屏字體（最多 FONT_WAIT_MS）→ 顯示文字區塊，
 * 再把 `window.__heroReady`（Promise）resolve：production 的入口 JS 等它、再等一次繪製才執行（vite.config.ts）。
 */
export function heroBootScript(): string {
  const html = { en: heroShell('en'), zh: heroShell('zh') }
  // JSON 進 <script>：把 </ 拆開，免得提早關掉 script
  const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')
  return (
    `(function(){var z=false;try{z=localStorage.getItem(${json(LANGUAGE_STORAGE_KEY)})==='zh'}catch(e){}` +
    `var h=${json(html)};if(z)document.documentElement.lang=${json(HTML_LANG.zh)};` +
    `var r=document.getElementById('root');if(!r)return;r.innerHTML=z?h.zh:h.en;` +
    `var c=r.querySelector('.launch__copy');` +
    `window.__heroReady=new Promise(function(ok){var done=false;function show(){if(done)return;done=true;if(c)c.style.visibility='';ok()}` +
    `if(document.hidden||!window.requestAnimationFrame||!document.fonts||!document.fonts.ready){show();return}` +
    // 第一次繪製之後（排版過了，字體才開始抓）再看 fonts.ready
    `requestAnimationFrame(function(){setTimeout(function(){setTimeout(show,${FONT_WAIT_MS});document.fonts.ready.then(show,show)},0)})})})()`
  )
}
