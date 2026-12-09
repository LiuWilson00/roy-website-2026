#!/usr/bin/env node
/**
 * MW-4 冒煙：在真正的引擎場景裡逐站截圖，確認每個天體元件與 IRIS glb 都載得起來、console 沒有錯。
 *   node tools/blender/posters/smoke.mjs <輸出資料夾> [tier=high]
 * 自己起 vite dev server（port 5198），用 ?debug=1 的 __voyage 跳站。
 */
import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const ROOT = new URL('../../../', import.meta.url).pathname
const { chromium } = createRequire(join(ROOT, 'tools/capture/'))('playwright')
const out = process.argv[2] ?? join(ROOT, 'docs/features/MW-4_3d-assets/smoke')
const tier = process.argv[3] ?? 'high'
const PORT = 5198
const STOPS = ['launch', 'origin', 'trail', 'planet-cadasu-pro', 'planet-ghost', 'planet-ceg-community', 'planet-shangliu', 'planet-laushu', 'planet-virsody', 'planet-hypelink', 'planet-window-seat', 'belt', 'signal']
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
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
const problems = []
const requests = []
page.on('console', (m) => {
  if (m.type() === 'error' || /\[engine\]|THREE\.WebGL|shader/i.test(m.text())) problems.push(m.text().slice(0, 300))
})
page.on('pageerror', (e) => problems.push(String(e).slice(0, 300)))
page.on('response', (r) => {
  if (r.url().includes('/models/')) requests.push(`${r.status()} ${new URL(r.url()).pathname}`)
})
await page.goto(`${base}?debug=1&tier=${tier}`)
await page.waitForFunction(() => !!window.__voyage, null, { timeout: 30000 })
await page.waitForTimeout(3000)
for (const stop of STOPS) {
  await page.evaluate((s) => window.__voyage.goTo(s, { immediate: true }), stop)
  await page.waitForTimeout(2600)
  await page.screenshot({ path: join(out, `${tier}-${stop}.png`) })
}
console.log([...new Set(requests)].sort().join('\n'))
console.log(problems.length ? `✗ ${problems.length} 個問題：\n${[...new Set(problems)].join('\n')}` : '✓ console 沒有錯誤')
await browser.close()
server.kill('SIGTERM')
process.exit(problems.length ? 1 : 0)
