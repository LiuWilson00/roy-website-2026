#!/usr/bin/env node
/**
 * MW-24 生態與彩蛋的展示影片（production build）：居民與大型相遇 → 進機庫改造 IRIS → 觸發幾個彩蛋 → 收集冊。
 *   npm run build && node tools/perf/life-tour.mjs
 * 桌機 1280×720、中文、high tier。大型相遇用 ?debug=1 的 window.__lifeSetpiece 直接觸發（平常是進到那一區自己發生）；
 * 其餘都是真的操作（鍵盤 H、konami、G、滑鼠點選項與拖轉盤、點遠方恆星、L）。同時記下整趟的 life 事件數（「吵不吵」的依據）。
 * 輸出：docs/redesign/screens/life-tour.mp4、docs/features/MW-24_life-final/report/tour.json。需要 ffmpeg。用 :5198。
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/screens')
const reportDir = join(ROOT, 'docs/features/MW-24_life-final/report')
mkdirSync(reportDir, { recursive: true })
const PORT = 5198
const tmp = mkdtempSync(join(tmpdir(), 'life-tour-'))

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

const size = { width: 1280, height: 720 }
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, recordVideo: { dir: tmp, size } })
const page = await ctx.newPage()
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()))
await page.addInitScript(() => {
  localStorage.setItem('preferred-language', 'zh')
  sessionStorage.setItem('life-hangar-hint', '1')
})
const t0 = Date.now()
await page.goto(`${base}voyage.html?debug=1&tier=high&life-hour=12`)
await page.waitForFunction(() => !!window.__voyage && !!window.__life && !!window.__lifeActors && !!window.__hangar, null, { timeout: 40000 })
await page.evaluate(() => {
  document.querySelector('.debug')?.remove()
  window.__log = []
  window.__life.bus.onAny((e) => {
    if (e.type !== 'resident:seen' && e.type !== 'resident:hold') window.__log.push({ t: Math.round(performance.now()), type: e.type, what: e.kind ?? e.egg ?? e.encounter ?? e.body ?? '' })
  })
})
const wait = (ms) => page.waitForTimeout(ms)
const stations = await page.evaluate(() => Object.fromEntries(window.__voyage.state.layout.stations.map((s) => [s.key, s.atVh * window.__voyage.state.vhPx])))
const piece = (id) => page.evaluate((id) => window.__lifeSetpiece(id), id)
/** 等速往下捲到 targetPx */
async function glideTo(targetPx, pxPerSec = 900) {
  await page.evaluate(
    ({ targetPx, pxPerSec }) =>
      new Promise((resolve) => {
        let last = performance.now()
        const step = (now) => {
          const dt = Math.min(50, now - last)
          last = now
          const y = Math.min(targetPx, window.scrollY + (pxPerSec * dt) / 1000)
          window.scrollTo(0, y)
          if (y >= targetPx - 0.5) resolve()
          else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      }),
    { targetPx, pxPerSec },
  )
}
const marks = []
const mark = (label) => marks.push({ at: Number(((Date.now() - t0) / 1000).toFixed(1)), label })

await wait(5200) // 開機序列
await page.mouse.move(size.width * 0.7, size.height * 0.45)

// 1. 母星：殖民船從母星邊緣升起
mark('母星：殖民船升起')
await glideTo(stations.origin)
await wait(900)
await piece('origin')
await wait(5200)

// 2. 航跡：貨船船隊從頭頂超過
mark('航跡：貨船船隊')
await glideTo(stations.trail)
await wait(600)
await piece('trail')
await wait(5200)

// 3. 星雲：星鯨橫越
mark('星雲：星鯨橫越')
await glideTo(stations.constellation)
await wait(600)
await piece('constellation')
await wait(7000)

// 4. 機庫：按 H → 換塗裝 → 換零件 → 光色 → 拖轉盤
mark('機庫：改造 IRIS')
await page.keyboard.press('h')
await page.waitForSelector('.hangar[role="dialog"]')
await wait(1600)
const pick = async (sel, hold = 1300) => {
  const el = page.locator(sel).first()
  if (await el.count()) {
    await el.hover()
    await wait(250)
    await el.click()
    await wait(hold)
  }
}
await pick('.hangar [role="radio"][data-option="midnight"]')
await pick('.hangar [role="radio"][data-option="sunrise"]')
await pick('.hangar [data-tab="parts"]', 700)
for (const sel of await page.evaluate(() => {
  // 每個槽挑第一個沒鎖、還沒選的零件
  return [...document.querySelectorAll('.hangar [role="radiogroup"]')].map((g, i) => {
    const o = g.querySelector('[role="radio"][aria-checked="false"]:not([aria-disabled="true"])')
    if (!o) return null
    o.setAttribute('data-tour', String(i))
    return `.hangar [data-tour="${i}"]`
  })
}))
  if (sel) await pick(sel, 1100)
await pick('.hangar [data-tab="glow"]', 700)
await pick('.hangar [role="radiogroup"] [role="radio"][aria-checked="false"]:not([aria-disabled="true"])', 1000)
// 拖轉盤轉半圈
await page.mouse.move(360, 360)
await page.mouse.down()
for (let i = 1; i <= 24; i++) {
  await page.mouse.move(360 + i * 9, 360)
  await wait(24)
}
await page.mouse.up()
await wait(1400)
await page.keyboard.press('Escape')
await wait(1500)

// 5. 彩蛋：konami（彩虹星線＋通知＋解鎖彩虹尾跡）
mark('彩蛋：↑↑↓↓←→←→BA')
for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']) {
  await page.keyboard.press(k)
  await wait(110)
}
await wait(4200)

// 6. 作品星系：飛到第一顆星球，跟在地居民打招呼（G）
mark('作品星球：跟在地居民打招呼（G）')
await page.evaluate(() => window.__voyage.goTo('planet-cadasu-pro'))
await wait(6500)
await page.keyboard.press('g')
await wait(3200)

// 7. 小行星帶：水母群包圍 IRIS
mark('小行星帶：水母群')
await page.evaluate(() => window.__voyage.goTo('belt'))
await wait(5000)
await piece('belt')
await wait(6500)

// 8. 訊號站：飛近時點遠方恆星 → 深空信箱；到站 → 收集冊
mark('訊號站：點遠方恆星 → 深空信箱')
await page.evaluate(() => window.__voyage.goTo('signal'))
await wait(4500)
await page.evaluate((px) => window.scrollTo(0, px), stations.signal - size.height * 0.3)
await wait(2600)
const star = page.locator('.egg-star:not([hidden])')
if (await star.count()) {
  await star.hover()
  await wait(700)
  await star.click()
  await page.waitForSelector('.deep-field', { timeout: 4000 }).catch(() => undefined)
  await wait(3600)
  await page.keyboard.press('Escape')
  await wait(900)
}
mark('收集冊（L）')
await page.evaluate(() => window.__voyage.goTo('signal', { immediate: true }))
await wait(2500)
await page.keyboard.press('l')
await page.waitForSelector('.logbook', { timeout: 6000 }).catch(() => undefined)
await wait(1500)
await page.evaluate(
  () =>
    new Promise((resolve) => {
      const el = document.querySelector('.hangar__body') ?? document.querySelector('.logbook')?.parentElement
      if (!el) return resolve()
      let n = 0
      const step = () => {
        el.scrollTop += 5
        if (++n > 110) resolve()
        else requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    }),
)
await wait(1500)

const log = await page.evaluate(() => window.__log)
const state = await page.evaluate(() => ({ eggs: Object.keys(window.__life.store.get().progress.eggs), appearance: window.__life.store.get().appearance }))
const took = (Date.now() - t0) / 1000
await ctx.close()
await browser.close()
server.kill('SIGTERM')

const webm = readdirSync(tmp).find((f) => f.endsWith('.webm'))
const mp4 = join(out, 'life-tour.mp4')
// 開頭 2 秒是載入中的黑畫面，裁掉
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '2', '-i', join(tmp, webm), '-c:v', 'libx264', '-preset', 'slow', '-crf', '28', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4], { stdio: 'inherit' })
rmSync(tmp, { recursive: true, force: true })
const counts = {}
for (const e of log) counts[e.type] = (counts[e.type] ?? 0) + 1
writeFileSync(join(reportDir, 'tour.json'), JSON.stringify({ at: new Date().toISOString(), seconds: Number(took.toFixed(1)), marks: marks.map((m) => ({ ...m, at: Math.max(0, m.at - 2) })), counts, eggs: state.eggs, appearance: state.appearance, errors, log }, null, 1))
console.log(r.status === 0 ? `wrote ${mp4}（${took.toFixed(0)}s）` : 'ffmpeg failed', JSON.stringify(counts), 'eggs', state.eggs.join(','), errors.length ? `errors: ${errors.join(' ; ')}` : '')
process.exit(r.status === 0 && errors.length === 0 ? 0 : 1)
