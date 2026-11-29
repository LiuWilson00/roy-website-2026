#!/usr/bin/env node
/**
 * MW-15 驗收截圖：小行星帶每個舊專案的專屬插圖。
 *   node docs/features/MW-15_belt-illustrations/screens.mjs
 * 自己起 vite dev server（port 5197）。需要先 `cd tools/capture && npm install`。
 * 輸出到 docs/redesign/screens/：
 *   belt-illus-<slug>.png          每個專案 case study 開頭的插圖（19 張）
 *   belt-illus-hover-<slug>.jpg    星帶上滑過石頭時的摘要（沒有截圖的專案挑 4 個）
 *   belt-illus-case-<slug>.jpg     展開後的 case study 開頭（2 個）
 * console 有錯 exit 1。
 */
import { spawn } from 'node:child_process'
import { mkdirSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = join(ROOT, 'docs/redesign/screens')
const PORT = 5197
const SLUGS = [...readFileSync(join(ROOT, 'src/illustrations/belt/slugs.ts'), 'utf8').matchAll(/^ {2}'([a-z0-9-]+)',$/gm)].map((m) => m[1])
const HOVER = ['bocchi-rock', 'tianwei', 'customs-forms', 'game-platform-a']
const CASES = ['hr', 'mangachat']
mkdirSync(out, { recursive: true })

const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
process.on('exit', () => server.kill('SIGTERM'))
const base = `http://localhost:${PORT}/`
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 500))
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const problems = []
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const page = await ctx.newPage()
page.on('console', (m) => {
  if (m.type() === 'error') problems.push(m.text().slice(0, 300))
})
page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)))
await page.addInitScript(() => localStorage.setItem('preferred-language', 'zh'))
await page.goto(`${base}?debug=1&tier=high`)
await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
await page.evaluate(() => document.querySelector('.debug')?.remove())
await page.waitForTimeout(2500)
await page.evaluate(() => window.__voyage.goTo('belt', { immediate: true }))
await page.waitForTimeout(3200)

if (SLUGS.length < 19) problems.push(`slugs.ts 只讀到 ${SLUGS.length} 個`)

for (const slug of HOVER) {
  await page.hover(`.belt-rock[data-slug="${slug}"]`)
  await page.waitForSelector('.belt-thumb--glyph svg')
  await page.waitForTimeout(2600)
  await page.screenshot({ path: join(out, `belt-illus-hover-${slug}.jpg`), type: 'jpeg', quality: 80 })
}

for (const slug of SLUGS) {
  await page.evaluate((s) => (location.hash = `#works/${s}`), slug)
  await page.waitForSelector('.case-figure--glyph svg', { timeout: 15000 })
  await page.waitForTimeout(2600)
  await page.locator('.case-figure--glyph').screenshot({ path: join(out, `belt-illus-${slug}.png`) })
  if (CASES.includes(slug)) await page.screenshot({ path: join(out, `belt-illus-case-${slug}.jpg`), type: 'jpeg', quality: 80 })
  await page.keyboard.press('Escape')
  await page.waitForSelector('.case-title', { state: 'detached', timeout: 15000 })
  await page.waitForTimeout(400)
}

console.log(problems.length ? `✗ ${problems.length} 個問題：\n${[...new Set(problems)].join('\n')}` : `✓ ${SLUGS.length} 張插圖，console 沒有錯誤`)
await browser.close()
server.kill('SIGTERM')
process.exit(problems.length ? 1 : 0)
