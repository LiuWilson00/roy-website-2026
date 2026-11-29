#!/usr/bin/env node
/**
 * MW-10 螢幕閱讀器檢查（production build，非 static tier）：
 *   npm run build && node tools/perf/a11y.mjs
 * - 不在場的區域／作品卡片留在無障礙樹裡（看 ARIA snapshot 有沒有每一區大標與每張作品卡標題）
 * - 不在場的內容點不到（elementFromPoint 不會落在它身上）
 * - 用 Tab 走到某張作品卡的按鈕 → 航程跳到那顆星球；Tab 進別的區域 → 跳到那一區
 * 輸出：docs/redesign/report/a11y.json；有 fail 就 exit 1。需要先 `cd tools/capture && npm install`。
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/report')
mkdirSync(out, { recursive: true })
const PORT = 5196

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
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
  results.push({ id, title, status: pass ? 'pass' : 'fail', note: String(note).slice(0, 800) })
  console.log(pass ? 'PASS' : 'FAIL', id, title, note ? `— ${String(note).slice(0, 300)}` : '')
}

async function open(viewport, query) {
  const ctx = await browser.newContext({ viewport })
  await ctx.addInitScript(() => localStorage.setItem('preferred-language', 'en'))
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(`${base}?${query}`)
  await page.waitForFunction(() => !!window.__voyage && document.querySelectorAll('[data-station]').length > 0, null, { timeout: 20000 })
  await page.waitForTimeout(1500)
  return { ctx, page, errors }
}

const stationKey = (page) => page.evaluate(() => window.__voyage.state.station?.key ?? null)

/** 一直按 Tab，直到焦點落在 selector 裡（最多 n 次）。回傳按了幾次；沒到回 -1 */
async function tabUntil(page, selector, n = 120) {
  for (let i = 1; i <= n; i++) {
    await page.keyboard.press('Tab')
    const inside = await page.evaluate((sel) => !!document.activeElement?.closest(sel), selector)
    if (inside) return i
  }
  return -1
}

for (const [label, viewport] of [
  ['desktop', { width: 1440, height: 900 }],
  ['mobile', { width: 390, height: 844 }],
]) {
  const { ctx, page, errors } = await open(viewport, 'tier=mid&debug=1')
  const tag = label === 'desktop' ? 'D' : 'M'

  // 1. 在 launch 時，其他區域與作品卡都還在無障礙樹裡
  const expected = await page.evaluate(() => ({
    titles: [...document.querySelectorAll('main h2')].map((h) => (h.getAttribute('aria-label') || h.textContent || '').trim()).filter(Boolean),
    cards: [...document.querySelectorAll('.works-card__title')].map((h) => (h.getAttribute('aria-label') || h.textContent || '').trim()),
    hidden: [...document.querySelectorAll('main *')]
      .filter((el) => getComputedStyle(el).visibility === 'hidden' && !el.closest('[aria-hidden="true"]'))
      .map((el) => el.className?.baseVal ?? el.className)
      .slice(0, 8),
  }))
  const snap = await page.locator('main').ariaSnapshot()
  const missing = [...expected.titles, ...expected.cards].filter((t) => !snap.includes(t.slice(0, 24)))
  check(`${tag}-TREE-1`, `${label}：在 launch 時，六區大標＋${expected.cards.length} 張作品卡標題都在無障礙樹裡`, expected.titles.length >= 6 && expected.cards.length >= 6 && missing.length === 0, JSON.stringify({ titles: expected.titles.length, cards: expected.cards.length, missing }))
  check(`${tag}-TREE-2`, `${label}：main 裡沒有用 visibility:hidden 藏的內容（aria-hidden 裝飾除外）`, expected.hidden.length === 0, expected.hidden.join(' | '))

  // 2. 不在場的作品卡點不到
  const blocked = await page.evaluate(() => {
    const btn = document.querySelector('[data-station="planet-ghost"] .sector-actions a, [data-station="planet-ghost"] .sector-actions button')
    if (!btn) return 'no button'
    const r = btn.getBoundingClientRect()
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
    return { absent: btn.closest('[data-absent]') !== null, hitInside: !!hit && btn.contains(hit) }
  })
  check(`${tag}-PE-1`, `${label}：不在場的作品卡（ghost）掛 data-absent、點不到`, blocked.absent === true && blocked.hitInside === false, JSON.stringify(blocked))

  // 3. Tab 走進 origin → 跳到 origin
  await page.evaluate(() => {
    window.__voyage.goTo('launch', { immediate: true })
    document.getElementById('content')?.focus()
  })
  await page.waitForTimeout(800)
  const toOrigin = await tabUntil(page, '#origin')
  await page.waitForTimeout(2500)
  const atOrigin = await stationKey(page)
  check(`${tag}-TAB-1`, `${label}：從 launch 按 Tab 進到 origin 的按鈕 → 航程跳到 origin`, toOrigin > 0 && atOrigin === 'origin', JSON.stringify({ presses: toOrigin, station: atOrigin }))

  // 4. 焦點直接放到第 3 張作品卡的按鈕（等同螢幕閱讀器把焦點移過去）→ 跳到那顆星球、卡片變不透明、可以點
  const target = await page.evaluate(() => document.querySelectorAll('[data-station^="planet-"]')[2]?.getAttribute('data-station'))
  await page.evaluate((key) => {
    const a = document.querySelector(`[data-station="${key}"] .sector-actions a, [data-station="${key}"] .sector-actions button`)
    a?.focus()
  }, target)
  await page.waitForTimeout(3500)
  const after = await page.evaluate((key) => {
    const card = document.querySelector(`[data-station="${key}"]`)
    return {
      station: window.__voyage.state.station?.key ?? null,
      opacity: card ? getComputedStyle(card).opacity : null,
      absent: card?.hasAttribute('data-absent'),
      focusInside: !!document.activeElement?.closest(`[data-station="${key}"]`),
    }
  }, target)
  check(`${tag}-TAB-2`, `${label}：焦點移到第 3 張作品卡（${target}）的按鈕 → voyage 跳到那顆星球、卡片出現`, after.station === target && Number(after.opacity) > 0.9 && after.absent === false && after.focusInside, JSON.stringify(after))

  // 5. 從那張卡繼續 Tab → 下一張卡 → 跟著跳
  const next = await page.evaluate(() => document.querySelectorAll('[data-station^="planet-"]')[3]?.getAttribute('data-station'))
  const toNext = await tabUntil(page, `[data-station="${next}"]`, 20)
  await page.waitForTimeout(3000)
  const atNext = await stationKey(page)
  check(`${tag}-TAB-3`, `${label}：再按 Tab 到下一張卡（${next}）→ 跟著跳過去`, toNext > 0 && atNext === next, JSON.stringify({ presses: toNext, station: atNext }))

  check(`${tag}-ERR`, `${label}：console 沒有錯`, errors.length === 0, errors.join(' ; '))
  await ctx.close()
}

await browser.close()
writeFileSync(join(out, 'a11y.json'), JSON.stringify({ at: new Date().toISOString(), results }, null, 2))
const failed = results.filter((r) => r.status === 'fail')
console.log(`\n${results.length - failed.length}/${results.length} pass`)
process.exit(failed.length ? 1 : 0)
