#!/usr/bin/env node
/**
 * MW-13 手機航跡的驗收截圖（dev server）。
 *   node docs/features/MW-13_mobile-trail/screens.mjs <before|after> [iphone|android|desktop|static ...]
 * 需要先 `cd tools/capture && npm install`。輸出：docs/redesign/screens/trail-<組>-b<航標>-<before|after>.png
 * 另外印出每張的量測：刻度尺按鈕尺寸、目前航標的年份標籤位置（＝航標在螢幕上的位置）、面板上緣。
 */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../../', import.meta.url).pathname
const { chromium, devices } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/screens')
const PORT = 5213
const [tag = 'after', ...only] = process.argv.slice(2)

const SETS = {
  iphone: { context: { ...devices['iPhone 14'] }, lang: 'zh', query: 'tier=mid', beacons: [0, 3, 7] },
  android: { context: { ...devices['Pixel 7'] }, lang: 'en', query: 'tier=low', beacons: [0, 4] },
  small: { context: { ...devices['iPhone SE'] }, lang: 'zh', query: 'tier=mid', beacons: [1] },
  desktop: { context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, lang: 'en', query: 'tier=high', beacons: [0, 3] },
  static: { context: { ...devices['iPhone 14'], reducedMotion: 'reduce' }, lang: 'zh', query: '', beacons: [0] },
}

const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
const stop = () => server.kill('SIGTERM')
process.on('exit', stop)
const base = `http://localhost:${PORT}/`
for (let i = 0; i < 80; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 300))
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const report = {}
for (const [name, set] of Object.entries(SETS)) {
  if (only.length && !only.includes(name)) continue
  const problems = []
  const ctx = await browser.newContext(set.context)
  const page = await ctx.newPage()
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text().slice(0, 300)))
  page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)))
  await page.addInitScript((lang) => localStorage.setItem('preferred-language', lang), set.lang)
  await page.goto(`${base}?debug=1&${set.query}`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 60000 })
  await page.evaluate(() => document.querySelector('.debug')?.remove())
  await page.waitForTimeout(3000)
  report[name] = { problems, shots: {} }
  for (const b of set.beacons) {
    await page.evaluate((i) => {
      const v = window.__voyage
      v.goTo('trail', { immediate: true })
      if (document.documentElement.classList.contains('is-flat')) return
      const t = v.state.layout.sectors.find((s) => s.id === 'trail')
      const n = document.querySelectorAll('.trail__tick').length
      const vh = t.pinStartVh + ((t.pinEndVh - t.pinStartVh) * i) / (n - 1)
      window.scrollTo({ top: (vh * innerHeight) / 100, behavior: 'instant' })
    }, b)
    await page.waitForTimeout(3500)
    await page.screenshot({ path: join(out, `trail-${name}-b${b}-${tag}.png`) })
    report[name].shots[b] = await page.evaluate(() => {
      const r = (el) => {
        if (!el) return null
        const q = el.getBoundingClientRect()
        return { x: Math.round(q.left), y: Math.round(q.top), w: Math.round(q.width), h: Math.round(q.height) }
      }
      const ticks = [...document.querySelectorAll('.trail__tick')].map((el) => r(el))
      return {
        viewport: [innerWidth, innerHeight],
        panel: r(document.querySelector('.trail__panel')),
        tickMin: ticks.length ? { w: Math.min(...ticks.map((t) => t.w)), h: Math.min(...ticks.map((t) => t.h)) } : null,
        active: document.querySelector('.trail__tick[aria-pressed="true"] span')?.textContent ?? null,
        // 航標的年份標籤（手機直式才有）：位置＝航標投影到螢幕的位置
        activeLabel: r(document.querySelector('.trail__label[data-active]')),
        labelsShown: [...document.querySelectorAll('.trail__label')].filter((el) => getComputedStyle(el.parentElement).display !== 'none' && Number(el.style.opacity) > 0).length,
        overflowX: document.documentElement.scrollWidth > innerWidth + 1,
      }
    })
  }
  await ctx.close()
}
await browser.close()
stop()
console.log(JSON.stringify(report, null, 1))
