#!/usr/bin/env node
/**
 * MW-10 螢幕閱讀器檢查（production build，非 static tier）：
 *   npm run build && node tools/perf/a11y.mjs
 * - 不在場的區域／作品卡片留在無障礙樹裡（看 ARIA snapshot 有沒有每一區大標與每張作品卡標題）
 * - 不在場的內容點不到（elementFromPoint 不會落在它身上）
 * - 用 Tab 走到某張作品卡的按鈕 → 航程跳到那顆星球；Tab 進別的區域 → 跳到那一區
 * - IRIS 機庫（MW-22）：鍵盤開關、modal dialog、焦點困住、radiogroup、鎖住的選項
 * - 彩蛋（MW-23）：計數入口（找到過才出現）、L 開收集冊（每格可聚焦、有名稱）、深空信箱 dialog（焦點、Esc）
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
  results.push({ id, title, status: pass ? 'pass' : 'fail', note: String(note).slice(0, 800) })
  console.log(pass ? 'PASS' : 'FAIL', id, title, note ? `— ${String(note).slice(0, 300)}` : '')
}

async function open(viewport, query) {
  const ctx = await browser.newContext({ viewport })
  await ctx.addInitScript(() => localStorage.setItem('preferred-language', 'en'))
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(`${base}voyage.html?${query}`)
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
  const { ctx, page, errors } = await open(viewport, 'tier=mid&debug=1&life-hour=12')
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

  // 6. IRIS 機庫（MW-22）：鍵盤開得了、是有名字的 modal dialog、焦點困在裡面、radiogroup 可用方向鍵、鎖住的選項有提示、Esc 關了焦點回按鈕
  await page.evaluate(() => {
    window.__voyage.goTo('origin', { immediate: true })
    document.querySelector('.debug:not(.is-closed) .debug__toggle')?.click()
  })
  await page.waitForFunction(() => !!document.querySelector('.hangar-btn'), null, { timeout: 15000 }).catch(() => undefined)
  await page.waitForTimeout(2500)
  const btn = await page.evaluate(() => {
    const el = document.querySelector('.hangar-btn')
    if (!el) return null
    const r = el.getBoundingClientRect()
    el.focus()
    return { label: el.getAttribute('aria-label'), w: r.width, h: r.height, focused: document.activeElement === el, inView: r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight }
  })
  check(`${tag}-HANGAR-1`, `${label}：IRIS 按鈕有 aria-label、可聚焦、命中區 ≥ 44×44、在畫面內`, !!btn && !!btn.label && btn.focused && btn.w >= 44 && btn.h >= 44 && btn.inView, JSON.stringify(btn))
  await page.keyboard.press('Enter')
  await page.waitForSelector('.hangar[role="dialog"]', { timeout: 8000 }).catch(() => undefined)
  await page.waitForTimeout(1200)
  const dlg = await page.evaluate(() => {
    const d = document.querySelector('.hangar[role="dialog"]')
    if (!d) return null
    const name = document.getElementById(d.getAttribute('aria-labelledby') ?? '')?.textContent?.trim()
    const input = d.querySelector('input')
    return {
      modal: d.getAttribute('aria-modal'),
      name,
      focusIn: d.contains(document.activeElement),
      focusRole: document.activeElement?.getAttribute('role'),
      inputLabelled: !!input && !!d.querySelector(`label[for="${input.id}"]`),
      groups: [...d.querySelectorAll('[role="radiogroup"]')].map((g) => g.getAttribute('aria-label')),
      unnamed: [...d.querySelectorAll('button, [role="radio"], [role="tab"], [role="slider"]')].filter((b) => !(b.getAttribute('aria-label') || b.textContent?.trim())).length,
      locked: document.documentElement.classList.contains('is-locked'),
    }
  })
  check(`${tag}-HANGAR-2`, `${label}：Enter 打開機庫＝有名字的 aria-modal dialog，焦點進第一個分頁，主捲動鎖住，控制項都有名稱`, !!dlg && dlg.modal === 'true' && !!dlg.name && dlg.focusIn && dlg.focusRole === 'tab' && dlg.inputLabelled && dlg.groups.length >= 1 && dlg.groups.every(Boolean) && dlg.unnamed === 0 && dlg.locked, JSON.stringify(dlg))
  let escaped = 0
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    if (!(await page.evaluate(() => !!document.activeElement?.closest('.hangar')))) escaped++
  }
  check(`${tag}-HANGAR-3`, `${label}：按 40 次 Tab 焦點都留在對話框裡`, escaped === 0, `escaped ${escaped}`)
  const radio = await page.evaluate(async () => {
    const g = document.querySelector('.hangar [role="radiogroup"]')
    const before = g.querySelector('[aria-checked="true"]')
    before.focus()
    before.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await new Promise((r) => setTimeout(r, 300))
    const after = g.querySelector('[aria-checked="true"]')
    const lockedEl = g.querySelector('[aria-disabled="true"]')
    lockedEl?.focus()
    await new Promise((r) => setTimeout(r, 200))
    const hint = lockedEl ? document.getElementById(lockedEl.getAttribute('aria-describedby') ?? '')?.textContent?.trim() : null
    lockedEl?.click()
    await new Promise((r) => setTimeout(r, 200))
    return { before: before.dataset.option, after: after.dataset.option, focusMoved: document.activeElement === lockedEl, tabbable: g.querySelectorAll('[tabindex="0"]').length, locked: lockedEl?.dataset.option ?? null, hint, stillChecked: g.querySelector('[aria-checked="true"]').dataset.option }
  })
  check(`${tag}-HANGAR-4`, `${label}：radiogroup 方向鍵換選項（一組只有一個 tab 停駐點）；鎖住的選項可聚焦、有解鎖提示、點了不會選上`, radio.before !== radio.after && radio.tabbable === 1 && !!radio.locked && radio.focusMoved && !!radio.hint && radio.stillChecked === radio.after, JSON.stringify(radio))
  await page.evaluate(() => window.__life?.store.resetAppearance())
  await page.keyboard.press('Escape')
  await page.waitForTimeout(800)
  const closed = await page.evaluate(() => ({ gone: !document.querySelector('.hangar[role="dialog"]'), focusBack: document.activeElement?.classList.contains('hangar-btn') ?? false, unlocked: !document.documentElement.classList.contains('is-locked') }))
  check(`${tag}-HANGAR-5`, `${label}：Esc 關閉機庫、焦點回到 IRIS 按鈕、主捲動解鎖`, closed.gone && closed.focusBack && closed.unlocked, JSON.stringify(closed))
  // 快捷鍵 H
  await page.keyboard.press('h')
  const byKey = await page.waitForSelector('.hangar[role="dialog"]', { timeout: 5000 }).then(() => true, () => false)
  await page.keyboard.press('Escape')
  check(`${tag}-HANGAR-6`, `${label}：快捷鍵 H 打開機庫`, byKey)

  // 7. 彩蛋（MW-23）：計數入口、收集冊、深空信箱
  await page.waitForTimeout(600)
  const noCounter = await page.evaluate(() => !document.querySelector('.egg-counter'))
  await page.evaluate(() => window.__life?.store.findEgg('captain-name'))
  await page.waitForSelector('.egg-counter', { timeout: 5000 }).catch(() => undefined)
  const counter = await page.evaluate(() => {
    const b = document.querySelector('.egg-counter')
    const r = b?.getBoundingClientRect()
    const status = document.querySelector('.egg-toast-host')
    return b ? { tag: b.tagName, label: b.getAttribute('aria-label'), w: r.width, h: r.height, status: status?.getAttribute('role'), live: status?.getAttribute('aria-live') } : null
  })
  check(`${tag}-EGG-1`, `${label}：彩蛋計數入口找到過才出現；是有 aria-label 的 button、≥ 44×44；通知是 role=status`, noCounter && !!counter && counter.tag === 'BUTTON' && !!counter.label && counter.w >= 44 && counter.h >= 44 && counter.status === 'status' && counter.live === 'polite', JSON.stringify({ noCounter, counter }))
  await page.keyboard.press('l')
  await page.waitForSelector('.logbook', { timeout: 8000 }).catch(() => undefined)
  await page.waitForTimeout(600)
  const book = await page.evaluate(() => {
    const cells = [...document.querySelectorAll('.logbook__egg, .logbook__mon')]
    return {
      tab: document.querySelector('.hangar [data-tab="logbook"]')?.getAttribute('aria-selected'),
      cells: cells.length,
      unnamed: cells.filter((c) => !(c.getAttribute('aria-label') || c.textContent?.trim())).length,
      unfocusable: cells.filter((c) => c.tabIndex < -1 || (c.tabIndex < 0 && !c.querySelector('button'))).length,
      inDialog: !!document.activeElement?.closest('.hangar'),
    }
  })
  check(`${tag}-EGG-2`, `${label}：快捷鍵 L 打開機庫的收集冊分頁；34 格都有名稱、可聚焦`, book.tab === 'true' && book.cells === 34 && book.unnamed === 0 && book.unfocusable === 0 && book.inDialog, JSON.stringify(book))
  await page.keyboard.press('Escape')
  await page.waitForTimeout(600)
  await page.evaluate(() => window.__voyage.goTo('signal', { immediate: true }))
  await page.waitForTimeout(2500)
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('ArrowDown')
    await page.waitForTimeout(300)
  }
  await page.waitForSelector('.deep-field[role="dialog"]', { timeout: 5000 }).catch(() => undefined)
  await page.waitForTimeout(400)
  const deep = await page.evaluate(() => {
    const d = document.querySelector('.deep-field[role="dialog"]')
    return d ? { modal: d.getAttribute('aria-modal'), name: document.getElementById(d.getAttribute('aria-labelledby') ?? '')?.textContent?.trim(), focusIn: d.contains(document.activeElement) } : null
  })
  let deepEscaped = 0
  for (let i = 0; i < 8; i++) {
    await page.keyboard.press('Tab')
    if (!(await page.evaluate(() => !!document.activeElement?.closest('.deep-field')))) deepEscaped++
  }
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  const deepClosed = await page.evaluate(() => !document.querySelector('.deep-field') && !document.documentElement.classList.contains('is-locked'))
  check(`${tag}-EGG-3`, `${label}：深空信箱是有名字的 aria-modal dialog、焦點困住、Esc 關閉並解鎖捲動`, !!deep && deep.modal === 'true' && !!deep.name && deep.focusIn && deepEscaped === 0 && deepClosed, JSON.stringify({ deep, deepEscaped, deepClosed }))
  await page.evaluate(() => window.__life?.store.resetProgress())

  check(`${tag}-ERR`, `${label}：console 沒有錯`, errors.length === 0, errors.join(' ; '))
  await ctx.close()
}

await browser.close()
writeFileSync(join(out, 'a11y.json'), JSON.stringify({ at: new Date().toISOString(), results }, null, 2))
const failed = results.filter((r) => r.status === 'fail')
console.log(`\n${results.length - failed.length}/${results.length} pass`)
process.exit(failed.length ? 1 : 0)
