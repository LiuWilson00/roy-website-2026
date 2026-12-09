#!/usr/bin/env node
/**
 * MW-4：把每個天體截成海報圖 public/models/posters/<BodyId>.webp（1024×1024、透明底、≤120KB）。
 *   cd tools/capture && npm install      # 借用 MW-2 的 playwright（不進網站的 package.json）
 *   node tools/blender/posters/render.mjs [BodyId …]   # 不帶參數＝全部＋iris
 * 自己起一個 vite dev server（port 5197），開 src/assets3d/dev/posters.html，截完關掉。需要 cwebp。
 */
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const ROOT = new URL('../../../', import.meta.url).pathname
const require = createRequire(join(ROOT, 'tools/capture/'))
const { chromium } = require('playwright')
const PORT = 5197
const ALL = [
  'launchpad', 'homeworld', 'beacon', 'nebula', 'planet-cadasu-pro', 'planet-cadasu-saas', 'planet-ghost',
  'planet-ceg-community', 'planet-shangliu', 'planet-laushu', 'planet-virsody', 'planet-hypelink', 'planet-window-seat', 'asteroid-belt', 'signal-station', 'iris',
]
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ALL
const outDir = join(ROOT, 'public/models/posters')
const tmp = mkdtempSync(join(tmpdir(), 'mw4-posters-'))
mkdirSync(outDir, { recursive: true })

const server = spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], { cwd: ROOT, stdio: 'ignore' })
const stop = () => {
  server.kill('SIGTERM')
  rmSync(tmp, { recursive: true, force: true })
}
process.on('exit', stop)

const base = `http://localhost:${PORT}/src/assets3d/dev/posters.html`
for (let i = 0; i < 60; i++) {
  try {
    if ((await fetch(base)).ok) break
  } catch {
    /* 還沒起來 */
  }
  await new Promise((r) => setTimeout(r, 500))
}

const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 })
const problems = []
page.on('console', (m) => {
  if (m.type() === 'error' || /THREE\.WebGL|shader/i.test(m.text())) problems.push(m.text().slice(0, 400))
})
page.on('pageerror', (e) => problems.push(String(e).slice(0, 400)))

let failed = false
for (const id of ids) {
  problems.length = 0
  await page.goto(`${base}?body=${id}`)
  await page.waitForFunction(() => window.__posterReady === true, null, { timeout: 30000 })
  const png = join(tmp, `${id}.png`)
  await page.locator('#stage canvas').screenshot({ path: png, omitBackground: true })
  const out = join(outDir, `${id}.webp`)
  // 先試 q82，超過 120KB 就往下降
  for (const [q, aq] of [[82, 90], [72, 85], [62, 80], [52, 70], [42, 60], [32, 50]]) {
    execFileSync('cwebp', ['-quiet', '-q', String(q), '-alpha_q', String(aq), '-m', '6', png, '-o', out])
    if (statSync(out).size <= 120 * 1024) break
  }
  const kb = (statSync(out).size / 1024).toFixed(1)
  if (id === 'iris') console.log('  iris nodes', JSON.stringify(await page.evaluate(() => window.__iris)))
  console.log(`  ${id.padEnd(24)} ${kb.padStart(6)} KB${problems.length ? `  ✗ ${problems.join(' | ')}` : ''}`)
  if (problems.length) failed = true
}
await browser.close()
stop()
process.exit(failed ? 1 : 0)
