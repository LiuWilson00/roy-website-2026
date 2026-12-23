#!/usr/bin/env node
/**
 * MW-8 全站巡迴截圖：每一站一張，桌機（1440×900）與手機（390×844 iPhone／412×915 Android）、static tier。
 *   npm run build && node tools/perf/shots.mjs [desktop|iphone|android|static ...]
 * 跑的是 production build（vite preview :5198）。需要先 `cd tools/capture && npm install`。
 * 輸出：docs/redesign/report/shots/<組>-<站>.jpg ＋ shots.json（console 錯誤、橫向溢出、太小的點擊目標）。
 */
import { spawn } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium, devices } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = process.env.OUT ?? join(ROOT, 'docs/redesign/report/shots')
mkdirSync(out, { recursive: true })
const PORT = Number(process.env.PORT ?? 5198) // 幾組同時跑時各給一個
const only = process.argv.slice(2)

export const STOPS = [
  'launch',
  'origin',
  'trail',
  'constellation',
  'planet-cadasu-pro',
  'planet-cadasu-saas',
  'planet-ghost',
  'planet-ceg-community',
  'planet-shangliu',
  'planet-laushu',
  'planet-virsody',
  'planet-hypelink',
  'planet-window-seat',
  'belt',
  'signal',
]

const SETS = {
  desktop: { context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, lang: 'en', query: 'tier=high' },
  iphone: { context: { ...devices['iPhone 14'] }, lang: 'zh', query: 'tier=mid' },
  android: { context: { ...devices['Pixel 7'] }, lang: 'en', query: 'tier=low' },
  static: { context: { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, lang: 'zh', query: '' },
}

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
const report = {}

for (const [name, set] of Object.entries(SETS)) {
  if (only.length && !only.includes(name)) continue
  const problems = []
  const ctx = await browser.newContext(set.context)
  const page = await ctx.newPage()
  page.on('console', (m) => m.type() === 'error' && problems.push(m.text().slice(0, 300)))
  page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)))
  await page.addInitScript((lang) => localStorage.setItem('preferred-language', lang), set.lang)
  await page.goto(`${base}voyage.html?debug=1&${set.query}`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.evaluate(() => document.querySelector('.debug')?.remove())
  await page.waitForTimeout(3500)
  const audits = {}
  for (const stop of STOPS) {
    await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
    await page.waitForTimeout(name === 'static' ? 600 : 3000)
    await page.screenshot({ path: join(out, `${name}-${stop}.jpg`), type: 'jpeg', quality: 78 })
    audits[stop] = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth
      const visible = (el) => {
        const r = el.getBoundingClientRect()
        const st = getComputedStyle(el)
        return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && st.visibility !== 'hidden' && Number(st.opacity) > 0.05
      }
      const small = [...document.querySelectorAll('a[href], button')]
        .filter(visible)
        .map((el) => ({ el, r: el.getBoundingClientRect() }))
        .filter(({ r }) => r.width < 44 || r.height < 44)
        .map(({ el, r }) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]} ${Math.round(r.width)}×${Math.round(r.height)} “${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 18)}”`)
      const overflow = [...document.querySelectorAll('main *')]
        .filter(visible)
        .filter((el) => el.getBoundingClientRect().right > vw + 2 || el.getBoundingClientRect().left < -2)
        .slice(0, 5)
        .map((el) => `${el.tagName.toLowerCase()}.${String(el.className).split(' ')[0]}`)
      return { scrollW: document.documentElement.scrollWidth, vw, small, overflow }
    })
  }
  report[name] = { problems, audits }
  console.log(name, 'console errors:', problems.length, problems.slice(0, 3))
  await ctx.close()
}

writeFileSync(join(out, 'shots.json'), JSON.stringify(report, null, 1))
await browser.close()
server.kill('SIGTERM')
process.exit(0)
