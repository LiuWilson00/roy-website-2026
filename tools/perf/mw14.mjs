#!/usr/bin/env node
/**
 * MW-14 視覺加分項的截圖＋10 秒桌機短片（production build，high tier）。
 *   npm run build && node tools/perf/mw14.mjs
 * 需要先 `cd tools/capture && npm install`，以及 ffmpeg。
 * 輸出：docs/redesign/screens/mw14-*.jpg、docs/redesign/screens/mw14-desktop.mp4
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/screens')
const tmp = join(out, '.mw14-video')
mkdirSync(tmp, { recursive: true })
const PORT = 5193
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
const errors = []

async function open(record) {
  const ctx = await browser.newContext({ viewport: size, deviceScaleFactor: 1, ...(record ? { recordVideo: { dir: tmp, size } } : {}) })
  const page = await ctx.newPage()
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 200)))
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
  await page.addInitScript(() => localStorage.setItem('preferred-language', 'en'))
  await page.goto(`${base}voyage.html?debug=1&tier=high`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.evaluate(() => document.querySelector('.debug')?.remove())
  await page.waitForTimeout(5000)
  return { ctx, page }
}
const stationPx = (page, key) =>
  page.evaluate((k) => {
    const v = window.__voyage.state
    return v.layout.stations.find((s) => s.key === k).atVh * v.vhPx
  }, key)
/** 等速捲到 targetPx（不等它結束：回傳 promise） */
const glideTo = (page, targetPx, pxPerSec = 700) =>
  page.evaluate(
    ({ targetPx, pxPerSec }) =>
      new Promise((resolve) => {
        let last = performance.now()
        const dir = Math.sign(targetPx - window.scrollY) || 1
        const step = (now) => {
          const dt = Math.min(50, now - last)
          last = now
          const y = window.scrollY + (dir * pxPerSec * dt) / 1000
          const done = dir > 0 ? y >= targetPx : y <= targetPx
          window.scrollTo(0, done ? targetPx : y)
          if (done) resolve()
          else requestAnimationFrame(step)
        }
        requestAnimationFrame(step)
      }),
    { targetPx, pxPerSec },
  )
const shot = (page, name) => page.screenshot({ path: join(out, `mw14-${name}.jpg`), quality: 84 })

// ── 截圖 ──
{
  const { ctx, page } = await open(false)
  const go = async (key, wait) => {
    await page.evaluate((k) => window.__voyage.goTo(k, { immediate: true }), key)
    await page.waitForTimeout(wait)
  }
  // 掃描光錐：到站後 2.5 秒內
  await go('origin', 1300)
  await shot(page, 'iris-scan-origin')
  // 看游標：idle 時把滑鼠移到 IRIS 的另一邊
  await page.mouse.move(200, 120)
  await page.waitForTimeout(3200)
  await shot(page, 'iris-look-left')
  await page.mouse.move(1200, 640)
  await page.waitForTimeout(1500)
  await shot(page, 'iris-look-right')
  // 尾跡：捲動中
  const gliding = glideTo(page, await stationPx(page, 'trail'), 900)
  await page.waitForTimeout(900)
  await shot(page, 'iris-trail')
  await gliding
  // 引線：九顆星球
  for (const key of ['planet-cadasu-pro', 'planet-cadasu-saas', 'planet-ghost', 'planet-ceg-community', 'planet-shangliu', 'planet-laushu', 'planet-virsody', 'planet-hypelink', 'planet-window-seat']) {
    await go(key, 1200)
    if (key === 'planet-ghost') await shot(page, 'iris-scan-planet')
    await page.waitForTimeout(2200)
    const leader = await page.evaluate((k) => {
      const svg = document.querySelector(`.works-planet[data-station="${k}"] .works-leader`)
      return { d: svg?.querySelector('path')?.getAttribute('d') ?? null, opacity: svg ? getComputedStyle(svg).opacity : null }
    }, key)
    console.log(key, JSON.stringify(leader))
    await shot(page, `leader-${key.replace('planet-', '')}`)
  }
  // MorphSVG：鎖定環 hover → 八角鎖定框
  await go('planet-shangliu', 3200)
  const box = await page.locator('.works-planet[data-station="planet-shangliu"] .works-lock').boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.waitForTimeout(900)
  console.log('orbit d:', await page.evaluate(() => document.querySelector('.works-planet[data-station="planet-shangliu"] .works-lock__orbit').getAttribute('d').slice(0, 60)))
  await shot(page, 'lock-morph-hover')
  await ctx.close()
}

// ── 手機（mid）：引線從卡片上緣往上連 ──
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })
  const page = await ctx.newPage()
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)))
  await page.goto(`${base}voyage.html?debug=1&tier=mid`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.evaluate(() => document.querySelector('.debug')?.remove())
  await page.waitForTimeout(4000)
  await page.evaluate(() => window.__voyage.goTo('planet-laushu', { immediate: true }))
  await page.waitForTimeout(3400)
  await page.screenshot({ path: join(out, 'mw14-leader-laushu-mobile.jpg'), quality: 84 })
  await ctx.close()
}

// ── 10 秒短片：飛進一顆星球（尾跡）→ 到站（光錐、引線描出、鎖定環 morph）→ 滑鼠晃一下（看游標、hover 鎖定框）──
{
  const { ctx, page } = await open(true)
  await page.evaluate((k) => window.__voyage.goTo(k, { immediate: true }), 'planet-ghost')
  await page.mouse.move(900, 200)
  await page.waitForTimeout(2500)
  await glideTo(page, await stationPx(page, 'planet-ceg-community'), 420)
  await page.waitForTimeout(3200)
  await page.mouse.move(300, 150, { steps: 30 })
  await page.waitForTimeout(900)
  const box = await page.locator('.works-planet[data-station="planet-ceg-community"] .works-lock').boundingBox()
  if (box) await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 30 })
  await page.waitForTimeout(1500)
  await page.mouse.move(900, 300, { steps: 20 })
  await glideTo(page, await stationPx(page, 'planet-shangliu'), 420)
  await page.waitForTimeout(2600)
  await ctx.close()
  const webm = readdirSync(tmp).find((f) => f.endsWith('.webm'))
  // 影片從開頁就在錄：只留最後 12 秒（載入與跳站前那段不要）
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-sseof', '-12', '-i', join(tmp, webm), '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', join(out, 'mw14-desktop.mp4')], { stdio: 'inherit' })
  console.log(r.status === 0 ? 'wrote mw14-desktop.mp4' : 'ffmpeg failed')
}
rmSync(tmp, { recursive: true, force: true })
await browser.close()
server.kill('SIGTERM')
if (errors.length) console.log('console errors:', errors.slice(0, 8).join(' ; '))
process.exit(errors.length ? 1 : 0)
