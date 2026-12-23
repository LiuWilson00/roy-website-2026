#!/usr/bin/env node
/**
 * MW-22 機庫的截圖與冒煙（production build）：
 *   npm run build && node tools/perf/hangar.mjs [輸出資料夾]
 * 桌機（high）／手機（mid）／static 各開一次機庫，換塗裝、零件、光色、名字，重新整理確認存檔還在。
 * 輸出：docs/redesign/screens/life-hangar-*.jpg＋life-hangar-desktop.webm（要放進 repo 請用 ffmpeg 轉成 mp4）；console 有錯就 exit 1。
 */
import { spawn } from 'node:child_process'
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = process.argv[2] ?? join(ROOT, 'docs/redesign/screens')
mkdirSync(out, { recursive: true })
const PORT = 5198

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
const errors = []
/** 存檔裡先解鎖全部（截圖要看得到鎖住的零件長什麼樣）；unlockAll=false 就是新訪客 */
const ALL = { v: 1, appearance: {}, progress: { eggs: {}, met: {}, unlocked: null } }

async function open(label, viewport, query, { video = false, unlockAll = false, touch = false } = {}) {
  const ctx = await browser.newContext({ viewport, hasTouch: touch, isMobile: touch, recordVideo: video ? { dir: join(out, '.video'), size: viewport } : undefined })
  await ctx.addInitScript((unlock) => {
    localStorage.setItem('preferred-language', 'zh')
    if (unlock && !localStorage.getItem('life-v1')) localStorage.setItem('life-v1', unlock)
  }, unlockAll ? JSON.stringify(ALL) : null)
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(`${label}: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(`${label}: ${m.text()}`))
  await page.goto(`${base}voyage.html?${query}`)
  await page.waitForFunction(() => !!window.__voyage && !!window.__hangar, null, { timeout: 30000 })
  await collapseDebug(page)
  return { ctx, page }
}
/** debug 面板在右下角，會蓋到 IRIS：收起來 */
const collapseDebug = (page) => page.evaluate(() => document.querySelector('.debug:not(.is-closed) .debug__toggle')?.click())
const shot = (page, name) => page.screenshot({ path: join(out, `life-hangar-${name}.jpg`), type: 'jpeg', quality: 82 })
const pick = (page, id) => page.locator(`.hangar [data-option="${id}"]`).first().click()
const tab = (page, id) => page.locator(`.hangar [data-tab="${id}"]`).click()

// 解鎖全部的 id 要從清單拿：開一頁問 store
async function unlockEverything(page) {
  await page.evaluate(() => {
    const { store } = window.__life
    for (const id of ['konami', 'dizzy', 'planet-knock', 'whale-song', 'all-creatures', 'all-locals', 'wave-back', 'pip-friend', 'night-sky', 'console', 'hidden-lane', 'full-voyage', 'captain-name', 'lullaby']) store.findEgg(id)
  })
}

/* ── 桌機 ── */
{
  const { ctx, page } = await open('desktop', { width: 1440, height: 900 }, 'tier=high&debug=1', { video: true })
  await page.evaluate(() => window.__voyage.goTo('origin', { immediate: true }))
  await page.waitForTimeout(3500)
  await shot(page, 'desktop-0-before')
  // 滑鼠點 IRIS
  await page.locator('.hangar-btn').click()
  await page.waitForSelector('.hangar[role="dialog"]')
  await page.waitForTimeout(2200)
  await shot(page, 'desktop-1-open')
  // 鎖住的選項：點了不會換、顯示提示（aria-disabled，Playwright 要 force 才點得下去）
  await page.locator('.hangar [data-option="gold"]').click({ force: true })
  await page.waitForTimeout(700)
  if ((await page.evaluate(() => window.__life.store.get().appearance.paint)) !== 'factory') errors.push('desktop: 鎖住的塗裝被選上了')
  await shot(page, 'desktop-2-locked')
  await pick(page, 'midnight')
  await page.waitForTimeout(900)
  await tab(page, 'parts')
  await pick(page, 'ion-twin')
  await page.waitForTimeout(1600)
  await pick(page, 'delta')
  await page.waitForTimeout(1600)
  await pick(page, 'dish')
  await page.waitForTimeout(1600)
  await shot(page, 'desktop-3-parts')
  await tab(page, 'glow')
  await page.locator('.hangar [role="radiogroup"]').nth(0).locator('[data-option="magenta"]').click()
  await page.locator('.hangar [role="radiogroup"]').nth(1).locator('[data-option="amber"]').click()
  await page.locator('.hangar__name').fill('小白')
  await page.waitForTimeout(1500)
  await shot(page, 'desktop-4-glow-name')
  // 拖曳旋轉
  await page.mouse.move(400, 450)
  await page.mouse.down()
  await page.mouse.move(700, 450, { steps: 20 })
  await page.waitForTimeout(200)
  await shot(page, 'desktop-5-drag')
  await page.mouse.up()
  await page.keyboard.press('Escape')
  await page.waitForTimeout(1800)
  // 航程中也套用（含尾跡）
  await page.evaluate(() => window.__voyage.goTo('works'))
  await page.waitForTimeout(900)
  await shot(page, 'desktop-6-voyage-trail')
  await page.waitForTimeout(2500)
  // 重新整理還在
  await page.reload()
  await page.waitForFunction(() => !!window.__voyage && !!window.__hangar, null, { timeout: 30000 })
  await collapseDebug(page)
  await page.evaluate(() => window.__voyage.goTo('origin', { immediate: true }))
  await page.waitForTimeout(3500)
  await shot(page, 'desktop-7-after-reload')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('life-v1')).appearance)
  console.log('saved', JSON.stringify(saved))
  if (saved.paint !== 'midnight' || saved.name !== '小白' || saved.parts.thruster !== 'ion-twin') errors.push('desktop: 存檔不對 ' + JSON.stringify(saved))
  // 全部解鎖看特殊塗裝與零件
  await unlockEverything(page)
  await page.keyboard.press('h')
  await page.waitForSelector('.hangar[role="dialog"]')
  await page.waitForTimeout(1500)
  for (const [paint, parts, name] of [
    ['blueprint', ['warp-coil', 'halo', 'solar', 'flag'], 'blueprint'],
    ['aurora', ['ramjet', 'twin-whip', 'fin', 'pip'], 'aurora'],
    ['gold', ['std', 'std', 'std', 'crown'], 'gold'],
  ]) {
    await tab(page, 'paint')
    await pick(page, paint)
    await tab(page, 'parts')
    const groups = page.locator('.hangar [role="radiogroup"]')
    for (let i = 0; i < 4; i++) await groups.nth(i).locator(`[data-option="${parts[i]}"]`).click()
    await page.waitForTimeout(1800)
    await shot(page, `desktop-8-${name}`)
  }
  // 還原預設（按兩次）
  await page.locator('.hangar [data-action="reset"]').click()
  await page.locator('.hangar [data-action="reset"]').click()
  await page.waitForTimeout(1500)
  await shot(page, 'desktop-9-reset')
  await page.locator('.hangar [data-action="done"]').click()
  await page.waitForTimeout(1500)
  await ctx.close()
  const dir = join(out, '.video')
  const file = readdirSync(dir).find((f) => f.endsWith('.webm'))
  if (file) renameSync(join(dir, file), join(out, 'life-hangar-desktop.webm'))
  rmSync(dir, { recursive: true, force: true })
}

/* ── 手機（觸控） ── */
{
  const { ctx, page } = await open('mobile', { width: 390, height: 844 }, 'tier=mid&debug=1', { touch: true })
  await page.evaluate(() => window.__voyage.goTo('origin', { immediate: true }))
  await page.waitForTimeout(3500)
  await shot(page, 'mobile-0-before')
  await page.locator('.hangar-btn').tap()
  await page.waitForSelector('.hangar[role="dialog"]')
  await page.waitForTimeout(2200)
  await shot(page, 'mobile-1-open')
  await page.locator('.hangar [data-option="sunrise"]').tap()
  await page.locator('.hangar [data-tab="parts"]').tap()
  await page.locator('.hangar [data-option="delta"]').tap()
  await page.waitForTimeout(1800)
  await shot(page, 'mobile-2-parts')
  await page.locator('.hangar [data-action="done"]').tap()
  await page.waitForTimeout(1500)
  await shot(page, 'mobile-3-closed')
  await ctx.close()
}

/* ── static（reduced-motion，沒有 3D） ── */
{
  const { ctx, page } = await open('static', { width: 1440, height: 900 }, 'tier=static&debug=1')
  await page.waitForTimeout(1500)
  await shot(page, 'static-0-button')
  await page.locator('.hangar-btn').focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('.hangar[role="dialog"]')
  await pick(page, 'orchid')
  await tab(page, 'parts')
  await pick(page, 'dish')
  await pick(page, 'delta')
  await page.waitForTimeout(400)
  await shot(page, 'static-1-open')
  await page.keyboard.press('Escape')
  await ctx.close()
}

await browser.close()
if (errors.length) {
  console.log('ERRORS\n' + errors.join('\n'))
  process.exit(1)
}
console.log('ok →', out)
process.exit(0)
