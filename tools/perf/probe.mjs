#!/usr/bin/env node
/**
 * MW-31 看動態用的探針：到一個站（或捲到某個航程位置），在幾個時間點連拍，拼起來看動作，而不是只看一張。
 *   node tools/perf/probe.mjs --base http://localhost:5302 --out /tmp/x --stops signal,origin --at 500,1500,3000 [--set desktop|iphone] [--s 380,400,420] [--life off]
 * --s：直接捲到航程位置（vh），看轉場中途；--at 是到位後幾毫秒拍。base 是已經在跑的 vite preview／dev。
 */
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../', import.meta.url).pathname
const { chromium, devices } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const args = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((p) => p.trim().split(/\s+/)))
const SETS = {
  desktop: { context: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 }, tier: 'high' },
  iphone: { context: { ...devices['iPhone 14'] }, tier: 'mid' },
  android: { context: { ...devices['Pixel 7'] }, tier: 'low' },
}
const set = SETS[args.set ?? 'desktop']
const at = (args.at ?? '1500').split(',').map(Number)
mkdirSync(args.out, { recursive: true })
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await (await browser.newContext(set.context)).newPage()
  const errors = []
  page.on('console', (m) => (m.type() === 'error' || /THREE|shader/i.test(m.text())) && errors.push(m.text().slice(0, 600)))
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 400)))
  await page.addInitScript((l) => localStorage.setItem('preferred-language', l), args.lang ?? 'en')
  await page.goto(`${args.base}/voyage.html?debug=1&life-hour=12&tier=${args.tier ?? set.tier}`)
  await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
  await page.evaluate(() => (document.querySelector('.debug').style.display = 'none'))
  await page.waitForTimeout(Number(args.boot ?? 3000))
  const targets = args.s ? args.s.split(',').map((s) => ({ name: `s${s}`, s: Number(s) })) : (args.stops ?? 'launch').split(',').map((stop) => ({ name: stop, stop }))
  for (const t of targets) {
    await page.evaluate((t) => (t.stop ? window.__voyage.goTo(t.stop, { immediate: true }) : window.scrollTo(0, t.s * window.__voyage.state.vhPx)), t)
    if (args.life === 'off') await page.evaluate(() => window.__lifeOff?.(true))
    const t0 = Date.now()
    for (const ms of at) {
      await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0)))
      await page.screenshot({ path: join(args.out, `${t.name}-${String(ms).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 85 })
    }
  }
  console.log(errors.length ? [...new Set(errors)].join('\n') : 'no console errors')
} finally {
  await browser.close()
}
