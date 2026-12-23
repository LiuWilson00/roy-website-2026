#!/usr/bin/env node
/**
 * MW-8 行為檢查（production build）：i18n、鍵盤、reduced-motion、圖片 alt、28 個案例都開得起來。
 *   npm run build && node tools/perf/checks.mjs（DIST=別的輸出資料夾 可驗還沒換上的版本；hangar／a11y／eggs 也一樣）
 * 輸出：docs/redesign/report/checks.json；有 fail 就 exit 1。需要先 `cd tools/capture && npm install`。
 */
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/report')
mkdirSync(out, { recursive: true })
const PORT = 5197
const STOPS = ['launch', 'origin', 'trail', 'constellation', 'planet-cadasu-pro', 'planet-cadasu-saas', 'planet-ghost', 'planet-ceg-community', 'planet-shangliu', 'planet-laushu', 'planet-virsody', 'planet-hypelink', 'planet-window-seat', 'belt', 'signal']
const slugs = JSON.parse(readFileSync(join(ROOT, 'src/content/generated/summary.json'), 'utf8')).projects.map((p) => p.slug)

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', ...(process.env.DIST ? ['--outDir', process.env.DIST] : [])], { cwd: ROOT, stdio: 'ignore' })
process.on('exit', () => server.kill('SIGTERM'))
const base = `http://localhost:${PORT}/`
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 300))
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const results = []
const check = (id, title, pass, note = '') => {
  results.push({ id, title, status: pass ? 'pass' : 'fail', note: String(note).slice(0, 600) })
  console.log(pass ? 'PASS' : 'FAIL', id, title, note ? `— ${String(note).slice(0, 200)}` : '')
}

async function open(contextOptions, lang, query = '') {
  const ctx = await browser.newContext(contextOptions)
  const page = await ctx.newPage()
  const errors = []
  const requests = []
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
  page.on('request', (r) => requests.push(r.url()))
  await page.addInitScript((l) => localStorage.setItem('preferred-language', l), lang)
  await page.goto(`${base}voyage.html?debug=1&${query}`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.evaluate(() => document.querySelector('.debug')?.remove())
  await page.waitForTimeout(2500)
  return { ctx, page, errors, requests }
}
const goTo = async (page, stop, wait = 1800) => {
  await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
  await page.waitForTimeout(wait)
}
const desktop = { viewport: { width: 1440, height: 900 } }

// ── i18n：英文版畫面上不該有中文；中文版每一區的大標要是中文；<html lang>／title 跟著換 ──
{
  const { ctx, page, errors } = await open(desktop, 'en', 'tier=mid')
  const cjk = []
  for (const stop of STOPS) {
    await goTo(page, stop)
    const found = await page.evaluate(() => {
      const hits = []
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const el = n.parentElement
        if (!el || !/[一-鿿]/.test(n.textContent)) continue
        const r = el.getBoundingClientRect()
        const st = getComputedStyle(el)
        if (r.width === 0 || st.visibility === 'hidden' || r.bottom < 0 || r.top > innerHeight) continue
        // 語言切換鈕本來就寫「中」；履歷下載有「中文版」
        if (el.closest('[data-lang-switch], .topbar__actions, .signal__resume, [lang^="zh"]')) continue
        hits.push(n.textContent.trim().slice(0, 30))
      }
      return hits
    })
    if (found.length) cjk.push(`${stop}: ${found.slice(0, 3).join(' / ')}`)
  }
  check('I18N-1', '英文版各站畫面上沒有殘留中文', cjk.length === 0, cjk.join(' ; '))
  const en = await page.evaluate(() => ({ lang: document.documentElement.lang, title: document.title }))
  await page.click('.topbar__actions button >> nth=0')
  await page.waitForTimeout(600)
  const zh = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    title: document.title,
    desc: document.querySelector('meta[name="description"]').content,
    stored: localStorage.getItem('preferred-language'),
  }))
  check('I18N-2', '切語言：<html lang>、title、description 跟著換，選擇有記住', en.lang === 'en' && /^zh/.test(zh.lang) && en.title !== zh.title && /[一-鿿]/.test(zh.desc) && zh.stored === 'zh', JSON.stringify({ en, zh }))
  const titles = []
  for (const stop of ['origin', 'trail', 'constellation', 'belt', 'signal']) {
    await goTo(page, stop)
    titles.push(await page.evaluate((id) => document.getElementById(`${id}-title`)?.getAttribute('aria-label') || document.getElementById(`${id}-title`)?.textContent || '', stop))
  }
  check('I18N-3', '中文版五區大標都是中文', titles.every((t) => /[一-鿿]/.test(t)), titles.join(' | '))
  check('ERR-1', '桌機巡迴＋切語言 console 沒有錯', errors.length === 0, errors.join(' ; '))
  await ctx.close()
}

// ── 鍵盤 ──
{
  const { ctx, page, errors } = await open(desktop, 'en', 'tier=mid')
  await page.keyboard.press('Tab')
  const skip = await page.evaluate(() => ({ cls: document.activeElement?.className, text: document.activeElement?.textContent }))
  check('KEY-1', '第一個 Tab 是「跳到內容」', /skip-link/.test(skip.cls ?? ''), JSON.stringify(skip))
  // 一路 Tab：每個有焦點的元素都看得到 focus 外框
  const seen = []
  let noRing = []
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab')
    const f = await page.evaluate(() => {
      const el = document.activeElement
      if (!el || el === document.body) return null
      const st = getComputedStyle(el)
      return { tag: el.tagName, text: (el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 24), ring: st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2 }
    })
    if (!f) continue
    seen.push(f.text)
    if (!f.ring) noRing.push(`${f.tag} ${f.text}`)
  }
  check('KEY-2', 'Tab 走得到頂列、Hero 按鈕、星圖，且都有 focus 外框', seen.length >= 8 && noRing.length === 0, `走到 ${seen.length} 個：${seen.join(' › ')}${noRing.length ? ` ｜沒外框：${noRing.join(', ')}` : ''}`)
  await page.evaluate(() => document.activeElement?.blur())
  await page.keyboard.press('5')
  await page.waitForTimeout(2600)
  const s5 = await page.evaluate(() => window.__voyage.state.station?.sectorId ?? window.__voyage.state.sectorIndex)
  await page.keyboard.press('7')
  await page.waitForTimeout(2600)
  const s7 = await page.evaluate(() => window.__voyage.state.station?.sectorId)
  await page.keyboard.press('Home')
  await page.waitForTimeout(2600)
  const s1 = await page.evaluate(() => window.__voyage.state.station?.sectorId)
  check('KEY-3', '數字鍵 1–7、Home 跳區', (s5 === 'works' || s5 === 4) && s7 === 'signal' && s1 === 'launch', JSON.stringify({ s5, s7, s1 }))
  await goTo(page, 'planet-ghost')
  await page.keyboard.press('Enter')
  await page.waitForSelector('.case-title', { timeout: 15000 })
  const opened = await page.evaluate(() => ({ hash: location.hash, dialog: !!document.querySelector('[role="dialog"]'), focusInside: !!document.activeElement?.closest('[role="dialog"]') }))
  // 下一個案例：換掉歷史，Esc 一次就關
  await page.evaluate(() => document.querySelector('.case-overlay').scrollTo(0, 1e6))
  await page.waitForTimeout(1200)
  await page.click('.case-nav__link--next')
  await page.waitForTimeout(900)
  const nextHash = await page.evaluate(() => location.hash)
  await page.keyboard.press('Escape')
  await page.waitForTimeout(900)
  const closed = await page.evaluate(() => ({ hash: location.hash, dialog: !!document.querySelector('[role="dialog"]') }))
  check('KEY-4', 'Enter 開 case study（焦點進覆蓋層）、換案例後 Esc 一次就關', opened.hash === '#works/ghost' && opened.dialog && opened.focusInside && nextHash !== opened.hash && !closed.dialog && !/works\//.test(closed.hash), JSON.stringify({ opened, nextHash, closed }))
  check('ERR-2', '鍵盤操作 console 沒有錯', errors.length === 0, errors.join(' ; '))
  await ctx.close()
}

// ── reduced-motion：不載 three、七區內容都在、沒有橫向捲動 ──
{
  const { ctx, page, errors, requests } = await open({ ...desktop, reducedMotion: 'reduce' }, 'zh')
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  await page.waitForTimeout(1500)
  const three = requests.filter((u) => /events-|Gltf|Effects|\.glb/.test(u))
  const st = await page.evaluate(() => ({
    tier: document.documentElement.dataset.tier,
    canvas: !!document.querySelector('canvas'),
    h1: document.querySelectorAll('h1').length,
    h2: [...document.querySelectorAll('main h2')].filter((h) => getComputedStyle(h).visibility !== 'hidden').length,
    scrollW: document.documentElement.scrollWidth,
    vw: document.documentElement.clientWidth,
    sections: [...document.querySelectorAll('main > section')].map((s) => `${s.id}:${s.getAttribute('aria-labelledby')}:${!!document.getElementById(s.getAttribute('aria-labelledby'))}`),
  }))
  check('RM-1', 'prefers-reduced-motion → static tier，不載 three／glb、沒有 canvas', st.tier === 'static' && !st.canvas && three.length === 0, JSON.stringify({ tier: st.tier, canvas: st.canvas, three: three.length }))
  check('RM-2', 'static：一個 h1（Hero）＋其餘六區各一個看得到的 h2、七個 section 的 aria-labelledby 都對得上、沒有橫向捲動', st.h1 === 1 && st.h2 === 6 && st.sections.length === 7 && st.sections.every((s) => s.endsWith('true')) && st.scrollW <= st.vw, JSON.stringify(st))
  check('ERR-3', 'static tier console 沒有錯', errors.length === 0, errors.join(' ; '))
  await ctx.close()
}

// ── 28 個案例：都開得起來、圖片都有 alt 與寬高 ──
{
  const { ctx, page, errors } = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }, 'zh', 'tier=low')
  const bad = []
  for (const slug of slugs) {
    await page.evaluate((s) => (location.hash = `#works/${s}`), slug)
    try {
      await page.waitForFunction((s) => location.hash === `#works/${s}` && !!document.querySelector('.case-title'), slug, { timeout: 10000 })
    } catch {
      bad.push(`${slug}: 沒開起來`)
      continue
    }
    await page.waitForTimeout(250)
    const r = await page.evaluate(() => {
      const o = document.querySelector('.case-overlay')
      const imgs = [...o.querySelectorAll('img')]
      return {
        noAlt: imgs.filter((i) => !i.hasAttribute('alt') || (i.alt === '' && !i.closest('[aria-hidden="true"]'))).length,
        noSize: imgs.filter((i) => !i.getAttribute('width') || !i.getAttribute('height')).length,
        overflow: o.scrollWidth > o.clientWidth + 1,
        svgNoLabel: [...o.querySelectorAll('svg[role="img"]')].filter((s) => !s.getAttribute('aria-label') && !s.querySelector('title')).length,
      }
    })
    if (r.noAlt || r.noSize || r.overflow || r.svgNoLabel) bad.push(`${slug}: ${JSON.stringify(r)}`)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(250)
  }
  check('CASE-1', `${slugs.length} 個案例在手機寬度都開得起來；圖片有 alt 與寬高、插圖有標籤、沒有橫向溢出`, bad.length === 0, bad.join(' ; '))
  check('ERR-4', '逐一開案例 console 沒有錯', errors.length === 0, errors.slice(0, 5).join(' ; '))
  await ctx.close()
}

// ── 靜態檔 ──
{
  const html = readFileSync(join(ROOT, 'dist/index.html'), 'utf8')
  const need = ['<title>', 'name="description"', 'rel="canonical"', 'og:image', 'og:title', 'twitter:card', 'application/ld+json']
  const missing = need.filter((n) => !html.includes(n))
  const files = ['meta-preview.webp', 'favicon.ico', 'robots.txt', 'resume/resume-zh.pdf', 'resume/resume-en.pdf']
  const gone = []
  for (const f of files) if (!(await fetch(base + f)).ok) gone.push(f)
  check('SEO-1', 'index.html 有 title／description／canonical／OG／Twitter／JSON-LD；OG 圖、favicon、robots、履歷 PDF 都抓得到', missing.length === 0 && gone.length === 0, [...missing, ...gone].join(', '))
}

writeFileSync(join(out, 'checks.json'), JSON.stringify({ at: new Date().toISOString(), results }, null, 1))
await browser.close()
server.kill('SIGTERM')
process.exit(results.some((r) => r.status === 'fail') ? 1 : 0)
