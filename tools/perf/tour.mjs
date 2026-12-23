#!/usr/bin/env node
/**
 * MW-8 展示影片：從頭滑到尾（每站停一下、中途打開一個 case study），錄成 mp4。
 *   npm run build && node tools/perf/tour.mjs [desktop|mobile]
 * 需要先 `cd tools/capture && npm install`，以及 ffmpeg。
 * 輸出：docs/redesign/report/tour-<desktop|mobile>.mp4
 */
import { spawn, spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium, devices } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/report')
const mode = process.argv[2] === 'mobile' ? 'mobile' : 'desktop'
const tmp = join(out, `.video-${mode}`)
mkdirSync(tmp, { recursive: true })
const PORT = 5194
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

const size = mode === 'mobile' ? { width: 390, height: 844 } : { width: 1280, height: 720 }
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const ctx = await browser.newContext({
  ...(mode === 'mobile' ? { ...devices['iPhone 14'], viewport: size } : { viewport: size, deviceScaleFactor: 1 }),
  recordVideo: { dir: tmp, size },
})
const page = await ctx.newPage()
await page.addInitScript((lang) => localStorage.setItem('preferred-language', lang), mode === 'mobile' ? 'zh' : 'en')
await page.goto(`${base}voyage.html?debug=1&tier=${mode === 'mobile' ? 'mid' : 'high'}`)
await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
await page.evaluate(() => document.querySelector('.debug')?.remove())
await page.waitForTimeout(6500) // 開機序列

const stations = await page.evaluate(() => window.__voyage.state.layout.stations.map((s) => ({ key: s.key, px: s.atVh * window.__voyage.state.vhPx })))
const maxPx = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
if (mode === 'desktop') await page.mouse.move(size.width * 0.72, size.height * 0.6)

/** 等速往下捲到 targetPx（每 16ms 一小步，像手在滑） */
async function glideTo(targetPx, pxPerSec = 620) {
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

for (const st of stations.slice(1)) {
  await glideTo(Math.min(st.px, maxPx))
  await page.waitForTimeout(st.key.startsWith('planet-') ? 2200 : 2800)
  if (st.key === 'planet-cadasu-pro') {
    // 打開一個完整案例看一下
    await page.click(`.works-planet[data-station="${st.key}"] a.ui-magnetic`)
    await page.waitForSelector('.case-title', { timeout: 15000 })
    await page.waitForTimeout(1600)
    await page.evaluate(
      () =>
        new Promise((resolve) => {
          const o = document.querySelector('.case-overlay')
          const end = Math.min(o.scrollHeight - o.clientHeight, 2600)
          const step = () => {
            o.scrollTop += 9
            if (o.scrollTop >= end) resolve()
            else requestAnimationFrame(step)
          }
          requestAnimationFrame(step)
        }),
    )
    await page.waitForTimeout(800)
    await page.keyboard.press('Escape')
    await page.waitForTimeout(1500)
  }
}
await glideTo(maxPx)
await page.waitForTimeout(3000)
await ctx.close()
await browser.close()
server.kill('SIGTERM')

const webm = readdirSync(tmp).find((f) => f.endsWith('.webm'))
const mp4 = join(out, `tour-${mode}.mp4`)
// 開頭 2 秒是載入中的黑畫面，裁掉
const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-ss', '2', '-i', join(tmp, webm), '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', mp4], { stdio: 'inherit' })
rmSync(tmp, { recursive: true, force: true })
console.log(r.status === 0 ? `wrote ${mp4}` : 'ffmpeg failed')
process.exit(r.status ?? 1)
