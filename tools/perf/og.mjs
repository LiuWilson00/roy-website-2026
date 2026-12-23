#!/usr/bin/env node
/**
 * 產生分享卡片的圖：public/meta-preview.webp（1200×630，Hero 畫面）。
 *   npm run build && node tools/perf/og.mjs
 * 需要先 `cd tools/capture && npm install`。
 */
import { spawn } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const PORT = 5195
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
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
await page.addInitScript(() => localStorage.setItem('preferred-language', 'en'))
await page.goto(`${base}voyage.html?tier=high`)
await page.waitForSelector('.launch__name')
await page.waitForTimeout(6000) // 開機序列播完、IRIS 就位
// 卡片上不需要的介面：頂列按鈕、星圖、讀數、捲動提示、對話泡泡
await page.addStyleTag({ content: '.topbar__actions,.starmap,.readout,.launch__hint,.guide-bubble,.launch__actions,.ui-reticle{display:none!important}' })
await page.waitForTimeout(300)
const png = await page.screenshot({ type: 'png' })
const webp = await page.evaluate(async (b64) => {
  const img = new Image()
  img.src = `data:image/png;base64,${b64}`
  await img.decode()
  const c = document.createElement('canvas')
  c.width = img.width
  c.height = img.height
  c.getContext('2d').drawImage(img, 0, 0)
  return c.toDataURL('image/webp', 0.86).split(',')[1]
}, png.toString('base64'))
writeFileSync(join(ROOT, 'public/meta-preview.webp'), Buffer.from(webp, 'base64'))
writeFileSync(join(ROOT, 'docs/redesign/report/meta-preview.jpg'), await page.screenshot({ type: 'jpeg', quality: 80 }))
console.log('public/meta-preview.webp', Math.round(Buffer.from(webp, 'base64').length / 1024), 'KB')
await browser.close()
server.kill('SIGTERM')
process.exit(0)
